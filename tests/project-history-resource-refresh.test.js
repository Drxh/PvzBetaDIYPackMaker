// [DIY新增-工程历史资源刷新测试] 实际调用独立路由模块，验证目录隔离、差异刷新与 UI 状态保留。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(projectRoot, 'src/editor/project-history-resource-refresh.js'), 'utf8');
const appSource = fs.readFileSync(path.join(projectRoot, 'app.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
const browserWindow = {};
vm.runInNewContext(source, vm.createContext({ window: browserWindow }));
const { createProjectHistoryResourceRefresh } = browserWindow.PvzBetaDIYMaker;

test('历史恢复辅助模块在主脚本前加载并由 app.js 显式接入', () => {
  assert.match(htmlSource, /src="src\/editor\/project-history-restore\.js\?v=[^"]+"[\s\S]*?src="src\/editor\/project-history-resource-refresh\.js\?v=[^"]+"[\s\S]*?src="src\/editor\/project-history-state\.js\?v=[^"]+"[\s\S]*?src="app\.js\?v=[^"]+"/);
  assert.match(appSource, /restoreProjectHistoryState,\s*[\s\S]*?createProjectHistoryResourceRefresh,/);
  assert.match(appSource, /const projectHistoryResourceRefresh = createProjectHistoryResourceRefresh\(/);
  assert.match(appSource, /restoreProjectHistoryState\(snapshot, previousSnapshot/);
});

function fixture(folder = 'native', search = '') {
  const ui = {
    activeResourceFolder: folder,
    assetSearchQuery: search,
    searchInputValue: search,
    pinnedButtonComponentId: null,
    resourceViewMode: 'icons',
    iconView: true,
    scrollTop: 247,
    nativeDom: { id: 'native-thumb-dom' },
    customDom: { id: 'custom-thumb-dom' },
  };
  const calls = { variables: 0, shapes: 0, custom: 0, buttons: 0, fonts: 0, images: 0, root: 0, search: 0 };
  const refresh = createProjectHistoryResourceRefresh({
    getUiState: () => ({ ...ui }),
    restoreUiState: (saved) => Object.assign(ui, saved),
    refreshVariablePanel: () => {
      calls.variables += 1;
      if (folder === 'variables') {
        ui.scrollTop = 0;
        ui.assetSearchQuery = '';
        ui.searchInputValue = '';
        ui.resourceViewMode = 'list';
        ui.iconView = false;
      }
      return folder === 'variables';
    },
    renderers: {
      shapes: () => { calls.shapes += 1; ui.scrollTop = 0; ui.assetSearchQuery = ''; },
      custom: () => { calls.custom += 1; ui.scrollTop = 0; },
      buttons: () => { calls.buttons += 1; ui.scrollTop = 0; },
      fonts: () => { calls.fonts += 1; ui.scrollTop = 0; },
      'images-summary': () => { calls.images += 1; },
      'root-summary': () => { calls.root += 1; },
      'search-results': () => { calls.search += 1; ui.scrollTop = 0; },
    },
  });
  return { ui, calls, refresh };
}

const base = {
  variables: { scopes: { Save: [], Data: [], Config: [] } },
  shapeAssets: { assets: [{ id: 'shape:1', name: 'Shape A' }] },
  customAssets: { assetIds: ['custom:1'], nextId: 2 },
  buttonComponents: { components: [{ id: 'button:1', name: 'Button A' }] },
  fontComponents: { components: [{ id: 'font:1', name: 'Font A' }] },
};
function changed(key, value) { return { ...base, [key]: value }; }

test('原生贴图目录历史恢复不调用任何资源列表渲染，DOM 节点身份保持不变', () => {
  const f = fixture('native');
  const nativeDom = f.ui.nativeDom;
  const customDom = f.ui.customDom;
  const result = f.refresh.refresh({ before: base, after: changed('shapeAssets', { assets: [] }), activeFolder: 'native' });
  assert.equal(result, 'none');
  assert.equal(f.calls.shapes + f.calls.buttons + f.calls.fonts + f.calls.images + f.calls.root + f.calls.search, 0);
  assert.equal(f.ui.nativeDom, nativeDom);
  assert.equal(f.ui.customDom, customDom);
});

test('自定义贴图只在自己的历史快照变化时刷新，并保持其他目录隔离', () => {
  const f = fixture('custom');
  const nativeDom = f.ui.nativeDom;
  const customDom = f.ui.customDom;
  assert.equal(f.refresh.refresh({ before: base, after: changed('buttonComponents', { components: [] }), activeFolder: 'custom' }), 'none');
  assert.equal(f.calls.buttons, 0);
  assert.equal(f.ui.nativeDom, nativeDom);
  assert.equal(f.ui.customDom, customDom);

  const changedCustom = changed('customAssets', { assetIds: [], nextId: 2 });
  assert.equal(f.refresh.refresh({ before: base, after: changedCustom, activeFolder: 'custom' }), 'custom');
  assert.equal(f.calls.custom, 1);
});

test('形状、按钮、文字目录仅在各自快照变化时刷新对应列表', () => {
  const shapes = fixture('shapes');
  assert.equal(shapes.refresh.refresh({ before: base, after: changed('shapeAssets', { assets: [] }), activeFolder: 'shapes' }), 'shapes');
  assert.equal(shapes.calls.shapes, 1);
  assert.equal(shapes.calls.buttons + shapes.calls.fonts, 0);

  const buttons = fixture('button');
  assert.equal(buttons.refresh.refresh({ before: base, after: changed('buttonComponents', { components: [] }), activeFolder: 'button' }), 'buttons');
  assert.equal(buttons.calls.buttons, 1);
  assert.equal(buttons.calls.shapes + buttons.calls.fonts, 0);

  const fonts = fixture('text');
  assert.equal(fonts.refresh.refresh({ before: base, after: changed('fontComponents', { components: [] }), activeFolder: 'text' }), 'fonts');
  assert.equal(fonts.calls.fonts, 1);
  assert.equal(fonts.calls.shapes + fonts.calls.buttons, 0);
});

test('形状/按钮/文字数据未变化时不重绘当前资源列表', () => {
  for (const folder of ['shapes', 'button', 'text']) {
    const f = fixture(folder);
    assert.equal(f.refresh.refresh({ before: base, after: structuredClone(base), activeFolder: folder }), 'none');
    assert.equal(f.calls.shapes + f.calls.buttons + f.calls.fonts, 0);
  }
});

test('贴图目录只更新计数摘要，不重建原生贴图缩略图', () => {
  const f = fixture('images');
  assert.equal(f.refresh.refresh({ before: base, after: changed('shapeAssets', { assets: [] }), activeFolder: 'images' }), 'images-summary');
  assert.equal(f.calls.images, 1);
  assert.equal(f.calls.shapes, 0);
});

test('控件根目录只更新摘要文字', () => {
  const f = fixture('root');
  const after = { ...base, buttonComponents: { components: [] }, fontComponents: { components: [] } };
  assert.equal(f.refresh.refresh({ before: base, after, activeFolder: 'root' }), 'root-summary');
  assert.equal(f.calls.root, 1);
  assert.equal(f.calls.buttons + f.calls.fonts + f.calls.shapes, 0);
});

test('变量面板打开且变量快照变化时只刷新变量面板并恢复搜索、视图和滚动位置', () => {
  const f = fixture('variables', '"精确变量"');
  const beforeUi = { ...f.ui };
  const after = changed('variables', { scopes: { Save: [{ id: 'v1', name: 'gold' }], Data: [], Config: [] } });
  assert.equal(f.refresh.refresh({ before: base, after, activeFolder: 'variables' }), 'variables');
  assert.equal(f.calls.variables, 1);
  assert.equal(f.calls.shapes + f.calls.buttons + f.calls.fonts, 0);
  assert.equal(f.ui.activeResourceFolder, beforeUi.activeResourceFolder);
  assert.equal(f.ui.assetSearchQuery, beforeUi.assetSearchQuery);
  assert.equal(f.ui.searchInputValue, beforeUi.searchInputValue);
  assert.equal(f.ui.resourceViewMode, beforeUi.resourceViewMode);
  assert.equal(f.ui.iconView, beforeUi.iconView);
  assert.equal(f.ui.scrollTop, beforeUi.scrollTop);
});



// [DIY新增-搜索结果 DOM 复用执行测试] 直接执行 app.js 的搜索局部渲染函数，确认 native/custom 节点从未被移除或替换。
test('搜索结果局部更新时原生与自定义贴图 DOM 保持原对象且不被 detach', () => {
  const app = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');
  const start = app.indexOf('function renderProjectHistoryAssetSearchResults()');
  const end = app.indexOf('// [DIY新增-历史恢复资源刷新路由]', start);
  assert.ok(start >= 0 && end > start);
  const rendererSource = app.slice(start, end);

  class FakeItem {
    constructor(kind, resourceId = null) {
      this.kind = kind;
      this.dataset = resourceId ? { resourceId } : {};
      this.className = kind === 'button' ? 'button-resource-item' : 'asset-item resource-image-item';
      this.parent = null;
      this.removed = false;
    }
    remove() {
      this.removed = true;
      if (this.parent) this.parent.children = this.parent.children.filter((entry) => entry !== this);
      this.parent = null;
    }
  }
  class FakeAssetList {
    constructor(children) {
      this.children = children;
      children.forEach((item) => { item.parent = this; });
    }
    querySelectorAll(selector) {
      if (selector === '[data-resource-id]') return this.children.filter((item) => item.dataset.resourceId);
      if (selector === '.button-resource-item, .button-resource-empty') return this.children.filter((item) => item.kind === 'button' || item.kind === 'empty');
      return [];
    }
    append(item) {
      if (item.parent && item.parent !== this) item.remove();
      item.parent = this;
      this.children.push(item);
    }
  }

  const nativeItem = new FakeItem('native', 'IMAGE_NATIVE');
  const customItem = new FakeItem('custom', 'custom:1');
  const oldShape = new FakeItem('shape', 'shape:old');
  const oldButton = new FakeItem('button');
  const assetList = new FakeAssetList([nativeItem, customItem, oldShape, oldButton]);
  const context = vm.createContext({
    elements: { assetList },
    boundResources: { manifest: { get: (id) => id === 'IMAGE_NATIVE' ? { id } : null } },
    customAssetLibrary: { get: (id) => id === 'custom:1' ? { id, name: '自定义' } : null },
    shapeAssetLibrary: { list: () => [{ id: 'shape:new', name: '新形状', kind: 'rect' }] },
    buttonComponentLibrary: { list: () => [{ id: 'button:new', name: '新按钮' }] },
    ddImageCatalog: [],
    matchesAssetSearch: () => true,
    shapeKindLabel: () => '矩形',
    appendShapeResourceItem: (container, asset) => container.append(new FakeItem('shape', asset.id)),
    createButtonResourceItem: () => new FakeItem('button'),
    document: { createElement: () => new FakeItem('empty') },
  });
  vm.runInContext(`${rendererSource}\nrenderProjectHistoryAssetSearchResults();`, context);

  assert.ok(assetList.children.includes(nativeItem));
  assert.ok(assetList.children.includes(customItem));
  assert.equal(nativeItem.removed, false);
  assert.equal(customItem.removed, false);
  assert.equal(nativeItem.parent, assetList);
  assert.equal(customItem.parent, assetList);
  assert.equal(oldShape.removed, true);
  assert.equal(oldButton.removed, true);
  assert.ok(assetList.children.some((item) => item.kind === 'shape' && item.dataset.resourceId === 'shape:new'));
  assert.ok(assetList.children.some((item) => item.kind === 'button'));
});

test('历史局部刷新后保留目录、精确搜索、视图模式和滚动位置', () => {
  const f = fixture('shapes', '"精确名称"');
  const beforeUi = { ...f.ui };
  const after = changed('shapeAssets', { assets: [] });
  assert.equal(f.refresh.refresh({ before: base, after, activeFolder: 'shapes' }), 'search-results');
  assert.equal(f.calls.search, 1);
  assert.equal(f.ui.activeResourceFolder, beforeUi.activeResourceFolder);
  assert.equal(f.ui.assetSearchQuery, beforeUi.assetSearchQuery);
  assert.equal(f.ui.searchInputValue, beforeUi.searchInputValue);
  assert.equal(f.ui.resourceViewMode, beforeUi.resourceViewMode);
  assert.equal(f.ui.iconView, beforeUi.iconView);
  assert.equal(f.ui.scrollTop, beforeUi.scrollTop);
});
