// [DIY工程主页-最近工程] 优先保存用户主动选择过的 FileSystemFileHandle；当 file:// 页面
// 无法获得句柄时，缓存工程 JSON 本体，以便浏览器重启后仍能从首页一键恢复。
(() => {
  const databaseName = 'PvzBetaDIYPackMaker';
  const databaseVersion = 2;
  const storeName = 'recent-projects';
  // [DIY工程主页-外部缓存桥] file:// 页面没有可靠的跨重启站点存储保证；本地桥只监听
  // loopback，并把可恢复的工程快照写入 %TEMP%\PvzBetaDIYPackMaker\recent-projects.json。
  // 浏览器无法自行启动 EXE，因此桥未运行时仍保留 IndexedDB 的无提示降级路径。
  const externalStoreUrl = 'http://127.0.0.1:31283/projects';
  const externalRequestTimeoutMs = 700;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, databaseVersion);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('resource-binding')) request.result.createObjectStore('resource-binding');
        if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // [DIY工程主页-本机持久缓存] 最近工程属于浏览器管理的本机 IndexedDB；主动请求持久化，
  // 降低系统清理临时站点数据时丢失 FileSystemHandle 的概率。网页不能自行写入任意 AppData 路径。
  async function requestPersistentStorage() {
    try {
      if (navigator.storage?.persist) await navigator.storage.persist();
    } catch {
      // 浏览器拒绝持久化不影响 IndexedDB 正常保存，只会在系统清理站点数据时更容易被回收。
    }
  }

  async function withStore(mode, action) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = action(transaction.objectStore(storeName));
      // 请求成功不代表事务已落盘；等提交完成再报告保存成功。
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => { database.close(); resolve(request.result); };
      transaction.onerror = transaction.onabort = () => { database.close(); reject(transaction.error); };
    });
  }

  function validEntries(value) {
    return Array.isArray(value) ? value.filter((entry) => entry?.id && (entry.handle || entry.cachedDocument)) : [];
  }

  function entryTimestamp(entry) {
    const time = Date.parse(String(entry?.updatedAt ?? ''));
    return Number.isFinite(time) ? time : 0;
  }

  // [DIY工程主页-桥通信] 本地服务只保存整个最近工程列表，不接收任意文件路径或命令。
  // 超时后安静回退到浏览器存储，避免未启动桥时阻塞“新建工程 / 读取工程”。
  async function requestExternalStore(method, document = null) {
    if (typeof fetch !== 'function') return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), externalRequestTimeoutMs);
    try {
      const response = await fetch(externalStoreUrl, {
        method,
        mode: 'cors',
        cache: 'no-store',
        headers: document ? { 'Content-Type': 'application/json; charset=utf-8' } : undefined,
        body: document ? JSON.stringify(document) : undefined,
        signal: controller.signal,
      });
      if (!response.ok) return null;
      return method === 'GET' ? await response.json() : true;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function readExternalEntries() {
    const payload = await requestExternalStore('GET');
    return validEntries(payload?.entries);
  }

  function mergeEntries(indexedEntries, externalEntries) {
    const entries = new Map();
    [...externalEntries, ...indexedEntries].forEach((entry) => {
      const previous = entries.get(entry.id);
      if (!previous || entryTimestamp(entry) >= entryTimestamp(previous)) {
        // IndexedDB 的 FileSystemHandle 不能写入外部 JSON；同 ID 时把它与外部快照合并，
        // 这样句柄被浏览器撤销后仍可从 %TEMP% 缓存恢复。
        entries.set(entry.id, { ...previous, ...entry, cachedDocument: entry.cachedDocument ?? previous?.cachedDocument ?? null });
      }
    });
    return [...entries.values()].sort((left, right) => entryTimestamp(right) - entryTimestamp(left));
  }

  async function listRecentProjects() {
    const [indexedResult, externalEntries] = await Promise.all([
      withStore('readonly', (store) => store.getAll()).catch(() => []),
      readExternalEntries(),
    ]);
    return mergeEntries(validEntries(indexedResult), externalEntries);
  }

  async function saveRecentProject({ handle = null, name, createdAt = null, projectDocument = null } = {}) {
    const validHandle = handle?.kind === 'file' ? handle : null;
    if (!validHandle && !projectDocument) return false;
    await requestPersistentStorage();
    // 句柄仍以文件名更新原记录；无句柄时使用项目名缓存最新工程快照。
    const id = validHandle ? `file:${validHandle.name}` : `cache:${String(name || '未命名工程')}`;
    const entry = {
      id,
      handle: validHandle,
      // 文件权限在浏览器重启后可能变为 prompt；有句柄也必须保存快照。
      cachedDocument: projectDocument,
      name: String(name || validHandle?.name || '未命名工程'),
      createdAt: String(createdAt || new Date().toISOString()),
      updatedAt: new Date().toISOString(),
    };
    const [indexed, existingExternal] = await Promise.all([
      withStore('readwrite', (store) => store.put(entry)).then(() => true).catch(() => false),
      readExternalEntries(),
    ]);
    const externalEntry = { ...entry, handle: null, cachedDocument: projectDocument };
    const externalEntries = existingExternal.filter((item) => item.id !== id);
    externalEntries.unshift(externalEntry);
    const external = projectDocument
      ? await requestExternalStore('PUT', { version: 1, entries: externalEntries.slice(0, 20) })
      : null;
    return Boolean(indexed || external);
  }

  async function removeRecentProject(id) {
    if (!id) return Promise.resolve(false);
    const [indexed, existingExternal] = await Promise.all([
      withStore('readwrite', (store) => store.delete(id)).then(() => true).catch(() => false),
      readExternalEntries(),
    ]);
    const externalEntries = existingExternal.filter((entry) => entry.id !== id);
    const external = await requestExternalStore('PUT', { version: 1, entries: externalEntries });
    return Boolean(indexed || external);
  }

  // 仅在用户点击最近工程时访问文件或请求权限；首页列举不应消耗授权或删除记录。
  async function resolveRecentProject(entry) {
    let fileError = null;
    if (entry?.handle) {
      try {
        const handle = entry.handle;
        if (typeof handle.queryPermission === 'function') {
          let permission = await handle.queryPermission({ mode: 'read' });
          if (permission === 'prompt' && typeof handle.requestPermission === 'function') {
            permission = await handle.requestPermission({ mode: 'read' });
          }
          if (permission !== 'granted') throw new Error('尚未获得工程文件读取权限');
        }
        return { file: await handle.getFile(), handle };
      } catch (error) { fileError = error; }
    }
    if (entry?.cachedDocument) {
      const cachedText = JSON.stringify(entry.cachedDocument);
      return {
        file: { name: `${String(entry.name || '未命名工程')}.pvzdiyproject.json`, text: async () => cachedText },
        handle: null,
      };
    }
    throw fileError || new Error('最近工程缓存无效，请重新读取工程文件');
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    listRecentProjects,
    saveRecentProject,
    removeRecentProject,
    resolveRecentProject,
  });
})();
