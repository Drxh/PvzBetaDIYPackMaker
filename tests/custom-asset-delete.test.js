const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');
const customLibrary = fs.readFileSync(path.resolve(__dirname, '../src/resources/custom-asset-library.js'), 'utf8');
const buttonLibrary = fs.readFileSync(path.resolve(__dirname, '../src/editor/button-component-library.js'), 'utf8');

test('自定义贴图提供删除入口，并阻止仍被按钮或画布引用的资源删除', () => {
  assert.match(app, /data-delete-custom-asset/);
  assert.match(app, /function requestDeleteCustomAsset\(assetId\)/);
  assert.match(app, /buttonComponentLibrary\.countResourceReferences\(asset\.id\)/);
  assert.match(app, /仍被画布中的 \$\{sceneReferenceCount\} 个贴图节点引用/);
  assert.doesNotMatch(app.match(/function requestDeleteCustomAsset\(assetId\) \{[\s\S]*?\n\}/)?.[0] ?? '', /removeImageNodesByResourceId/);
  assert.match(customLibrary, /function remove\(assetId\)/);
  assert.match(customLibrary, /URL\.revokeObjectURL\(asset\.objectUrl\)/);
  assert.match(buttonLibrary, /\['shapes', 'custom'\]\.includes/);
});
