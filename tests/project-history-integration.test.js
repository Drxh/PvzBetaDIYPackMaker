// [DIY新增-工程历史集成测试] 使用真实场景、图层树和变量状态模块验证快照往返。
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
]) vm.runInContext(fs.readFileSync(path.join(root, relative), 'utf8'), context);
const api = browserWindow.PvzBetaDIYMaker;

function createFixture() {
  const sceneState = api.createSceneState({ nodes: [] });
  const layerTreeState = api.createLayerTreeState({ nodes: sceneState.nodes, rootName: 'Page01' });
  const manager = api.createSceneManagerState({
    initialScene: { id: 'scene_1', name: 'Page01', sceneState, layerTreeState, activeNodeId: null },
    createSceneState: api.createSceneState,
    createLayerTreeState: api.createLayerTreeState,
  });
  const variables = api.createVariableLibrary();
  const capture = () => ({ scenes: manager.getSnapshot(), variables: variables.getSnapshot() });
  const restore = (snapshot) => {
    manager.restoreSnapshot(snapshot.scenes);
    variables.restoreSnapshot(snapshot.variables);
  };
  const history = api.createProjectHistory({ capture, restore, maxEntries: 100 });
  return { manager, variables, history };
}

test('真实变量库新增变量后可撤回和重做', () => {
  const { variables, history } = createFixture();
  const saved = variables.save('Save', { name: 'gold', type: 'int', value: '123' });
  assert.ok(saved.entry);
  history.record('新增变量 Save.gold');
  history.undo();
  assert.equal(variables.list('Save').length, 0);
  history.redo();
  assert.equal(variables.list('Save')[0].value, '123');
});

test('变量名称在单个与批量保存时都会清理首尾空格', () => {
  const variables = api.createVariableLibrary();
  const single = variables.save('Save', { name: '  score  ', type: 'int', value: '1' });
  assert.equal(single.entry?.name, 'score');
  const batch = variables.saveBatch('Data', { name: '  reward  ', type: 'int', value: '0', count: 2 });
  assert.equal(batch.entries.map((entry) => entry.name).join(','), 'reward_1,reward_2');
  assert.equal(variables.save('Save', { name: '   ', type: 'int', value: '0' }).error, 'empty-name');
});

// [DIY回归测试-变量命名清理] 编辑现有变量也必须清理首尾空格，清理后为空则拒绝且保留原值。
test('编辑变量时清理首尾空格，清理后为空不覆盖已有变量', () => {
  const variables = api.createVariableLibrary();
  const created = variables.save('Save', { name: 'score', type: 'int', value: '1' });
  const edited = variables.save('Save', { id: created.entry.id, name: '  scoreUpdated  ', type: 'int', value: '2' });
  assert.equal(edited.entry?.name, 'scoreUpdated');
  const rejected = variables.save('Save', { id: created.entry.id, name: '   ', type: 'int', value: '3' });
  assert.equal(rejected.error, 'empty-name');
  assert.equal(variables.get('Save', created.entry.id)?.name, 'scoreUpdated');
});

test('Config 变量可调整注册顺序，并由工程历史完整撤回和重做', () => {
  const { variables, history } = createFixture();
  const title = variables.save('Config', { name: 'title', type: 'const', value: '标题' }).entry;
  const message = variables.save('Config', { name: 'message', type: 'const', value: '正文' }).entry;
  history.record('新增 Config 变量');
  assert.equal(variables.move('Config', message.id, -1), true);
  history.record(`调整变量顺序 Config.${message.name}`);
  assert.equal(JSON.stringify(variables.list('Config').map((entry) => entry.name)), JSON.stringify(['message', 'title']));
  history.undo();
  assert.equal(JSON.stringify(variables.list('Config').map((entry) => entry.name)), JSON.stringify(['title', 'message']));
  history.redo();
  assert.equal(JSON.stringify(variables.list('Config').map((entry) => entry.name)), JSON.stringify(['message', 'title']));
  assert.equal(variables.move('Save', title.id, 1), false);
});

test('Config 支持可选字体与背景 RGB，并可拖放目标位置重排', () => {
  const variables = api.createVariableLibrary();
  const first = variables.save('Config', {
    name: 'title', type: 'const', value: '标题', textColor: '0x112233', buttonColor: '0x445566FF',
  }).entry;
  const second = variables.save('Config', {
    name: 'body', type: 'string', value: '正文', textColor: null, buttonColor: null,
  }).entry;
  assert.equal(first.textColor, '0x112233FF');
  assert.equal(first.buttonColor, '0x445566FF');
  assert.equal(Object.hasOwn(second, 'textColor'), false);
  assert.equal(variables.save('Config', { name: 'bad', type: 'const', value: 'x', textColor: 'blue' }).error, 'invalid-color');
  assert.equal(variables.moveTo('Config', second.id, 0), true);
  assert.equal(JSON.stringify(variables.list('Config').map((entry) => entry.name)), JSON.stringify(['body', 'title']));
});

test('真实场景节点新增、图层文件夹和选中状态可完整恢复', () => {
  const { manager, history } = createFixture();
  const active = manager.getActiveScene();
  active.sceneState.addImageNode({ name: 'Sun', ddImage: '0x1', x: 10, y: 20, width: 40, height: 30 });
  active.layerTreeState.syncNodes(active.sceneState.nodes);
  active.layerTreeState.createFolder();
  manager.setActiveNodeId('Image01');
  history.record('新增贴图 Sun');
  history.undo();
  assert.equal(manager.getActiveScene().sceneState.nodes.length, 0);
  assert.equal(manager.getActiveScene().layerTreeState.getTree().children.length, 0);
  history.redo();
  const restored = manager.getActiveScene();
  assert.equal(restored.sceneState.nodes[0].name, 'Sun');
  assert.equal(restored.activeNodeId, 'Image01');
  assert.ok(restored.layerTreeState.getTree().children.some((entry) => entry.kind === 'folder'));
});

test('场景新增/重命名/删除和默认场景均纳入快照恢复', () => {
  const { manager, history } = createFixture();
  const created = manager.createScenes({ name: '第二场景' });
  history.record('新增场景 第二场景');
  manager.renameScene(created.activeScene.id, '新名称');
  history.record('重命名场景 新名称');
  manager.setDefaultScene(created.activeScene.id);
  history.record('设置默认场景 新名称');
  history.undo();
  assert.equal(manager.getDefaultSceneId(), 'scene_1');
  history.undo();
  assert.equal(manager.getScenes()[1].name, '第二场景');
  history.undo();
  assert.equal(manager.getScenes().length, 1);
  history.redo();
  assert.equal(manager.getScenes().length, 2);
});

test('场景快照恢复后保留每个场景独立的节点、文件夹和活动场景', () => {
  const { manager, history } = createFixture();
  const second = manager.createScenes({ name: 'Page02' }).activeScene;
  second.sceneState.addImageNode({ name: '背景', ddImage: '0x2', x: 0, y: 0, width: 100, height: 100 });
  second.layerTreeState.syncNodes(second.sceneState.nodes);
  manager.setActiveNodeId('Image01');
  history.record('新增贴图 背景');
  manager.switchScene('scene_1');
  history.undo();
  history.redo();
  assert.equal(manager.getActiveScene().id, second.id);
  assert.equal(manager.getActiveScene().sceneState.nodes[0].name, '背景');
  assert.equal(manager.getActiveScene().activeNodeId, 'Image01');
});

test('工程读取会在原生贴图预览补回后才建立已保存的历史基线', () => {
  const source = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const loadStart = source.indexOf('async function applyProjectFile(file)');
  const loadEnd = source.indexOf('\nfunction requestProjectLoad', loadStart);
  const loadBody = source.slice(loadStart, loadEnd);
  const previewRefresh = loadBody.indexOf('await refreshSceneDDImages();');
  const resetHistory = loadBody.indexOf('projectHistory.reset({ markSaved: true });');
  assert.ok(previewRefresh >= 0, '读取工程应等待原生贴图预览恢复');
  assert.ok(resetHistory > previewRefresh, '历史基线必须晚于原生预览恢复，避免把预览 URL 误记为未保存修改');
});
