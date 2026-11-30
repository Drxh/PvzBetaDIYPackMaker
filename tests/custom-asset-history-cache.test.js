const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.resolve(__dirname, '../src/resources/custom-asset-library.js'), 'utf8');

function createLibrary() {
  const revoked = [];
  let nextUrl = 1;
  const window = {};
  vm.runInNewContext(source, vm.createContext({
    window,
    URL: {
      createObjectURL: () => `blob:custom-${nextUrl++}`,
      revokeObjectURL: (value) => revoked.push(value),
    },
    btoa: (value) => Buffer.from(value, 'binary').toString('base64'),
    atob: (value) => Buffer.from(value, 'base64').toString('binary'),
    Uint8Array,
  }));
  return { library: window.PvzBetaDIYMaker.createCustomAssetLibrary(), revoked };
}

test('自定义贴图导入后进入历史快照，撤回和重做复用缓存中的同一预览 URL', () => {
  const { library, revoked } = createLibrary();
  const [asset] = library.importFiles([{ name: 'diy按钮.png', type: 'image/png', size: 3, lastModified: 1 }]);
  const afterImport = library.getHistorySnapshot();
  assert.equal(JSON.stringify(afterImport.assetIds), JSON.stringify([asset.id]));

  library.remove(asset.id);
  const afterDelete = library.getHistorySnapshot();
  assert.equal(JSON.stringify(afterDelete.assetIds), JSON.stringify([]));
  assert.equal(revoked.length, 0, '普通删除不能提前释放可重做的图片缓存');

  assert.equal(library.restoreHistorySnapshot(afterImport), true);
  assert.equal(library.get(asset.id).objectUrl, asset.objectUrl);
  assert.equal(library.restoreHistorySnapshot(afterDelete), true);
  assert.equal(library.get(asset.id), null);

  library.pruneHistoryCache([{ customAssets: afterImport }, { customAssets: afterDelete }]);
  assert.equal(revoked.length, 0, '仍可从历史恢复时不得释放缓存');
  library.pruneHistoryCache([{ customAssets: afterDelete }]);
  assert.deepEqual(revoked, [asset.objectUrl], '历史分支明确覆盖后才释放缓存 URL');
  assert.equal(library.restoreHistorySnapshot(afterImport), false);
});

test('工程历史暴露初始、当前和可重做快照，供资源缓存判断可达性', () => {
  const historySource = fs.readFileSync(path.resolve(__dirname, '../src/editor/project-history-state.js'), 'utf8');
  const window = {};
  vm.runInNewContext(historySource, vm.createContext({ window, structuredClone, queueMicrotask }));
  const state = { customAssets: { assetIds: [] } };
  const history = window.PvzBetaDIYMaker.createProjectHistory({
    capture: () => state,
    restore: (snapshot) => { state.customAssets = snapshot.customAssets; return true; },
  });
  state.customAssets = { assetIds: ['custom:1'] };
  history.record('新增贴图 diy按钮.png');
  state.customAssets = { assetIds: ['custom:1', 'custom:2'] };
  history.record('新增贴图 diy背景.png');
  history.undo();
  assert.equal(
    JSON.stringify(history.getSnapshots().map((snapshot) => snapshot.customAssets.assetIds)),
    JSON.stringify([[], ['custom:1'], ['custom:1', 'custom:2']]),
  );
});
