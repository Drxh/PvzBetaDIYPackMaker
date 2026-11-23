// [DIY新增-基础图层静态测试] 使用 Node 内置测试框架验证 Scene 层级模型与页面集成约定；不启动浏览器或游戏。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '..');
const sceneStateSource = fs.readFileSync(path.join(projectRoot, 'src/editor/scene-state.js'), 'utf8');
const layerTreeSource = fs.readFileSync(path.join(projectRoot, 'src/editor/layer-tree-state.js'), 'utf8');
const appSource = fs.readFileSync(path.join(projectRoot, 'app.js'), 'utf8');
const indexSource = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
const stylesSource = fs.readFileSync(path.join(projectRoot, 'styles.css'), 'utf8');

function createState() {
  const browserWindow = {};
  vm.runInNewContext(sceneStateSource, { window: browserWindow });
  const createSceneState = browserWindow.PvzBetaDIYMaker.createSceneState;
  return createSceneState({
    nodes: [
      { id: 'back', name: '背景', type: '图片', locked: false },
      { id: 'middle', name: '中层', type: '文字', locked: true },
      { id: 'front', name: '前景', type: '按钮', locked: false },
    ],
  });
}

function ids(state) {
  return Array.from(state.nodes, (node) => node.id);
}

test('Scene 节点数组按图层树扁平顺序同步，索引越大 z-index 越高', () => {
  const state = createState();
  assert.deepEqual(ids(state), ['back', 'middle', 'front']);
  assert.equal(state.getLayerIndex('back') + 1, 1);
  assert.equal(state.getLayerIndex('front') + 1, 3);
  assert.match(appSource, /style="z-index:\$\{sceneState\.getLayerIndex\(node\.id\) \+ 1\}/);
  assert.match(appSource, /function syncSceneNodeOrderFromLayerTree\(\)[\s\S]*?layerTreeState\.getFlattenedNodeIds\(\)[\s\S]*?sceneState\.nodes\.splice/);
});

test('上移一层和下移一层只交换相邻层级', () => {
  const state = createState();
  state.moveLayer('middle', 1);
  assert.deepEqual(ids(state), ['back', 'front', 'middle']);
  state.moveLayer('middle', -1);
  assert.deepEqual(ids(state), ['back', 'middle', 'front']);
});

test('置顶和置底分别移动到最高与最低 z-index', () => {
  const state = createState();
  state.moveLayerToTop('back');
  assert.deepEqual(ids(state), ['middle', 'front', 'back']);
  state.moveLayerToBottom('back');
  assert.deepEqual(ids(state), ['back', 'middle', 'front']);
});

test('层级边界安全：底层不能继续下移，顶层不能继续上移', () => {
  const state = createState();
  const before = ids(state);
  assert.equal(state.moveLayer('back', -1).id, 'back');
  assert.equal(state.moveLayer('front', 1).id, 'front');
  assert.equal(state.moveLayerToBottom('back').id, 'back');
  assert.equal(state.moveLayerToTop('front').id, 'front');
  assert.deepEqual(ids(state), before);
  assert.equal(state.moveLayerToTop('missing'), null);
  assert.equal(state.moveLayerToBottom('missing'), null);
});

test('图层点击可选中锁定节点，锁定仅阻止画布直接点选', () => {
  assert.match(appSource, /const clickedOnCanvas = Boolean\(nodeElement\?\.closest\('#sceneCards'\)\);\s*if \(clickedNode && \(!clickedOnCanvas \|\| !clickedNode\.locked\)\) selectNode\(clickedNode\.id\);/);
  assert.match(appSource, /row\.className = `layer-row[^\n]*node\.locked \? ' is-locked'/);
});

test('图层操作与既有 +/- 快捷键共用同父级排序入口并刷新 z-index、列表和选中状态', () => {
  assert.match(appSource, /function changeSelectedLayerOrder\(delta\)[\s\S]*?layerTreeState\.moveNodeInParent\(activeNodeId, delta\)[\s\S]*?renderSceneNodes\(\);\s*selectNode\(activeNodeId\);/);
  assert.match(appSource, /if \(increaseLayer \|\| decreaseLayer\) \{\s*if \(changeSelectedLayerOrder\(increaseLayer \? 1 : -1\)\)/);
});

test('无选中节点或同级边界时不会改变图层树', () => {
  assert.match(appSource, /if \(!activeNodeId \|\| !layerTreeState\.moveNodeInParent\(activeNodeId, delta\)\) return false;/);
  assert.match(layerTreeSource, /function moveNodeInParent\(nodeId, delta\)[\s\S]*?Math\.max\(0, Math\.min\(located\.entries\.length - 1/);
  assert.match(indexSource, /id="layerList"/);
  assert.match(stylesSource, /\.layer-tree/);
});
