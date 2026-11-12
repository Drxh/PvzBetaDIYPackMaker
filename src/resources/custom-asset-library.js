(() => {
  // 自定义贴图仅存在于当前编辑会话；后续导出 DLL 时再由打包层处理。
  function createCustomAssetLibrary() {
    const assets = [];
    const importedFileKeys = new Set();
    let nextId = 1;

    function getFileKey(file) {
      return [
        String(file.name ?? '').trim().toLocaleLowerCase(),
        Number(file.size) || 0,
        Number(file.lastModified) || 0,
        String(file.type ?? '').toLocaleLowerCase(),
      ].join('\u0000');
    }

    function importFiles(files) {
      const imported = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const fileKey = getFileKey(file);
        if (importedFileKeys.has(fileKey)) continue;
        importedFileKeys.add(fileKey);
        const asset = Object.freeze({
          id: `custom:${nextId++}`,
          name: file.name,
          file,
          objectUrl: URL.createObjectURL(file),
        });
        assets.push(asset);
        imported.push(asset);
      }
      return imported;
    }

    function get(assetId) {
      return assets.find((asset) => asset.id === assetId) ?? null;
    }

    function revokeAll() {
      assets.forEach((asset) => URL.revokeObjectURL(asset.objectUrl));
      importedFileKeys.clear();
    }

    return Object.freeze({ assets, importFiles, get, revokeAll });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createCustomAssetLibrary });
})();
