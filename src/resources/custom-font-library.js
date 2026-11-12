(() => {
  const SUPPORTED_FONT_EXTENSIONS = Object.freeze(['ttf', 'otf', 'woff', 'woff2']);

  function createCustomFontLibrary() {
    const fonts = [];
    let nextId = 1;

    function getExtension(fileName) {
      return String(fileName || '').split('.').pop().toLowerCase();
    }

    function inferDisplayName(fileName) {
      return String(fileName || '自定义字体').replace(/\.[^.]+$/, '').trim() || '自定义字体';
    }

    async function addFile(file) {
      if (!file || !SUPPORTED_FONT_EXTENSIONS.includes(getExtension(file.name))) return null;
      const id = `custom-font:${nextId++}`;
      const family = `PvzDIYCustomFont_${id.replace(/[^a-z0-9_]/gi, '_')}`;
      const fontFace = new FontFace(family, await file.arrayBuffer());
      await fontFace.load();
      document.fonts.add(fontFace);
      const entry = Object.freeze({
        id,
        family,
        name: inferDisplayName(file.name),
        file,
        fontFace,
        createdAt: Date.now(),
      });
      fonts.push(entry);
      return entry;
    }

    function list() { return [...fonts]; }
    function get(id) { return fonts.find((font) => font.id === id) ?? null; }

    return Object.freeze({ addFile, list, get, supportedExtensions: SUPPORTED_FONT_EXTENSIONS });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createCustomFontLibrary });
})();
