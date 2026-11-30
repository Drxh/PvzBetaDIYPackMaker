// [DIY新增-形状贴图编辑删除测试] 形状资源编辑必须更新按钮引用，删除入口不得被资源拖拽吞掉。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const librarySource = read('src/editor/button-component-library.js');
const appSource = read('app.js');
const htmlSource = read('index.html');
const cssSource = read('styles.css');

function createLibrary() {
  const window = {};
  const context = vm.createContext({
    window,
    structuredClone,
    URL: { revokeObjectURL() {} },
  });
  vm.runInContext(librarySource, context);
  return window.PvzBetaDIYMaker.createButtonComponentLibrary();
}

test('形状资源编辑会刷新按钮状态与子贴图引用，删除前可统计全部引用', () => {
  const library = createLibrary();
  const draft = library.createDraft();
  library.setDraftImage(draft, 'default', {
    id: 'shape:1', name: '旧矩形', source: 'shapes', objectUrl: 'blob:old', ownsObjectUrl: false,
  });
  draft.children = [{
    id: 'child:1', type: '贴图', image: {
      resourceId: 'shape:1', name: '旧矩形', source: 'shapes', objectUrl: 'blob:old', ownsObjectUrl: false,
    },
  }];
  const component = library.addDraft(draft, '形状按钮');
  assert.equal(library.countResourceReferences('shape:1'), 2);
  assert.equal(library.refreshResourceReference('shape:1', { name: '新矩形', objectUrl: 'blob:new' }), 2);
  const refreshed = library.get(component.id);
  assert.equal(refreshed.images.default.objectUrl, 'blob:new');
  assert.equal(refreshed.children[0].image.name, '新矩形');
  assert.equal(library.countResourceReferences('shape:missing'), 0);
});

test('形状资源卡提供编辑删除入口，并阻止按钮拖拽抢走操作点击', () => {
  assert.match(htmlSource, /id="shapeDeleteDialog"/);
  assert.match(appSource, /dataset\.editShapeAsset = asset\.id/);
  assert.match(appSource, /dataset\.deleteShapeAsset = asset\.id/);
  assert.match(appSource, /requestDeleteShapeAsset\(deleteShapeAsset\.dataset\.deleteShapeAsset\)/);
  assert.match(appSource, /confirmDeleteShapeAsset\(\)/);
  assert.match(appSource, /data-edit-shape-asset.*data-delete-shape-asset/);
  assert.match(appSource, /function refreshShapeAssetConsumers\(asset\)[\s\S]*?refreshImageResourcePreview[\s\S]*?refreshButtonImageResourceReference[\s\S]*?refreshResourceReference/);
});

test('工程恢复后会通过场景管理器补回形状 SVG 预览，而不是读取轻量场景菜单项', () => {
  const source = appSource.match(/function rehydrateSceneLocalAssetPreviews\(\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.match(source, /shapeAssetLibrary\.list\(\)\.forEach/);
  assert.match(source, /sceneManager\.refreshImageResourcePreview/);
  assert.match(source, /sceneManager\.refreshButtonImageResourceReference/);
  assert.match(source, /buttonComponentLibrary\.refreshResourceReference/);
  assert.doesNotMatch(source, /sceneManager\.getScenes\(\)/);
});

test('形状缩放点与字体缩放点都具备八方向定位规则', () => {
  for (const direction of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
    assert.match(cssSource, new RegExp(`data-shape-resize-handle=\\"${direction}\\"`));
  }
});
