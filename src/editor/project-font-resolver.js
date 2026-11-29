(() => {
  // [DIY工程字体] 系统字体只按家族名识别；浏览器不会公开其真实文件路径。外部字体按工程记录的路径/文件名提示用户重新选择。
  function createProjectFontResolver({ readSystemFontFamilies, customFontLibrary }) {
    let systemCatalog = Object.freeze({ families: [], source: 'fallback' });
    // [DIY工程字体-读取会话锁] 从按钮点击开始，到工程字体检查完成前始终保留同一请求，防止重复事件再次弹出系统字体授权。
    let pendingProjectLoadFontRead = null;
    let projectLoadFontReadSequence = 0;

    function setSystemCatalog(catalog) {
      const families = Array.isArray(catalog?.families) ? catalog.families : [];
      systemCatalog = Object.freeze({
        families: Object.freeze([...families]),
        source: catalog?.source === 'system' ? 'system' : 'fallback',
      });
      return systemCatalog;
    }

    async function refreshSystemFonts() {
      return setSystemCatalog(await readSystemFontFamilies());
    }

    // [DIY工程字体-读取工程用户手势] 必须在文件选择 change 同步进入工程加载后、任何 await 之前启动 queryLocalFonts，保留浏览器用户激活状态。
    function beginProjectLoadFontRead(onCatalog = null) {
      // [DIY工程字体-重复触发拦截] 同一次工程读取尚未结束时，重复调用/重入必须复用原 Promise，不能再次调用 queryLocalFonts。
      if (pendingProjectLoadFontRead) return pendingProjectLoadFontRead;
      const sequence = ++projectLoadFontReadSequence;
      let readPromise;
      try {
        // 不要把此调用放进 Promise.then / queueMicrotask / await 之后，否则可能失去 queryLocalFonts 所需的用户激活。
        readPromise = readSystemFontFamilies();
      } catch {
        readPromise = Promise.resolve(systemCatalog);
      }
      const attempt = { sequence, promise: null };
      attempt.promise = Promise.resolve(readPromise)
        .catch(() => systemCatalog)
        .then((catalog) => {
          // [DIY工程字体-过期请求隔离] 后续点击已启动新读取时，旧请求不得覆盖新目录。
          if (sequence !== projectLoadFontReadSequence) return systemCatalog;
          const normalized = setSystemCatalog(catalog);
          if (typeof onCatalog === 'function') {
            try { onCatalog(normalized); } catch { /* 字体列表 UI 更新失败不应阻断工程文件读取。 */ }
          }
          return normalized;
        });
      pendingProjectLoadFontRead = attempt;
      return attempt;
    }

    // [DIY工程字体-单次读取消费] 文件选择 change 只取得既有 Promise，不释放读取会话锁；锁必须覆盖后续工程字体检查。
    function consumeProjectLoadFontRead() {
      return pendingProjectLoadFontRead?.promise ?? null;
    }

    // [DIY工程字体-读取会话结束] 只有与当前会话匹配的工程读取完成后才释放锁，避免过期流程误清除新请求。
    function finishProjectLoadFontRead(readPromise) {
      if (!readPromise || pendingProjectLoadFontRead?.promise !== readPromise) return false;
      pendingProjectLoadFontRead = null;
      projectLoadFontReadSequence += 1;
      return true;
    }

    // [DIY工程字体-文件选择取消] 用户取消文件选择后清除待消费状态；下一次明确点击允许重新请求。
    function cancelProjectLoadFontRead() {
      if (!pendingProjectLoadFontRead) return;
      pendingProjectLoadFontRead = null;
      projectLoadFontReadSequence += 1;
    }

    function collectRequirements(project, references = []) {
      const customById = new Map(references.map((reference) => [reference.id, reference]));
      const requirements = new Map();
      const visit = (value) => {
        if (Array.isArray(value)) return value.forEach(visit);
        if (!value || typeof value !== 'object') return;
        const family = String(value.family ?? '').trim();
        if (family) {
          const fontResourceId = String(value.fontResourceId ?? '').trim() || null;
          const key = `${fontResourceId || 'system'}:${family}`;
          if (!requirements.has(key)) requirements.set(key, Object.freeze({ family, fontResourceId, reference: fontResourceId ? customById.get(fontResourceId) ?? null : null }));
        }
        Object.values(value).forEach(visit);
      };
      visit(project);
      return [...requirements.values()];
    }

    function findMissing(project, references = []) {
      const availableFamilies = new Set(systemCatalog.families.map((entry) => String(typeof entry === 'string' ? entry : entry.family)));
      return collectRequirements(project, references).filter((requirement) => {
        // 同名字体已安装在系统时必须优先使用系统版本；工程内的路径或自定义字体只作为后备。
        if (availableFamilies.has(requirement.family)) return false;
        if (requirement.fontResourceId) return customFontLibrary.get(requirement.fontResourceId)?.family !== requirement.family;
        if (customFontLibrary.getByFamily(requirement.family)) return false;
        // 权限被拒时只能确认常见字体；其余字体仍提示用户补齐，避免静默使用错误替代字体。
        return !availableFamilies.has(requirement.family);
      }).map((requirement) => Object.freeze({
        ...requirement,
        sourcePath: requirement.reference?.sourcePath || (requirement.fontResourceId ? requirement.reference?.fileName || '未记录字体路径' : `系统字体：${requirement.family}`),
        kind: requirement.fontResourceId ? 'custom' : 'system',
      }));
    }

    function preferSystemFonts(project) {
      if (systemCatalog.source !== 'system') return project;
      const availableFamilies = new Set(systemCatalog.families.map((entry) => String(typeof entry === 'string' ? entry : entry.family)));
      // 工程内容本身是受 JSON 结构校验约束的数据，使用 JSON 深复制可兼容浏览器与测试沙箱。
      const copy = JSON.parse(JSON.stringify(project));
      const visit = (value) => {
        if (Array.isArray(value)) return value.forEach(visit);
        if (!value || typeof value !== 'object') return;
        if (typeof value.family === 'string' && availableFamilies.has(value.family)) value.fontResourceId = null;
        Object.values(value).forEach(visit);
      };
      visit(copy);
      return copy;
    }

    async function loadReferenceFromFile(requirement, file) {
      if (!file) return false;
      const reference = requirement.reference;
      const entry = await customFontLibrary.addFile(file, {
        id: reference?.id || undefined,
        family: requirement.family,
        sourcePath: reference?.sourcePath || String(file.webkitRelativePath || file.name || ''),
      });
      return Boolean(entry);
    }

    async function loadReferencesFromDirectory(missing, files, directory) {
      customFontLibrary.setDirectory(directory);
      const unresolved = [];
      for (const requirement of missing) {
        const candidate = requirement.reference ? customFontLibrary.findMatchingFile(requirement.reference, files) : null;
        if (!candidate || !(await loadReferenceFromFile(requirement, candidate))) unresolved.push(requirement);
      }
      return Object.freeze(unresolved);
    }

    return Object.freeze({ refreshSystemFonts, beginProjectLoadFontRead, consumeProjectLoadFontRead, finishProjectLoadFontRead, cancelProjectLoadFontRead, setSystemCatalog, preferSystemFonts, findMissing, loadReferenceFromFile, loadReferencesFromDirectory, getSystemCatalog: () => systemCatalog });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createProjectFontResolver });
})();
