const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

function createManager() {
  const context = { window: {} };
  vm.runInNewContext(
    fs.readFileSync(path.join(root, 'src/editor/button-child-layer-manager.js'), 'utf8'),
    context,
    { filename: 'button-child-layer-manager.js' },
  );
  return context.window.PvzBetaDIYMaker.createButtonChildLayerManager();
}

test('新增按钮子文字默认覆盖已确定的主按钮逻辑尺寸', () => {
  const manager = createManager();
  const draft = { children: [], baseLayerIndex: 0, baseWidth: 96, baseHeight: 120 };
  manager.reset(draft);

  const child = manager.add('text');

  assert.equal(child.x, 0);
  assert.equal(child.y, 0);
  assert.equal(child.width, 96);
  assert.equal(child.height, 120);
  assert.equal(child.fitToButton, true);
});

test('尚未确定主按钮尺寸时，新增子文字保留兼容回退矩形', () => {
  const manager = createManager();
  const draft = { children: [], baseLayerIndex: 0, baseWidth: null, baseHeight: null };
  manager.reset(draft);

  const child = manager.add('text');

  assert.equal(child.width, 180);
  assert.equal(child.height, 64);
});

test('手动调整子文字矩形后保留自定义布局，不再覆盖主按钮', () => {
  const manager = createManager();
  const draft = { children: [], baseLayerIndex: 0, baseWidth: 96, baseHeight: 120 };
  manager.reset(draft);
  const child = manager.add('text');

  const updated = manager.setGeometry(child.id, { x: 8, y: 9, width: 60, height: 30 });

  assert.equal(updated.fitToButton, false);
  assert.equal(updated.x, 8);
  assert.equal(updated.y, 9);
  assert.equal(updated.width, 60);
  assert.equal(updated.height, 30);
});

test('按钮编辑预览使用与场景画布一致的主节点层级槽位', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /previewImage\.style\.zIndex = String\(baseLayerOrder\);/);
  assert.match(app, /previewText\.style\.zIndex = String\(baseLayerOrder \+ 1\);/);
  assert.doesNotMatch(app, /previewImage\.style\.zIndex = String\(baseLayerOrder \* 2\)/);
  assert.match(app, /class="scene-button-layer scene-button-image" style="z-index:\$\{zIndex\}"/);
  assert.match(app, /class="scene-button-layer scene-button-child-text"[\s\S]*?style="z-index:\$\{zIndex\};left:/);
  assert.match(app, /function getButtonChildTextBounds\(layer, baseWidth, baseHeight\)/);
});
