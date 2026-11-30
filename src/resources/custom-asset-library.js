(() => {
  // 自定义贴图仅存在于当前编辑会话；后续导出 DLL 时再由打包层处理。
  function createCustomAssetLibrary() {
    const assets = [];
    // [DIY历史缓存-自定义贴图] 浏览器 Object URL 不能写进快照，但撤回/重做仍必须能
    // 回到当时的图片。缓存以稳定资源 ID 保存 File 与 URL；只有对应快照被历史明确
    // 截断或淘汰后才释放，绝不能在普通删除时立即 revoke。
    const historyCache = new Map();
    const importedFileKeys = new Set();
    let nextId = 1;

    function bytesToBase64(bytes) {
      let binary = '';
      const chunkSize = 0x8000;
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
      }
      return btoa(binary);
    }

    function base64ToBytes(value) {
      if (typeof value !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(value) || value.length % 4 !== 0) return null;
      try {
        const binary = atob(value);
        return Uint8Array.from(binary, (character) => character.charCodeAt(0));
      } catch {
        return null;
      }
    }

    function getFileKey(file) {
      return [
        String(file.name ?? '').trim().toLocaleLowerCase(),
        Number(file.size) || 0,
        Number(file.lastModified) || 0,
        String(file.type ?? '').toLocaleLowerCase(),
      ].join('\u0000');
    }

    function replaceVisibleAssets(nextAssets) {
      assets.splice(0, assets.length, ...nextAssets);
      importedFileKeys.clear();
      assets.forEach((asset) => importedFileKeys.add(getFileKey(asset.file)));
    }

    function cacheAsset(asset) {
      historyCache.set(asset.id, asset);
      return asset;
    }

    function importFiles(files) {
      const imported = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const fileKey = getFileKey(file);
        if (importedFileKeys.has(fileKey)) continue;
        importedFileKeys.add(fileKey);
        const asset = cacheAsset(Object.freeze({
          id: `custom:${nextId++}`,
          name: file.name,
          file,
          objectUrl: URL.createObjectURL(file),
        }));
        assets.push(asset);
        imported.push(asset);
      }
      return imported;
    }

    function get(assetId) {
      return assets.find((asset) => asset.id === assetId) ?? null;
    }

    // [DIY自定义贴图删除] 删除只从当前可见资源列表移除；历史缓存继续持有文件与 URL，
    // 使撤回能恢复同一张图片。真正回收由 pruneHistoryCache 在历史分支被覆盖后执行。
    function remove(assetId) {
      const index = assets.findIndex((asset) => asset.id === String(assetId));
      if (index < 0) return null;
      const [asset] = assets.splice(index, 1);
      importedFileKeys.delete(getFileKey(asset.file));
      return asset;
    }

    function revokeAll() {
      historyCache.forEach((asset) => URL.revokeObjectURL(asset.objectUrl));
      historyCache.clear();
      assets.splice(0, assets.length);
      importedFileKeys.clear();
    }

    // 快照只记录当前可见的稳定 ID；字节文件保留在会话缓存里，避免把 File/blob URL
    // 交给 structuredClone，也避免历史列表为每一步重复保存图片二进制。
    function getHistorySnapshot() {
      return {
        assetIds: assets.map((asset) => asset.id),
        nextId,
      };
    }

    function restoreHistorySnapshot(snapshot) {
      if (!snapshot || !Array.isArray(snapshot.assetIds)) return false;
      const ids = snapshot.assetIds.map((assetId) => String(assetId));
      if (new Set(ids).size !== ids.length) return false;
      const restored = ids.map((assetId) => historyCache.get(assetId));
      if (restored.some((asset) => !asset)) return false;
      replaceVisibleAssets(restored);
      nextId = Math.max(1, Number(snapshot.nextId) || 1);
      return true;
    }

    // 仅在历史确实新增/截断/重置后由调用方执行。当前资源、初始快照和所有可重做
    // 快照可达的贴图均保留；其余缓存才可安全释放。
    function pruneHistoryCache(historySnapshots = []) {
      const retainedIds = new Set(assets.map((asset) => asset.id));
      historySnapshots.forEach((snapshot) => {
        snapshot?.customAssets?.assetIds?.forEach((assetId) => retainedIds.add(String(assetId)));
      });
      historyCache.forEach((asset, assetId) => {
        if (retainedIds.has(assetId)) return;
        URL.revokeObjectURL(asset.objectUrl);
        historyCache.delete(assetId);
      });
    }

    // [DIY工程文件-自定义贴图导出] 工程 JSON 只保存原始字节和元数据，绝不能写入临时 blob URL 或本地路径。
    async function exportProjectAssets() {
      return Promise.all(assets.map(async (asset) => {
        const bytes = new Uint8Array(await asset.file.arrayBuffer());
        return {
          id: asset.id,
          name: asset.name,
          mimeType: asset.file.type || 'application/octet-stream',
          byteLength: bytes.byteLength,
          dataBase64: bytesToBase64(bytes),
        };
      }));
    }

    // [DIY工程文件-自定义贴图预检] 读取工程前先把所有图片字节构造成独立暂存资源，失败时不触碰当前资源库。
    function stageProjectAssets(records) {
      if (!Array.isArray(records)) throw new Error('自定义贴图数据必须是数组');
      const ids = new Set();
      const staged = [];
      for (const record of records) {
        const id = String(record?.id ?? '').trim();
        const name = String(record?.name ?? '').trim();
        const mimeType = String(record?.mimeType ?? '').trim().toLowerCase();
        const bytes = base64ToBytes(record?.dataBase64);
        if (!/^custom:\d+$/.test(id) || ids.has(id) || !name || !mimeType.startsWith('image/') || !bytes) {
          throw new Error(`自定义贴图数据无效：${name || id || '未知贴图'}`);
        }
        if (bytes.byteLength !== Number(record?.byteLength)) throw new Error(`自定义贴图长度不匹配：${name}`);
        ids.add(id);
        const file = new File([bytes], name, { type: mimeType });
        staged.push(Object.freeze({ id, name, file, objectUrl: URL.createObjectURL(file) }));
      }
      const idsAsNumbers = staged.map((asset) => Number(asset.id.slice('custom:'.length)) || 0);
      return Object.freeze({
        assets: Object.freeze(staged),
        nextId: Math.max(1, ...idsAsNumbers.map((id) => id + 1)),
      });
    }

    // [DIY工程文件-自定义贴图事务] 替换时不立即回收旧 URL；调用方恢复工程失败即可无损回滚。
    function applyProjectAssetStage(stage) {
      if (!stage?.assets || !Array.isArray(stage.assets)) throw new Error('自定义贴图暂存数据无效');
      const previous = [...assets];
      const previousCache = new Map(historyCache);
      const previousNextId = nextId;
      replaceVisibleAssets(stage.assets);
      historyCache.clear();
      stage.assets.forEach(cacheAsset);
      nextId = stage.nextId;
      let settled = false;
      return Object.freeze({
        commit() {
          if (settled) return;
          settled = true;
          previousCache.forEach((asset) => URL.revokeObjectURL(asset.objectUrl));
        },
        rollback() {
          if (settled) return;
          settled = true;
          stage.assets.forEach((asset) => URL.revokeObjectURL(asset.objectUrl));
          replaceVisibleAssets(previous);
          historyCache.clear();
          previousCache.forEach((asset, assetId) => historyCache.set(assetId, asset));
          nextId = previousNextId;
        },
      });
    }

    return Object.freeze({ assets, importFiles, get, remove, revokeAll, getHistorySnapshot, restoreHistorySnapshot, pruneHistoryCache, exportProjectAssets, stageProjectAssets, applyProjectAssetStage });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createCustomAssetLibrary });
})();
