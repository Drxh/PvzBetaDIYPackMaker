(() => {
  // [DIY工程字体] 自定义字体不会写入工程 JSON。若浏览器暴露了绝对路径则保存它；标准浏览器仅能保存相对目录/文件名，读取时由用户重新选择目录补齐。
  const SUPPORTED_FONT_EXTENSIONS = Object.freeze(['ttf', 'otf', 'woff', 'woff2']);

  function createCustomFontLibrary() {
    const fonts = [];
    let nextId = 1;
    let directory = null;

    function getExtension(fileName) { return String(fileName || '').split('.').pop().toLowerCase(); }
    function inferDisplayName(fileName) { return String(fileName || '自定义字体').replace(/\.[^.]+$/, '').trim() || '自定义字体'; }
    function safeId(value) { return String(value || '').replace(/[^a-z0-9_]/gi, '_'); }
    function createFamily(id) { return `PvzDIYCustomFont_${safeId(id)}`; }
    function createId() {
      // 旧工程的 custom-font:数字 仍可读取；新字体使用随机 ID，避免不同工程的首个字体发生碰撞。
      const token = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      return `custom-font:${token}`;
    }
    function fileSourcePath(file) {
      // Electron/受管浏览器可能提供 path；Chrome 普通网页只允许得到 webkitRelativePath。
      return String(file?.path || file?.webkitRelativePath || file?.name || '');
    }
    function normalizeDirectory(value) {
      const label = String(value?.label ?? '').trim();
      const path = String(value?.path ?? '').trim();
      return (label || path) ? Object.freeze({ label: label || path.split(/[\\/]/u).filter(Boolean).pop() || '字体目录', path }) : null;
    }

    async function addFile(file, { id = null, family = null, sourcePath = '' } = {}) {
      if (!file || !SUPPORTED_FONT_EXTENSIONS.includes(getExtension(file.name))) return null;
      const resolvedId = String(id || createId());
      const resolvedFamily = String(family || createFamily(resolvedId)).trim();
      if (!/^custom-font:[A-Za-z0-9_-]+$/u.test(resolvedId) || !resolvedFamily || fonts.some((font) => font.id === resolvedId)) throw new Error(`字体标识无效或重复：${file.name || resolvedId}`);
      const fontFace = new FontFace(resolvedFamily, await file.arrayBuffer());
      await fontFace.load();
      document.fonts.add(fontFace);
      const entry = Object.freeze({
        id: resolvedId,
        family: resolvedFamily,
        name: inferDisplayName(file.name),
        fileName: String(file.name),
        sourcePath: String(sourcePath || fileSourcePath(file)),
        file,
        fontFace,
        createdAt: Date.now(),
      });
      fonts.push(entry);
      nextId = Math.max(nextId, (Number(resolvedId.slice('custom-font:'.length)) || 0) + 1);
      return entry;
    }

    async function addFiles(files, directoryHint = null) {
      const imported = [];
      for (const file of Array.from(files || [])) {
        const entry = await addFile(file);
        if (entry) imported.push(entry);
      }
      if (directoryHint) directory = normalizeDirectory(directoryHint);
      return imported;
    }

    function list() { return [...fonts]; }
    function get(id) { return fonts.find((font) => font.id === id) ?? null; }
    function getByFamily(family) { return fonts.find((font) => font.family === family) ?? null; }
    function getDirectory() { return directory; }
    function setDirectory(value) { directory = normalizeDirectory(value); }

    // 只保存可重新定位的信息；大字体不会让工程文件膨胀。
    function exportProjectFonts() {
      return fonts.map((font) => Object.freeze({
        id: font.id,
        family: font.family,
        name: font.name,
        fileName: font.fileName,
        sourcePath: font.sourcePath,
      }));
    }

    function validateProjectFonts(records) {
      if (!Array.isArray(records)) throw new Error('自定义字体数据必须是数组');
      const ids = new Set();
      return records.map((record) => {
        const id = String(record?.id ?? '').trim();
        const family = String(record?.family ?? '').trim();
        const fileName = String(record?.fileName ?? record?.name ?? '').trim();
        if (!/^custom-font:[A-Za-z0-9_-]+$/u.test(id) || ids.has(id) || !family || !fileName || !SUPPORTED_FONT_EXTENSIONS.includes(getExtension(fileName))) {
          throw new Error(`自定义字体引用无效：${fileName || id || '未知字体'}`);
        }
        ids.add(id);
        return Object.freeze({ id, family, name: String(record?.name || inferDisplayName(fileName)), fileName, sourcePath: String(record?.sourcePath || '') });
      });
    }

    function findMatchingFile(reference, files) {
      const path = String(reference?.sourcePath || '').replace(/\\/g, '/').toLocaleLowerCase();
      const name = String(reference?.fileName || '').toLocaleLowerCase();
      return Array.from(files || []).find((file) => {
        const filePath = String(file?.path || file?.webkitRelativePath || file?.name || '').replace(/\\/g, '/').toLocaleLowerCase();
        return Boolean((path && filePath === path) || (name && String(file?.name || '').toLocaleLowerCase() === name));
      }) ?? null;
    }

    async function loadProjectFontReferences(references, files) {
      const missing = [];
      for (const reference of validateProjectFonts(references)) {
        const existing = get(reference.id);
        if (existing?.family === reference.family) continue;
        const file = findMatchingFile(reference, files);
        if (!file) {
          missing.push(reference);
          continue;
        }
        await addFile(file, reference);
      }
      return Object.freeze({ missing: Object.freeze(missing) });
    }

    function clear() {
      fonts.forEach((font) => document.fonts.delete(font.fontFace));
      fonts.splice(0, fonts.length);
      nextId = 1;
      directory = null;
    }

    return Object.freeze({ addFile, addFiles, list, get, getByFamily, getDirectory, setDirectory, clear, exportProjectFonts, validateProjectFonts, findMatchingFile, loadProjectFontReferences, supportedExtensions: SUPPORTED_FONT_EXTENSIONS });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createCustomFontLibrary });
})();
