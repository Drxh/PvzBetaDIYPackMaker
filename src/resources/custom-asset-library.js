(() => {
  // 自定义贴图仅存在于当前编辑会话；后续导出 DLL 时再由打包层处理。
  function createCustomAssetLibrary() {
    const assets = [];
    let nextId = 1;

    function importFiles(files) {
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        assets.push(Object.freeze({
          id: `custom:${nextId++}`,
          name: file.name,
          file,
          objectUrl: URL.createObjectURL(file),
        }));
      }
      return assets;
    }

    function get(assetId) {
      return assets.find((asset) => asset.id === assetId) ?? null;
    }

    function revokeAll() {
      assets.forEach((asset) => URL.revokeObjectURL(asset.objectUrl));
    }

    return Object.freeze({ assets, importFiles, get, revokeAll });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createCustomAssetLibrary });
})();
