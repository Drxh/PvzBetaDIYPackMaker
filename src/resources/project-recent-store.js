// [DIY工程主页-最近工程] 优先保存用户主动选择过的 FileSystemFileHandle；当 file:// 页面
// 无法获得句柄时，缓存工程 JSON 本体，以便浏览器重启后仍能从首页一键恢复。
(() => {
  const databaseName = 'PvzBetaDIYPackMaker';
  const databaseVersion = 2;
  const storeName = 'recent-projects';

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
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => database.close();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  function listRecentProjects() {
    return withStore('readonly', (store) => store.getAll()).then((entries) => [...(entries || [])]
      .filter((entry) => entry?.id && (entry.handle || entry.cachedDocument))
      .sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt))));
  }

  async function saveRecentProject({ handle = null, name, createdAt = null, projectDocument = null } = {}) {
    const validHandle = handle?.kind === 'file' ? handle : null;
    if (!validHandle && !projectDocument) return false;
    await requestPersistentStorage();
    // 句柄仍以文件名更新原记录；无句柄时使用项目名缓存最新工程快照。
    const id = validHandle ? `file:${validHandle.name}` : `cache:${String(name || '未命名工程')}`;
    return withStore('readwrite', (store) => store.put({
      id,
      handle: validHandle,
      // 仅在没有原文件句柄时缓存内容；有句柄的记录仍可检测原文件删除并自动移除。
      cachedDocument: validHandle ? null : projectDocument,
      name: String(name || validHandle?.name || '未命名工程'),
      createdAt: String(createdAt || new Date().toISOString()),
      updatedAt: new Date().toISOString(),
    })).then(() => true);
  }

  function removeRecentProject(id) {
    if (!id) return Promise.resolve(false);
    return withStore('readwrite', (store) => store.delete(id)).then(() => true);
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    listRecentProjects,
    saveRecentProject,
    removeRecentProject,
  });
})();
