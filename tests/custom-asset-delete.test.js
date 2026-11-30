const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');
const customLibrary = fs.readFileSync(path.resolve(__dirname, '../src/resources/custom-asset-library.js'), 'utf8');
const buttonLibrary = fs.readFileSync(path.resolve(__dirname, '../src/editor/button-component-library.js'), 'utf8');

test('自定义贴图提供删除入口，并阻止按钮模板、按钮节点子控件或画布引用的资源删除', () => {
  assert.match(app, /data-delete-custom-asset/);
  assert.match(app, /function requestDeleteCustomAsset\(assetId\)/);
  assert.match(app, /buttonComponentLibrary\.countResourceReferences\(asset\.id\)/);
  assert.match(app, /sceneManager\.countButtonImageResourceReferences\(asset\.id\)/);
  assert.match(app, /仍被画布中的 \$\{sceneReferenceCount\} 个贴图节点引用/);
  assert.doesNotMatch(app.match(/function requestDeleteCustomAsset\(assetId\) \{[\s\S]*?\n\}/)?.[0] ?? '', /removeImageNodesByResourceId/);
  assert.match(customLibrary, /function remove\(assetId\)/);
  assert.doesNotMatch(customLibrary.match(/function remove\(assetId\) \{[\s\S]*?\n    \}/)?.[0] ?? '', /URL\.revokeObjectURL/);
  assert.match(customLibrary, /function pruneHistoryCache\(historySnapshots = \[\]\)/);
  assert.match(buttonLibrary, /\['shapes', 'custom'\]\.includes/);
});

test('导入和删除自定义贴图均写入历史，并让历史恢复使用缓存快照', () => {
  assert.match(app, /customAssets: customAssetLibrary\.getHistorySnapshot\(\)/);
  assert.match(app, /customAssetLibrary\.restoreHistorySnapshot\(snapshot\.customAssets\)/);
  assert.match(app, /function importCustomImageFiles\(files\) \{[\s\S]*?captureProjectHistorySnapshot\(\)[\s\S]*?customAssetLibrary\.importFiles[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore, \{ historyLabel \}\)/);
  assert.match(app, /function confirmPendingAssetDelete\(\) \{[\s\S]*?customAssetLibrary\.remove\(asset\.id\)[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore, \{ historyLabel: `删除贴图 \$\{removed\.name\}` \}\)/);
  assert.match(app, /function pruneCustomAssetHistoryCache\(\)[\s\S]*?customAssetLibrary\.pruneHistoryCache\(projectHistory\.getSnapshots\(\)\)/);
});
