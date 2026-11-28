// [DIY新增-工程历史恢复集成测试] 使用真实 Scene/图层/变量模块验证任意历史跳转、引用重建与快照隔离。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const browserWindow = {};
const context = vm.createContext({ window: browserWindow, structuredClone });
for (const relative of [
  'src/editor/scene-state.js',
  'src/editor/layer-tree-state.js',
  'src/editor/scene-manager-state.js',
  'src/editor/variable-library.js',
  'src/editor/project-history-state.js',
  'src/editor/project-history-restore.js',
]) vm.runInContext(fs.readFileSync(path.join(root, relative), 'utf8'), context);
const api = browserWindow.PvzBetaDIYMaker;

function createFixture() {
  const initialState = api.createSceneState({ nodes: [] });
  const initialTree = api.createLayerTreeState({ nodes: initialState.nodes, rootName: 'Page01' });
  const sceneManager = api.createSceneManagerState({
    initialScene: { id: 'scene_1', name: 'Page01', sceneState: initialState, layerTreeState: initialTree, activeNodeId: null },
    createSceneState: api.createSceneState,
    createLayerTreeState: api.createLayerTreeState,
  });
  const variableLibrary = api.createVariableLibrary();
  const restoreCalls = { button: 0, font: 0, shape: 0 };
  const makeLibrary = (key) => {
    let value = [];
    return {
      getSnapshot: () => ({ components: structuredClone(value), nextId: 1 }),
      restoreSnapshot: (snapshot) => { restoreCalls[key] += 1; value = structuredClone(snapshot.components || []); return true; },
      add: (entry) => value.push(structuredClone(entry)),
      list: () => structuredClone(value),
    };
  };
  const buttonComponentLibrary = makeLibrary('button');
  const fontComponentLibrary = makeLibrary('font');
  const shapeAssetLibrary = {
    getSnapshot: () => ({ assets: [], nextId: 1 }),
    restoreSnapshot: () => { restoreCalls.shape += 1; return true; },
  };
  const deps = { sceneManager, variableLibrary, buttonComponentLibrary, fontComponentLibrary, shapeAssetLibrary };
  const capture = () => ({
    scenes: sceneManager.getSnapshot(),
    variables: variableLibrary.getSnapshot(),
    buttonComponents: buttonComponentLibrary.getSnapshot(),
    fontComponents: fontComponentLibrary.getSnapshot(),
    shapeAssets: shapeAssetLibrary.getSnapshot(),
  });
  let latestRefs = null;
  const restore = (snapshot) => {
    const result = api.restoreProjectHistoryState(snapshot, capture(), deps);
    if (!result?.ok) return false;
    latestRefs = result;
    return true;
  };
  const history = api.createProjectHistory({ capture, restore, maxEntries: 100 });
  return { sceneManager, variableLibrary, buttonComponentLibrary, fontComponentLibrary, shapeAssetLibrary, restoreCalls, capture, history, get latestRefs() { return latestRefs; } };
}

test('新增两个贴图后点击第一个历史项只恢复第一个贴图，初始和最新状态均可往返', () => {
  const f = createFixture();
  const scene = f.sceneManager.getActiveScene();
  const first = scene.sceneState.addImageNode({ name: '第一张贴图', ddImage: 'IMAGE_A', x: 10, y: 20, width: 80, height: 60 });
  scene.layerTreeState.syncNodes(scene.sceneState.nodes);
  f.sceneManager.setActiveNodeId(first.id);
  f.variableLibrary.save('Save', { name: 'gold', type: 'int', value: '100' });
  assert.equal(f.history.record('新增贴图 第一张贴图'), true);
  const firstEntryId = f.history.getEntries()[0].id;

  const activeAfterFirst = f.sceneManager.getActiveScene();
  const second = activeAfterFirst.sceneState.addImageNode({ name: '第二张贴图', ddImage: 'IMAGE_B', x: 120, y: 30, width: 70, height: 70 });
  activeAfterFirst.layerTreeState.syncNodes(activeAfterFirst.sceneState.nodes);
  f.sceneManager.setActiveNodeId(second.id);
  f.variableLibrary.save('Data', { name: 'score', type: 'int', value: '200' });
  assert.equal(f.history.record('新增贴图 第二张贴图'), true);
  const latestEntryId = f.history.getEntries()[1].id;

  const oldSceneState = f.sceneManager.getActiveScene().sceneState;
  assert.equal(f.history.jumpTo(firstEntryId), true);
  const firstRestored = f.sceneManager.getActiveScene();
  assert.notEqual(firstRestored.sceneState, oldSceneState);
  assert.deepEqual(firstRestored.sceneState.nodes.map((node) => node.name), ['第一张贴图']);
  assert.equal(firstRestored.layerTreeState.getFlattenedNodeIds().length, 1);
  assert.equal(firstRestored.activeNodeId, first.id);
  assert.deepEqual(f.variableLibrary.list('Save').map((entry) => entry.name), ['gold']);
  assert.equal(f.variableLibrary.list('Data').length, 0);
  assert.equal(f.history.getState().cursor, 1);
  assert.equal(f.history.getState().canRedo, true);
  assert.equal(f.history.getEntries()[1].id, latestEntryId);

  assert.equal(f.history.jumpTo('history:initial'), true);
  assert.equal(f.sceneManager.getActiveScene().sceneState.nodes.length, 0);
  assert.equal(f.sceneManager.getActiveScene().layerTreeState.getFlattenedNodeIds().length, 0);
  assert.equal(f.variableLibrary.list('Save').length, 0);
  assert.equal(f.variableLibrary.list('Data').length, 0);

  assert.equal(f.history.jumpTo(latestEntryId), true);
  const latestRestored = f.sceneManager.getActiveScene();
  assert.deepEqual(latestRestored.sceneState.nodes.map((node) => node.name), ['第一张贴图', '第二张贴图']);
  assert.equal(latestRestored.layerTreeState.getFlattenedNodeIds().length, 2);
  assert.equal(latestRestored.activeNodeId, second.id);
  assert.deepEqual(f.variableLibrary.list('Save').map((entry) => entry.name), ['gold']);
  assert.deepEqual(f.variableLibrary.list('Data').map((entry) => entry.name), ['score']);
  assert.equal(f.history.getState().cursor, 2);
  assert.equal(f.history.getState().canRedo, false);
});

test('历史快照不会被后续节点属性修改污染', () => {
  const f = createFixture();
  const active = f.sceneManager.getActiveScene();
  const node = active.sceneState.addImageNode({ name: '旧名称', ddImage: 'IMAGE_A', x: 12, y: 13, width: 40, height: 50 });
  node.nested = { style: { tint: 'red' } };
  active.layerTreeState.syncNodes(active.sceneState.nodes);
  f.sceneManager.setActiveNodeId(node.id);
  f.history.record('新增贴图 旧名称');
  const oldEntryId = f.history.getEntries()[0].id;

  node.name = '新名称';
  node.x = 900;
  node.nested.style.tint = 'blue';
  f.history.record('修改节点 新名称');

  assert.equal(f.history.jumpTo(oldEntryId), true);
  const restored = f.sceneManager.getActiveScene().sceneState.nodes[0];
  assert.equal(restored.name, '旧名称');
  assert.equal(restored.x, 12);
  assert.equal(restored.nested.style.tint, 'red');
});

test('从旧历史状态新增节点后清除后续重做分支', () => {
  const f = createFixture();
  const active = f.sceneManager.getActiveScene();
  const first = active.sceneState.addImageNode({ name: '第一张', ddImage: 'IMAGE_A', x: 0, y: 0, width: 20, height: 20 });
  active.layerTreeState.syncNodes(active.sceneState.nodes);
  f.history.record('新增贴图 第一张');
  const firstId = f.history.getEntries()[0].id;
  active.sceneState.addImageNode({ name: '第二张', ddImage: 'IMAGE_B', x: 30, y: 0, width: 20, height: 20 });
  active.layerTreeState.syncNodes(active.sceneState.nodes);
  f.history.record('新增贴图 第二张');
  assert.equal(f.history.jumpTo(firstId), true);

  const current = f.sceneManager.getActiveScene();
  const third = current.sceneState.addImageNode({ name: '第三张', ddImage: 'IMAGE_C', x: 60, y: 0, width: 20, height: 20 });
  current.layerTreeState.syncNodes(current.sceneState.nodes);
  f.sceneManager.setActiveNodeId(third.id);
  f.history.record('新增贴图 第三张');
  assert.deepEqual(f.sceneManager.getActiveScene().sceneState.nodes.map((node) => node.name), ['第一张', '第三张']);
  assert.equal(f.history.getState().canRedo, false);
  assert.equal(JSON.stringify(f.history.getEntries().map((entry) => entry.label)), JSON.stringify(['新增贴图 第一张', '新增贴图 第三张']));
});

test('恢复历史后场景引用重建，默认场景、选中节点、图层与变量同时恢复', () => {
  const f = createFixture();
  const created = f.sceneManager.createScenes({ name: '第二场景' });
  const secondScene = created.activeScene;
  const node = secondScene.sceneState.addImageNode({ name: '目标节点', ddImage: 'IMAGE_A', x: 8, y: 9, width: 20, height: 30 });
  secondScene.layerTreeState.syncNodes(secondScene.sceneState.nodes);
  f.sceneManager.setActiveNodeId(node.id);
  f.sceneManager.setDefaultScene(secondScene.id);
  f.variableLibrary.save('Config', { name: 'mode', type: 'string', value: 'hard' });
  f.history.record('新增场景和节点');
  const entryId = f.history.getEntries()[0].id;

  f.sceneManager.switchScene('scene_1');
  f.sceneManager.setDefaultScene('scene_1');
  f.variableLibrary.remove('Config', 'mode');
  const stale = f.sceneManager.getActiveScene().sceneState;

  assert.equal(f.history.jumpTo(entryId), true);
  assert.notEqual(f.sceneManager.getActiveScene().sceneState, stale);
  assert.equal(f.sceneManager.getActiveScene().id, secondScene.id);
  assert.equal(f.sceneManager.getDefaultSceneId(), secondScene.id);
  assert.equal(f.sceneManager.getActiveScene().activeNodeId, node.id);
  assert.equal(f.sceneManager.getActiveScene().layerTreeState.getFlattenedNodeIds().length, 1);
  assert.equal(f.variableLibrary.list('Config')[0].value, 'hard');
  assert.equal(f.latestRefs.sceneState, f.sceneManager.getActiveScene().sceneState);
  assert.equal(f.latestRefs.layerTreeState, f.sceneManager.getActiveScene().layerTreeState);
});

test('恢复模块只恢复实际变化的按钮、文字和形状库', () => {
  const f = createFixture();
  const before = f.capture();
  f.buttonComponentLibrary.add({ id: 'button_1', name: '按钮 A' });
  const after = f.capture();
  const result = api.restoreProjectHistoryState(before, after, {
    sceneManager: f.sceneManager,
    variableLibrary: f.variableLibrary,
    buttonComponentLibrary: f.buttonComponentLibrary,
    fontComponentLibrary: f.fontComponentLibrary,
    shapeAssetLibrary: f.shapeAssetLibrary,
  });
  assert.ok(result.ok);
  assert.equal(f.restoreCalls.button, 1);
  assert.equal(f.restoreCalls.font, 0);
  assert.equal(f.restoreCalls.shape, 0);
});
