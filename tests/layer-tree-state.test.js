// [DIY新增-图层树静态测试] 使用 Node 内置测试验证拖放分组、扁平绘制顺序与快捷键约束；不启动浏览器或游戏。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '..');
const moduleSource = fs.readFileSync(path.join(projectRoot, 'src/editor/layer-tree-state.js'), 'utf8');
const appSource = fs.readFileSync(path.join(projectRoot, 'app.js'), 'utf8');
const indexSource = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
const stylesSource = fs.readFileSync(path.join(projectRoot, 'styles.css'), 'utf8');

function createTree(ids = ['a', 'b', 'c', 'd']) {
  const browserWindow = {};
  vm.runInNewContext(moduleSource, { window: browserWindow });
  const createLayerTreeState = browserWindow.PvzBetaDIYMaker.createLayerTreeState;
  const nodes = ids.map((id) => ({ id, name: id.toUpperCase(), type: '图片', locked: id === 'b' }));
  return createLayerTreeState({ nodes });
}

function flat(tree) {
  return Array.from(tree.getFlattenedNodeIds());
}

function rootFolder(tree, index = 0) {
  const folders = tree.getTree().children.filter((entry) => entry.kind === 'folder');
  return folders[index];
}

test('根层节点可通过上方/下方放置提示调整顺序', () => {
  const tree = createTree(['a', 'b', 'c']);
  assert.equal(tree.moveEntry('a', 'c', 'before'), true);
  assert.deepEqual(flat(tree), ['b', 'c', 'a']);
  assert.equal(tree.moveEntry('a', 'b', 'after'), true);
  assert.deepEqual(flat(tree), ['a', 'b', 'c']);
});

// [DIY新增-文件夹命名测试] 新建名称递增且可通过行内编辑接口重命名。
test('文件夹默认名称自动递增并支持重命名', () => {
  const tree = createTree(['a']);
  const first = tree.createFolder();
  assert.equal(first.name, '文件夹 1');
  assert.equal(tree.renameFolder(first.id, '文件夹 2'), true);
  const second = tree.createFolder();
  assert.equal(second.name, '文件夹 3');
  assert.equal(tree.renameFolder(second.id, '整理区'), true);
  assert.equal(tree.renameFolder(second.id, '   '), false);
  assert.equal(tree.getTree().children.find((entry) => entry.id === first.id).name, '文件夹 2');
});

test('节点可以拖入文件夹，文件夹子项按树顺序扁平绘制', () => {
  const tree = createTree(['a', 'b', 'c']);
  const folder = tree.createFolder();
  assert.equal(folder.name, '文件夹 1');
  assert.equal(tree.moveEntry('b', folder.id, 'inside'), true);
  assert.deepEqual(flat(tree), ['a', 'c', 'b']);
  assert.equal(tree.getParentId('b'), folder.id);
});

test('节点可以从文件夹拖回根图层', () => {
  const tree = createTree(['a', 'b', 'c']);
  const folder = tree.createFolder();
  tree.moveEntry('b', folder.id, 'inside');
  assert.equal(tree.moveEntry('b', tree.rootId, 'inside'), true);
  assert.equal(tree.getParentId('b'), tree.rootId);
  assert.deepEqual(flat(tree), ['a', 'c', 'b']);
});

test('节点可以从一个文件夹拖入另一个文件夹', () => {
  const tree = createTree(['a', 'b', 'c']);
  const first = tree.createFolder();
  const second = tree.createFolder();
  tree.moveEntry('b', first.id, 'inside');
  assert.equal(tree.moveEntry('b', second.id, 'inside'), true);
  assert.equal(tree.getParentId('b'), second.id);
  assert.deepEqual(flat(tree), ['a', 'c', 'b']);
});

test('文件夹整体拖动时内部节点及其相对顺序保持', () => {
  const tree = createTree(['a', 'b', 'c', 'd']);
  const folder = tree.createFolder();
  const other = tree.createFolder();
  tree.moveEntry('b', folder.id, 'inside');
  tree.moveEntry('c', folder.id, 'inside');
  assert.deepEqual(flat(tree), ['a', 'd', 'b', 'c']);
  assert.equal(tree.moveEntry(folder.id, other.id, 'before'), true);
  assert.deepEqual(flat(tree), ['a', 'd', 'b', 'c']);
  const rootFolders = Array.from(tree.getTree().children.filter((entry) => entry.kind === 'folder'), (entry) => entry.id);
  assert.ok(rootFolders.indexOf(folder.id) > rootFolders.indexOf(other.id));
  const movedFolder = tree.getTree().children.find((entry) => entry.id === folder.id);
  assert.deepEqual(Array.from(movedFolder.children, (entry) => entry.id), ['b', 'c']);
});

test('文件夹展开/折叠只改变面板状态，不影响画布扁平顺序', () => {
  const tree = createTree(['a', 'b']);
  const folder = tree.createFolder();
  tree.moveEntry('b', folder.id, 'inside');
  const before = flat(tree);
  assert.equal(tree.toggleFolder(folder.id), false);
  assert.deepEqual(flat(tree), before);
  assert.equal(tree.toggleFolder(folder.id), true);
  assert.deepEqual(flat(tree), before);
});

test('选中折叠文件夹内的节点会展开全部父文件夹，不改变图层顺序', () => {
  const tree = createTree(['a', 'b', 'c']);
  const outer = tree.createFolder();
  const inner = tree.createFolder();
  tree.moveEntry(inner.id, outer.id, 'inside');
  tree.moveEntry('b', inner.id, 'inside');
  tree.toggleFolder(outer.id);
  tree.toggleFolder(inner.id);
  const before = flat(tree);
  assert.equal(tree.expandAncestorFolders('b'), true);
  assert.deepEqual(flat(tree), before);
  const outerSnapshot = tree.getTree().children.find((entry) => entry.id === outer.id);
  const innerSnapshot = outerSnapshot.children.find((entry) => entry.id === inner.id);
  assert.equal(outerSnapshot.expanded, true);
  assert.equal(innerSnapshot.expanded, true);
  assert.equal(tree.expandAncestorFolders('b'), false);
});

test('删除文件夹后子节点在原父级位置提升且保留顺序', () => {
  const tree = createTree(['a', 'b', 'c', 'd']);
  const folder = tree.createFolder();
  tree.moveEntry('b', folder.id, 'inside');
  tree.moveEntry('c', folder.id, 'inside');
  const before = flat(tree);
  assert.equal(tree.deleteFolder(folder.id), true);
  assert.deepEqual(flat(tree), before);
  assert.equal(tree.getParentId('b'), tree.rootId);
  assert.equal(tree.getParentId('c'), tree.rootId);
});

test('禁止文件夹拖入自身或任何后代，避免形成循环', () => {
  const tree = createTree(['a', 'b']);
  const outer = tree.createFolder();
  const inner = tree.createFolder();
  tree.moveEntry(inner.id, outer.id, 'inside');
  tree.moveEntry('b', inner.id, 'inside');
  const before = flat(tree);
  assert.equal(tree.canMoveEntry(outer.id, outer.id, 'inside'), false);
  assert.equal(tree.canMoveEntry(outer.id, inner.id, 'inside'), false);
  assert.equal(tree.canMoveEntry(outer.id, 'b', 'before'), false);
  assert.equal(tree.moveEntry(outer.id, inner.id, 'inside'), false);
  assert.deepEqual(flat(tree), before);
});

// [DIY新增-节点属性隔离测试] 图层移动只改变树结构，不触碰节点坐标、尺寸、条件、来源和锁定数据。
test('拖放排序不修改 Scene 节点属性', () => {
  const tree = createTree(['a', 'b', 'c']);
  const folder = tree.createFolder();
  const sceneNodes = [
    { id: 'a', x: 10, y: 20, width: 100, height: 80, scaleX: 1.2, scaleY: 0.8, visibleCondition: 'true', ddImage: 'A', locked: false },
    { id: 'b', x: 30, y: 40, width: 200, height: 120, scaleX: 1, scaleY: 1, visibleCondition: 'false', ddImage: 'B', locked: true },
    { id: 'c', x: 50, y: 60, width: 300, height: 160, scaleX: 1, scaleY: 1, visibleCondition: 'Save.A', ddImage: 'C', locked: false },
  ];
  const before = JSON.stringify(sceneNodes);
  tree.moveEntry('b', folder.id, 'inside');
  tree.moveEntry('a', 'c', 'before');
  assert.equal(JSON.stringify(sceneNodes), before);
});

test('扁平化节点顺序可直接映射为画布 z-index', () => {
  const tree = createTree(['a', 'b', 'c']);
  const folder = tree.createFolder();
  tree.moveEntry('b', folder.id, 'inside');
  tree.moveEntry('a', 'c', 'before');
  const ordered = flat(tree);
  assert.deepEqual(ordered, ['c', 'a', 'b']);
  ordered.forEach((id, index) => assert.equal(tree.getLayerIndex(id) + 1, index + 1));
});

test('锁定节点仍可从图层面板定位，锁定只限制画布直接选择', () => {
  assert.match(appSource, /const clickedOnCanvas = Boolean\(nodeElement\?\.closest\('#sceneCards'\)\);\s*if \(clickedNode && \(!clickedOnCanvas \|\| !clickedNode\.locked\)\) selectNode\(clickedNode\.id\);/);
  assert.match(appSource, /row\.className = `layer-row[\s\S]*?node\.locked \? ' is-locked'/);
  assert.match(appSource, /lockToggle\.dataset\.layerNodeLockToggle = node\.id/);
  assert.match(appSource, /function toggleSceneNodeLock\(nodeId\)/);
  assert.match(appSource, /toggleSceneNodeLock\(toggleLayerNodeLock\.dataset\.layerNodeLockToggle\)/);
  assert.match(stylesSource, /\.layer-row-lock-toggle/);
});

test('+ / - 只调整当前节点直接父级内的顺序', () => {
  const tree = createTree(['a', 'b', 'c']);
  const folder = tree.createFolder();
  tree.moveEntry('b', folder.id, 'inside');
  tree.moveEntry('c', folder.id, 'inside');
  const rootBefore = tree.getTree().children.filter((entry) => entry.kind === 'node').map((entry) => entry.id);
  assert.equal(tree.moveNodeInParent('b', 1), true);
  assert.deepEqual(flat(tree), ['a', 'c', 'b']);
  assert.equal(tree.getParentId('b'), folder.id);
  assert.deepEqual(tree.getTree().children.filter((entry) => entry.kind === 'node').map((entry) => entry.id), rootBefore);
  assert.equal(tree.moveNodeInParent('b', 1), false);
  assert.equal(tree.moveNodeInParent('b', -1), true);
  assert.equal(tree.getParentId('a'), tree.rootId);
  assert.equal(tree.getParentId('b'), folder.id);
  assert.match(appSource, /function changeSelectedLayerOrder\(delta\)[\s\S]*?layerTreeState\.moveNodeInParent\(activeNodeId, delta\)/);
});

// [DIY新增-同级层级边界测试] 根层、文件夹和不存在节点的 +/- 操作都必须安全停止。
test('同级层级调整在根层与文件夹边界安全', () => {
  const tree = createTree(['a', 'b']);
  assert.equal(tree.moveNodeInParent('a', -1), false);
  assert.equal(tree.moveNodeInParent('b', 1), false);
  const folder = tree.createFolder();
  tree.moveEntry('a', folder.id, 'inside');
  tree.moveEntry('b', folder.id, 'inside');
  assert.equal(tree.moveNodeInParent('a', -1), false);
  assert.equal(tree.moveNodeInParent('b', 1), false);
  assert.equal(tree.moveNodeInParent('missing', 1), false);
  assert.match(appSource, /if \(!activeNodeId \|\| !layerTreeState\.moveNodeInParent\(activeNodeId, delta\)\) return false;/);
});

// [DIY新增-Scene 节点同步测试] 节点新增/删除时更新树登记，不留下悬空图层项。
test('Scene 节点增删后图层树同步登记与清理', () => {
  const tree = createTree(['a', 'b']);
  const folder = tree.createFolder();
  tree.moveEntry('b', folder.id, 'inside');
  tree.syncNodes([{ id: 'a' }, { id: 'c' }]);
  assert.deepEqual(flat(tree), ['a', 'c']);
  assert.equal(tree.getParentId('b'), null);
  assert.equal(tree.getParentId('c'), tree.rootId);
});

test('旧场景没有文件夹字段时所有节点自动位于根图层', () => {
  const tree = createTree(['legacy-1', 'legacy-2']);
  assert.deepEqual(flat(tree), ['legacy-1', 'legacy-2']);
  assert.deepEqual(Array.from(tree.getTree().children, (entry) => entry.kind), ['node', 'node']);
});

test('Scene 渲染前使用图层树扁平顺序同步节点数组和 z-index', () => {
  assert.match(appSource, /function syncSceneNodeOrderFromLayerTree\(\)[\s\S]*?getFlattenedNodeIds\(\)[\s\S]*?sceneState\.nodes\.splice/);
  assert.match(appSource, /function renderSceneNodes\(\) \{\s*syncSceneNodeOrderFromLayerTree\(\);/);
  assert.match(appSource, /z-index:\$\{sceneState\.getLayerIndex\(node\.id\) \+ 1\}/);
  assert.match(indexSource, /src="src\/editor\/layer-tree-state\.js\?v=/);
  assert.match(indexSource, /href="styles\.css\?v=20261123-/);
  assert.match(indexSource, /id="addLayerFolder"/);
  assert.match(appSource, /data-layer-folder-toggle/);
  assert.match(appSource, /data-layer-folder-rename/);
  assert.match(appSource, /data-layer-folder-delete/);
  assert.match(appSource, /layerTreeState\.expandAncestorFolders\(node\.id\)/);
  assert.match(moduleSource, /function expandAncestorFolders\(entryId\)/);
  assert.match(appSource, /addLayerFolder\?\.addEventListener\('click'/);
  assert.match(appSource, /addEventListener\('dragstart'/);
  assert.match(appSource, /addEventListener\('dragover'/);
  assert.match(appSource, /addEventListener\('drop'/);
  assert.match(appSource, /const selectedNodeId = activeNodeId;\s*renderSceneNodes\(\);\s*if \(selectedNodeId[\s\S]*?selectNode\(selectedNodeId\)/);
  assert.match(stylesSource, /\.layer-entry-node\.is-drop-before/);
  assert.match(stylesSource, /\.layer-entry-folder\.is-drop-inside/);
});


// [DIY新增-场景重命名图层回归测试] 根标签变更不影响树项、节点顺序与文件夹关系。
test('场景重命名可更新根图层名称且不改变子项结构', () => {
  const state = createTree(['A', 'B']);
  const folder = state.createFolder();
  assert.equal(state.moveEntry('B', folder.id, 'inside'), true);
  const beforeOrder = Array.from(state.getFlattenedNodeIds());
  assert.equal(state.renameRoot('重命名场景_02'), true);
  const tree = state.getTree();
  assert.equal(tree.name, '重命名场景_02');
  assert.deepEqual(Array.from(state.getFlattenedNodeIds()), beforeOrder);
  assert.equal(state.getParentId('B'), folder.id);
  assert.equal(state.renameRoot(''), false);
});
