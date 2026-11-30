// [DIY新增-Scenes 场景管理静态测试] 使用 Node 内置 node:test 验证命名、批量回滚、场景隔离与 UI 切换接入。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');
const sceneStateSource = read('src/editor/scene-state.js');
const layerTreeSource = read('src/editor/layer-tree-state.js');
const managerSource = read('src/editor/scene-manager-state.js');
const appSource = read('app.js');
const htmlSource = read('index.html');
const stylesSource = read('styles.css');

function createManager(seedNodes = [{ id: 'Node01', name: '初始节点', type: '图片' }]) {
  const browserWindow = {};
  const context = vm.createContext({ window: browserWindow, structuredClone });
  vm.runInContext(sceneStateSource, context);
  vm.runInContext(layerTreeSource, context);
  vm.runInContext(managerSource, context);
  const api = browserWindow.PvzBetaDIYMaker;
  const sceneState = api.createSceneState({ nodes: seedNodes.map((node) => ({ ...node })) });
  const layerTreeState = api.createLayerTreeState({ nodes: sceneState.nodes, rootName: 'Page01' });
  const manager = api.createSceneManagerState({
    initialScene: {
      id: 'scene_1',
      name: 'Page01',
      sceneState,
      layerTreeState,
      activeNodeId: seedNodes[0]?.id ?? null,
    },
    createSceneState: api.createSceneState,
    createLayerTreeState: api.createLayerTreeState,
  });
  return { manager, api };
}

test('中文场景名通过校验', () => {
  const { manager } = createManager();
  assert.equal(manager.validateSceneName('关卡一').valid, true);
  assert.equal(manager.validateSceneName('第十关_困难').valid, true);
});

test('英文和数字场景名通过校验', () => {
  const { manager } = createManager();
  assert.equal(manager.validateSceneName('Stage01').valid, true);
  assert.equal(manager.validateSceneName('boss-room_2').valid, true);
});

test('空名称、双引号和控制字符均不合法', () => {
  const { manager } = createManager();
  assert.equal(manager.validateSceneName('').reason, 'empty');
  assert.equal(manager.validateSceneName('   ').reason, 'empty');
  assert.equal(manager.validateSceneName('Scene"01').valid, false);
  assert.equal(manager.validateSceneName('Scene\n01').valid, false);
  assert.equal(manager.validateSceneName('Scene\n').valid, false);
  assert.equal(manager.validateSceneName('Scene\t').valid, false);
  assert.equal(manager.validateSceneName('关卡 1').valid, false);
  assert.equal(manager.createScenes({ name: '' }).error, 'empty-name');
  assert.equal(manager.createScenes({ name: 'Bad"Name' }).error, 'invalid-name');
  assert.equal(manager.getScenes().length, 1);
});

test('单个新增成功并自动切换到新场景', () => {
  const { manager } = createManager();
  const result = manager.createScenes({ name: '新场景01' });
  assert.equal(result.ok, true);
  assert.equal(result.scenes.length, 1);
  assert.equal(result.scenes[0].name, '新场景01');
  assert.equal(manager.getActiveScene().id, result.scenes[0].id);
  assert.equal(manager.getActiveScene().activeNodeId, null);
  assert.equal(manager.getActiveScene().sceneState.nodes.length, 0);
});

test('%d 批量新增按 1 开始替换并一次性创建', () => {
  const { manager } = createManager();
  const result = manager.createScenes({ name: '关卡_%d', batch: true, count: 3 });
  assert.equal(result.ok, true);
  assert.deepEqual(Array.from(result.scenes, (scene) => scene.name), ['关卡_1', '关卡_2', '关卡_3']);
  assert.equal(manager.getActiveScene().name, '关卡_1');
});

test('批量名称未写 %d 时自动追加 _%d', () => {
  const { manager } = createManager();
  const result = manager.createScenes({ name: 'BossStage', batch: true, count: 2 });
  assert.equal(result.ok, true);
  assert.deepEqual(Array.from(result.scenes, (scene) => scene.name), ['BossStage_1', 'BossStage_2']);
});

test('批量新增遇到已有名称冲突时整批回滚', () => {
  const { manager } = createManager();
  const existing = manager.createScenes({ name: '关卡_2' });
  assert.equal(existing.ok, true);
  const activeBefore = manager.getActiveScene().id;
  const sceneCountBefore = manager.getScenes().length;
  const result = manager.createScenes({ name: '关卡_%d', batch: true, count: 3 });
  assert.equal(result.ok, false);
  assert.equal(result.error, 'duplicate-name');
  assert.deepEqual(Array.from(result.duplicateNames), ['关卡_2']);
  assert.equal(manager.getScenes().length, sceneCountBefore);
  assert.equal(manager.getActiveScene().id, activeBefore);
});

test('批量新增遇到非法名称时不创建任何一项', () => {
  const { manager } = createManager();
  const before = manager.getScenes().length;
  const result = manager.createScenes({ name: '关卡"%d', batch: true, count: 3 });
  assert.equal(result.ok, false);
  assert.equal(result.error, 'invalid-name');
  assert.equal(manager.getScenes().length, before);
});

test('多个场景的节点数组、图层树和选中状态相互隔离', () => {
  const { manager } = createManager([
    { id: 'A1', name: '场景A节点1', type: '图片' },
    { id: 'A2', name: '场景A节点2', type: '图片' },
  ]);
  const first = manager.getActiveScene();
  const folder = first.layerTreeState.createFolder();
  first.layerTreeState.moveEntry('A2', folder.id, 'inside');
  manager.setActiveNodeId('A2');

  const secondResult = manager.createScenes({ name: '场景B' });
  assert.equal(secondResult.ok, true);
  const second = manager.getActiveScene();
  second.sceneState.nodes.push({ id: 'B1', name: '场景B节点', type: '文字' });
  second.layerTreeState.syncNodes(second.sceneState.nodes);
  manager.setActiveNodeId('B1');

  assert.deepEqual(Array.from(second.sceneState.nodes, (node) => node.id), ['B1']);
  assert.deepEqual(Array.from(first.sceneState.nodes, (node) => node.id), ['A1', 'A2']);
  assert.equal(second.layerTreeState.getParentId('B1'), second.layerTreeState.rootId);
  assert.equal(first.layerTreeState.getParentId('A2'), folder.id);

  manager.switchScene(first.id);
  assert.equal(manager.getActiveScene().activeNodeId, 'A2');
  assert.equal(manager.getActiveScene().layerTreeState.getParentId('A2'), folder.id);
  manager.switchScene(second.id);
  assert.equal(manager.getActiveScene().activeNodeId, 'B1');
});

test('受控节点遍历可读取所有场景的真实节点，并支持排除目标场景', () => {
  const { manager } = createManager([{ id: 'first-node', name: '初始节点', type: '图片' }]);
  const second = manager.createScenes({ name: '第二场景' }).activeScene;
  second.sceneState.nodes.push({ id: 'second-node', name: '条件节点', type: '图片', visibleCondition: 'Save.555 == 5' });
  const visited = [];
  manager.forEachNode((scene, node) => visited.push(`${scene.id}:${node.id}`));
  assert.deepEqual(Array.from(visited), ['scene_1:first-node', `${second.id}:second-node`]);
  const excludingSecond = [];
  manager.forEachNode((scene, node) => excludingSecond.push(`${scene.id}:${node.id}`), { excludeSceneId: second.id });
  assert.deepEqual(Array.from(excludingSecond), ['scene_1:first-node']);
});

test('场景切换后 UI 刷新画布、图层和属性面板，并清除无选中节点状态', () => {
  // [DIY修复-Scenes 新结构断言] 不再依赖 details，真实点击回归由 scene-menu-interactions.test.js 覆盖。
  assert.match(htmlSource, /<div class="scene-dropdown" id="sceneDropdown"/);
  assert.match(htmlSource, /id="sceneCreateDialog"/);
  assert.match(htmlSource, /id="sceneCreateBatch"/);
  assert.doesNotMatch(htmlSource, /<button class="tool-selected"[^>]*>↖ 选择<\/button>/);
  assert.match(appSource, /function switchActiveScene\(sceneId\)[\s\S]*?sceneState = nextScene\.sceneState;[\s\S]*?layerTreeState = nextScene\.layerTreeState;[\s\S]*?renderSceneNodes\(\);[\s\S]*?selectNode\(activeNodeId\)/);
  assert.match(appSource, /function selectNode\(nodeId\) \{\s*const node = nodeId == null \? null : getNode\(nodeId\);[\s\S]*?elements\.nodeName\.value = '';[\s\S]*?syncNodePropertySections\(null\);[\s\S]*?syncButtonNodeProperties\(null\)/);
  assert.match(appSource, /sceneManager\.setActiveNodeId\(node\.id\)/);
  assert.match(appSource, /createSceneMenuController\(\{/);
  assert.match(appSource, /attachSceneManagerEvents\(\);/);
  assert.match(appSource, /attachLayerTreeEvents\(\);/);
  assert.match(appSource, /const clickedOnCanvas = Boolean\(nodeElement\?\.closest\('#sceneCards'\)\);/);
  assert.match(appSource, /if \(clickedNode && \(!clickedOnCanvas \|\| !clickedNode\.locked\)\) selectNode\(clickedNode\.id\);/);
  assert.match(stylesSource, /\.scene-select/);
  assert.match(stylesSource, /\.scene-create-dialog/);
});

test('Scene 切换保留原图层树模块且场景管理仅新增独立删除接口', () => {
  const { manager } = createManager();
  assert.equal(typeof manager.switchScene, 'function');
  assert.equal(typeof manager.createScenes, 'function');
  assert.equal(typeof manager.deleteScene, 'function');
  assert.equal('duplicateScene' in manager, false);
  assert.equal('moveScene' in manager, false);
  assert.match(htmlSource, /src="src\/editor\/layer-tree-state\.js\?v=/);
  assert.match(htmlSource, /src="src\/editor\/scene-manager-state\.js\?v=/);
});


// [DIY停用-Page01 内置限制测试] 旧版错误地禁止初始场景改名，此断言已由下面的正确行为测试替代。
/*
test('默认 Page01 被标记为内置场景且不能重命名', () => {
  const { manager } = createManager();
  const builtIn = manager.getScenes()[0];
  assert.equal(builtIn.name, 'Page01');
  assert.equal(builtIn.isBuiltin, true);
  const result = manager.renameScene(builtIn.id, 'MainPage');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'builtin-scene');
  assert.equal(manager.getScenes()[0].name, 'Page01');
  assert.equal(manager.getActiveScene().layerTreeState.getTree().name, 'Page01');
});
*/

// [DIY新增-Page01 可重命名回归测试] 初始场景与普通场景相同，改名保留 Scene ID、节点、文件夹与选中状态。
test('默认 Page01 可以重命名并同步图层根名称，不改变节点状态', () => {
  const { manager } = createManager([
    { id: 'init_1', name: '节点一', type: '图片' },
    { id: 'init_2', name: '节点二', type: '文字' },
  ]);
  const initial = manager.getActiveScene();
  const folder = initial.layerTreeState.createFolder();
  initial.layerTreeState.moveEntry('init_2', folder.id, 'inside');
  manager.setActiveNodeId('init_2');
  const originalNodes = JSON.stringify(initial.sceneState.nodes);
  const originalOrder = Array.from(initial.layerTreeState.getFlattenedNodeIds());

  const result = manager.renameScene(initial.id, '我的主场景_01');
  assert.equal(result.ok, true);
  assert.equal(result.previousName, 'Page01');
  assert.equal(result.scene.name, '我的主场景_01');
  assert.equal(manager.getActiveScene().id, initial.id);
  assert.equal(manager.getActiveScene().activeNodeId, 'init_2');
  assert.equal(manager.getActiveScene().layerTreeState.getTree().name, '我的主场景_01');
  assert.equal(manager.getActiveScene().layerTreeState.getParentId('init_2'), folder.id);
  assert.equal(JSON.stringify(manager.getActiveScene().sceneState.nodes), originalNodes);
  assert.deepEqual(Array.from(manager.getActiveScene().layerTreeState.getFlattenedNodeIds()), originalOrder);
  assert.equal('isBuiltin' in manager.getScenes()[0], false);
});

// [DIY新增-非活动初始场景改名测试] Page01 切出后也允许重命名，其他场景保持当前选中状态。
test('非当前 Page01 也能重命名，且不会切换当前场景', () => {
  const { manager } = createManager();
  const initialId = manager.getActiveScene().id;
  const created = manager.createScenes({ name: '其他场景' });
  const activeId = created.activeScene.id;
  const result = manager.renameScene(initialId, '主页');
  assert.equal(result.ok, true);
  assert.equal(manager.getActiveScene().id, activeId);
  assert.equal(manager.switchScene(initialId).name, '主页');
  assert.equal(manager.getActiveScene().layerTreeState.getTree().name, '主页');
});

test('普通场景允许重命名并同步图层根名称，不切换活动场景', () => {
  const { manager } = createManager();
  const created = manager.createScenes({ name: '旧名称' });
  assert.equal(created.ok, true);
  const sceneId = created.activeScene.id;
  const result = manager.renameScene(sceneId, '最终关卡_02-困难');
  assert.equal(result.ok, true);
  assert.equal(result.previousName, '旧名称');
  assert.equal(result.scene.name, '最终关卡_02-困难');
  assert.equal(manager.getActiveScene().id, sceneId);
  assert.equal(manager.getActiveScene().layerTreeState.getTree().name, '最终关卡_02-困难');
  assert.equal(manager.getScenes().find((scene) => scene.id === sceneId).name, '最终关卡_02-困难');
});

test('重命名允许中文、英文、数字、下划线和连字符', () => {
  const { manager } = createManager();
  const created = manager.createScenes({ name: 'Before' });
  const sceneId = created.activeScene.id;
  for (const name of ['关卡二', 'Stage_02', 'boss-room-3', '第3关_A-2']) {
    const result = manager.renameScene(sceneId, name);
    assert.equal(result.ok, true, name);
    assert.equal(manager.getActiveScene().name, name);
  }
});

test('重命名拒绝空名称、双引号、控制字符和不允许的字符', () => {
  const { manager } = createManager();
  const created = manager.createScenes({ name: 'RenameTarget' });
  const sceneId = created.activeScene.id;
  for (const name of ['', '   ']) {
    assert.equal(manager.renameScene(sceneId, name).error, 'empty-name');
  }
  for (const name of ['Bad"Name', 'Bad\nName', 'Bad\tName', 'Bad Name', 'Bad.Name', 'Bad/Name']) {
    assert.equal(manager.renameScene(sceneId, name).error, 'invalid-name', JSON.stringify(name));
  }
  assert.equal(manager.getActiveScene().name, 'RenameTarget');
});

test('重命名不能与其他场景重名，但允许保留自己的原名称', () => {
  const { manager } = createManager();
  const first = manager.createScenes({ name: 'StageA' });
  const firstId = first.activeScene.id;
  const second = manager.createScenes({ name: 'StageB' });
  const secondId = second.activeScene.id;
  assert.equal(manager.renameScene(secondId, 'StageA').error, 'duplicate-name');
  assert.equal(manager.renameScene(secondId, 'StageB').ok, true);
  assert.equal(manager.renameScene(firstId, 'Page01').error, 'duplicate-name');
  assert.deepEqual(Array.from(manager.getScenes(), (scene) => scene.name), ['Page01', 'StageA', 'StageB']);
});

// [DIY新增-Page01 校验一致性] 初始场景使用和其他场景完全一致的重命名规则。
test('Page01 拒绝空名、双引号、控制字符和与其他场景重名', () => {
  const { manager } = createManager();
  const first = manager.getActiveScene();
  const created = manager.createScenes({ name: 'Stage2' });
  assert.equal(created.ok, true);
  for (const name of ['', '  ']) {
    assert.equal(manager.renameScene(first.id, name).error, 'empty-name');
  }
  for (const name of ['Bad"Name', 'Bad\nName', 'Bad\u0001Name', 'Bad Name']) {
    assert.equal(manager.renameScene(first.id, name).error, 'invalid-name');
  }
  assert.equal(manager.renameScene(first.id, 'Stage2').error, 'duplicate-name');
  assert.equal(manager.renameScene(first.id, 'Page01').ok, true);
  assert.equal(manager.getScenes()[0].name, 'Page01');
  assert.equal(manager.getActiveScene().id, created.activeScene.id);
});

test('重命名不存在的场景返回明确错误', () => {
  const { manager } = createManager();
  assert.equal(manager.renameScene('missing_scene', 'NewName').error, 'scene-not-found');
});

// [DIY调整-合并 Scenes 下拉测试] 旧的原生 select + 独立 ⋯ 结构停用；行内操作全部来自唯一的场景下拉面板。
test('一个场景下拉框提供切换、重命名、默认操作、分页与独立新增入口', () => {
  const activeHtml = htmlSource.replace(/<!--[\s\S]*?-->/g, '');
  // [DIY修复-Scenes 弹层结构] 普通触发按钮和显式隐藏的 panel 取代原生 details。
  assert.match(activeHtml, /<div class="scene-dropdown" id="sceneDropdown"/);
  assert.match(activeHtml, /id="sceneMenuTrigger"/);
  assert.match(activeHtml, /id="sceneMenuPanel"[^>]*hidden/);
  assert.match(activeHtml, /<span id="sceneSelect">/);
  assert.doesNotMatch(activeHtml, /id="sceneManagementMenu"|<span>Scenes<\/span>\s*<b>\//);
  assert.match(activeHtml, /id="sceneManagementList"/);
  assert.match(activeHtml, /id="scenePagePrev"/);
  assert.match(activeHtml, /id="scenePageIndicator"/);
  assert.match(activeHtml, /id="scenePageNext"/);
  assert.match(activeHtml, /id="sceneCreateEntry"/);
  assert.match(activeHtml, /class="scene-management-separator"/);
  assert.match(appSource, /name\.dataset\.switchScene = scene\.id/);
  assert.match(appSource, /rename\.dataset\.renameScene = scene\.id/);
  assert.match(appSource, /makeDefault\.dataset\.setDefaultScene = scene\.id/);
  assert.match(appSource, /remove\.dataset\.deleteScene = scene\.id/);
  assert.match(appSource, /remove\.disabled = page\.total <= 1/);
  assert.match(appSource, /remove\.title = remove\.disabled \? '至少保留一个场景'/);
  assert.match(appSource, /deleteScene: \(sceneId\) => deleteSceneFromManager\(sceneId\)/);
  assert.match(appSource, /makeDefault\.disabled = scene\.isDefault/);
  assert.match(appSource, /makeDefault\.textContent = scene\.isDefault \? '默认场景' : '设置默认'/);
  assert.match(appSource, /sceneManager\.setDefaultScene\(sceneId\)/);
  assert.match(appSource, /switchScene: \(sceneId\) => switchActiveScene\(sceneId\)/);
  assert.match(appSource, /sceneManager\.getScenePage\(scenePageIndex\)/);
  assert.match(appSource, /elements\.sceneCreateEntry\.disabled = !page\.canAddScene/);
  assert.match(appSource, /sceneMenuController\.bind\(\)/);
  assert.match(appSource, /function openSceneRenameDialog\(sceneId\)[\s\S]*?if \(!scene \|\| !elements\.sceneRenameDialog\) return false/);
  assert.match(stylesSource, /\.scene-dropdown > \.scene-management-panel/);
  assert.match(stylesSource, /\.scene-management-pagination/);
});

// [DIY新增-默认 ID 与唯一标记测试] Page01 初始化默认，但可以改名并被其他场景替代。
test('Page01 初始默认，设置其他场景后保持唯一默认且不切换画布', () => {
  const { manager } = createManager();
  const first = manager.getActiveScene();
  assert.equal(manager.getDefaultSceneId(), first.id);
  assert.equal(manager.getScenes()[0].isDefault, true);
  const created = manager.createScenes({ name: '第二页' });
  const secondId = created.activeScene.id;
  const activeBefore = manager.getActiveScene().id;
  assert.equal(manager.getScenes().filter((item) => item.isDefault).length, 1);
  assert.equal(manager.getScenes()[0].isDefault, true);
  assert.equal(manager.setDefaultScene(secondId).ok, true);
  assert.equal(manager.getActiveScene().id, activeBefore);
  assert.equal(manager.getScenes().find((scene) => scene.id === first.id).isDefault, false);
  assert.equal(manager.getScenes().find((scene) => scene.id === secondId).isDefault, true);
  assert.equal(manager.getScenes().filter((scene) => scene.isDefault).length, 1);
  assert.equal(manager.setDefaultScene(first.id).ok, true);
  assert.equal(manager.getDefaultSceneId(), first.id);
  assert.equal(manager.setDefaultScene('not-exist').error, 'scene-not-found');
});

// [DIY新增-场景元信息测试] 默认场景 ID/名称可供后续导出方读取，但此模块不生成运行时 JSON。
test('场景元数据包含唯一默认场景 ID 与名称，重命名后仍指向同一 ID', () => {
  const { manager } = createManager();
  const created = manager.createScenes({ name: 'Stage02' });
  const secondId = created.activeScene.id;
  manager.setDefaultScene(secondId);
  manager.renameScene(secondId, '关卡二');
  const metadata = manager.getSceneData();
  assert.equal(metadata.defaultSceneId, secondId);
  assert.equal(metadata.defaultSceneName, '关卡二');
  assert.equal(metadata.scenes.filter((scene) => scene.isDefault).length, 1);
  assert.equal(metadata.scenes.find((scene) => scene.isDefault).id, secondId);
  assert.equal(manager.getActiveScene().name, '关卡二');
});

// [DIY新增-五项分页测试] 30 个场景必须正好六页；任意页返回不超过五项。
test('场景列表每页最多五项，边界页数安全且与默认标记一致', () => {
  const { manager } = createManager();
  assert.equal(manager.createScenes({ name: 'Scene_%d', batch: true, count: 29 }).ok, true);
  assert.equal(manager.getScenes().length, 30);
  for (let pageIndex = 0; pageIndex < 6; pageIndex += 1) {
    const page = manager.getScenePage(pageIndex);
    assert.equal(page.pageNumber, pageIndex + 1);
    assert.equal(page.pageCount, 6);
    assert.equal(page.scenes.length, 5);
    assert.equal(page.total, 30);
    assert.equal(page.canAddScene, false);
  }
  assert.equal(manager.getScenePage(-4).pageIndex, 0);
  assert.equal(manager.getScenePage(999).pageIndex, 5);
  assert.equal(manager.getScenePage(NaN).pageIndex, 0);
  const last = manager.getScenePage(5);
  assert.equal(last.scenes[4].name, 'Scene_29');
});

// [DIY新增-30 场景容量测试] 满额单个/批量都拒绝，活动场景、数量及默认场景均不改变。
test('满额 30 个场景时拒绝继续新增，全部场景保持不变', () => {
  const { manager } = createManager();
  assert.equal(manager.createScenes({ name: 'Stage_%d', batch: true, count: 29 }).ok, true);
  const activeBefore = manager.getActiveScene().id;
  const defaultBefore = manager.getDefaultSceneId();
  assert.equal(manager.createScenes({ name: 'Extra' }).error, 'scene-limit');
  assert.equal(manager.createScenes({ name: 'Extra_%d', batch: true, count: 2 }).error, 'scene-limit');
  assert.equal(manager.getScenes().length, 30);
  assert.equal(manager.getActiveScene().id, activeBefore);
  assert.equal(manager.getDefaultSceneId(), defaultBefore);
});

// [DIY新增-批量剩余容量测试] 剩余一格时批量两项原子失败，单个仍允许使用最后名额。
test('接近 30 上限时批量超额整批回滚，单个可填满最后一格', () => {
  const { manager } = createManager();
  assert.equal(manager.createScenes({ name: 'Stage_%d', batch: true, count: 28 }).ok, true);
  const previous = manager.getActiveScene().id;
  assert.equal(manager.getScenes().length, 29);
  assert.equal(manager.createScenes({ name: 'Next_%d', batch: true, count: 2 }).error, 'scene-limit');
  assert.equal(manager.getScenes().length, 29);
  assert.equal(manager.getActiveScene().id, previous);
  assert.equal(manager.createScenes({ name: 'Last' }).ok, true);
  assert.equal(manager.getScenes().length, 30);
});

// [DIY新增-分页切换与场景隔离测试] 翻页与默认操作不改变节点，场景切换仍使用独立的节点/图层树。
test('场景列表分页和默认场景操作不会修改节点、图层或选中状态', () => {
  const { manager } = createManager([{ id: 'origin', name: '原节点', type: '图片' }]);
  const initial = manager.getActiveScene();
  const snapshot = JSON.stringify(initial.sceneState.nodes);
  const created = manager.createScenes({ name: 'B_%d', batch: true, count: 6 });
  assert.equal(created.ok, true);
  manager.getScenePage(1);
  manager.setDefaultScene(created.activeScene.id);
  manager.switchScene(initial.id);
  assert.equal(JSON.stringify(initial.sceneState.nodes), snapshot);
  assert.equal(manager.getActiveScene().activeNodeId, 'origin');
});


// [DIY新增-普通场景删除测试] 删除普通场景会从列表中移除其独立节点、图层树和选中状态容器。
test('删除普通场景会完整移除对应独立编辑状态', () => {
  const { manager } = createManager([{ id: 'origin', name: '初始节点', type: '图片' }]);
  const created = manager.createScenes({ name: '待删除场景' });
  const target = created.activeScene;
  target.sceneState.nodes.push({ id: 'delete-node', name: '待清理节点', type: '图片' });
  target.layerTreeState.syncNodes(target.sceneState.nodes);
  const folder = target.layerTreeState.createFolder();
  target.layerTreeState.moveEntry('delete-node', folder.id, 'inside');
  manager.setActiveNodeId('delete-node');
  manager.switchScene('scene_1');

  const result = manager.deleteScene(target.id);
  assert.equal(result.ok, true);
  assert.equal(result.deletedScene.id, target.id);
  assert.equal(result.deletedScene.name, '待删除场景');
  assert.equal(manager.getScenes().some((scene) => scene.id === target.id), false);
  assert.equal(manager.switchScene(target.id), null);
  assert.equal(manager.getActiveScene().id, 'scene_1');
  assert.equal(manager.getActiveScene().sceneState.nodes.some((node) => node.id === 'delete-node'), false);
});

// [DIY新增-当前场景删除邻接测试] 删除当前场景优先切换删除位置的下一项；删除最后一项时切换上一项。
test('删除当前场景后优先切换下一个，末项删除则切换上一个', () => {
  const { manager } = createManager();
  const created = manager.createScenes({ name: '场景_%d', batch: true, count: 3 });
  const [first, middle, last] = created.scenes;
  manager.switchScene(middle.id);
  const deleteMiddle = manager.deleteScene(middle.id);
  assert.equal(deleteMiddle.ok, true);
  assert.equal(deleteMiddle.activeChanged, true);
  assert.equal(manager.getActiveScene().id, last.id);

  const deleteLast = manager.deleteScene(last.id);
  assert.equal(deleteLast.ok, true);
  assert.equal(deleteLast.activeChanged, true);
  assert.equal(manager.getActiveScene().id, first.id);
});

// [DIY新增-非当前场景删除隔离] 删除非当前场景不得替换活动场景对象、节点数组、图层树或选中节点。
test('删除非当前场景不改变当前画布、图层和选中状态', () => {
  const { manager } = createManager([{ id: 'selected-node', name: '当前节点', type: '图片' }]);
  const created = manager.createScenes({ name: '非当前场景' });
  const targetId = created.activeScene.id;
  manager.switchScene('scene_1');
  manager.setActiveNodeId('selected-node');
  const activeBefore = manager.getActiveScene();
  const nodesBefore = activeBefore.sceneState.nodes;
  const layerTreeBefore = activeBefore.layerTreeState;
  const selectedBefore = activeBefore.activeNodeId;

  const result = manager.deleteScene(targetId);
  assert.equal(result.ok, true);
  assert.equal(result.activeChanged, false);
  assert.equal(manager.getActiveScene(), activeBefore);
  assert.equal(manager.getActiveScene().sceneState.nodes, nodesBefore);
  assert.equal(manager.getActiveScene().layerTreeState, layerTreeBefore);
  assert.equal(manager.getActiveScene().activeNodeId, selectedBefore);
});

// [DIY新增-默认场景删除回退] 删除默认场景后，将删除后当前正在编辑的场景设为唯一默认。
test('删除默认场景后当前场景成为唯一默认，包括删除当前默认场景', () => {
  const { manager } = createManager();
  const created = manager.createScenes({ name: '场景_%d', batch: true, count: 2 });
  const [first, second] = created.scenes;
  manager.switchScene(second.id);
  manager.setDefaultScene(first.id);

  const deleteNonCurrentDefault = manager.deleteScene(first.id);
  assert.equal(deleteNonCurrentDefault.ok, true);
  assert.equal(deleteNonCurrentDefault.defaultChanged, true);
  assert.equal(manager.getActiveScene().id, second.id);
  assert.equal(manager.getDefaultSceneId(), second.id);
  assert.equal(manager.getScenes().filter((scene) => scene.isDefault).length, 1);

  manager.setDefaultScene(second.id);
  const deleteCurrentDefault = manager.deleteScene(second.id);
  assert.equal(deleteCurrentDefault.ok, true);
  assert.equal(deleteCurrentDefault.activeChanged, true);
  assert.equal(deleteCurrentDefault.defaultChanged, true);
  assert.equal(manager.getDefaultSceneId(), manager.getActiveScene().id);
  assert.equal(manager.getScenes().filter((scene) => scene.isDefault).length, 1);
});

// [DIY新增-最后场景删除保护] 最后一个场景不可删除，活动、默认和编辑状态均保持不变。
test('最后一个场景删除被拒绝并保留原状态', () => {
  const { manager } = createManager([{ id: 'only-node', name: '唯一节点', type: '图片' }]);
  const activeBefore = manager.getActiveScene();
  const result = manager.deleteScene(activeBefore.id);
  assert.equal(result.ok, false);
  assert.equal(result.error, 'last-scene');
  assert.equal(manager.getScenes().length, 1);
  assert.equal(manager.getActiveScene(), activeBefore);
  assert.equal(manager.getDefaultSceneId(), activeBefore.id);
  assert.equal(manager.getActiveScene().sceneState.nodes[0].id, 'only-node');
});

// [DIY新增-删除后容量恢复] 30 个场景删除一个后重新开放新增入口，并允许补足到 30 个。
test('满 30 个场景删除一个后恢复新增权限', () => {
  const { manager } = createManager();
  assert.equal(manager.createScenes({ name: '场景_%d', batch: true, count: 29 }).ok, true);
  assert.equal(manager.getScenePage(5).canAddScene, false);
  const removeId = manager.getScenes()[29].id;
  assert.equal(manager.deleteScene(removeId).ok, true);
  assert.equal(manager.getScenes().length, 29);
  assert.equal(manager.getScenePage(5).canAddScene, true);
  assert.equal(manager.createScenes({ name: '补充场景' }).ok, true);
  assert.equal(manager.getScenes().length, 30);
});

// [DIY新增-删除末页最后一项分页修正] 删除第六页唯一末项后，读取器将页码夹回第五页而不产生空页。
test('删除分页最后一页的最后一项后页码自动回到上一有效页', () => {
  const { manager } = createManager();
  assert.equal(manager.createScenes({ name: '场景_%d', batch: true, count: 25 }).ok, true);
  const lastScene = manager.getScenes()[25];
  const before = manager.getScenePage(5);
  assert.equal(before.pageNumber, 6);
  assert.equal(before.scenes.length, 1);
  assert.equal(manager.deleteScene(lastScene.id).ok, true);
  const after = manager.getScenePage(5);
  assert.equal(after.pageIndex, 4);
  assert.equal(after.pageNumber, 5);
  assert.equal(after.pageCount, 5);
  assert.equal(after.scenes.length, 5);
  assert.equal(after.total, 25);
});

test('形状资源更新会同步全部场景与画布按钮快照，删除会清除各场景图片节点及图层项', () => {
  const { manager } = createManager([
    { id: 'shape-active', name: '形状A', type: '图片', ddImage: 'shape:1', previewUrl: 'blob:old' },
    { id: 'native-image', name: '原生图', type: '图片', ddImage: 'IMAGE_NATIVE' },
    {
      id: 'button-a', name: '按钮A', type: '按钮',
      buttonComponent: {
        images: { default: { resourceId: 'shape:1', source: 'shapes', objectUrl: 'blob:old', name: '形状A' } },
        children: [{ id: 'child-a', type: '贴图', image: { resourceId: 'shape:1', source: 'shapes', objectUrl: 'blob:old', name: '形状A' } }],
      },
    },
  ]);
  const second = manager.createScenes({ name: '第二场景' }).activeScene;
  second.sceneState.nodes.push({ id: 'shape-second', name: '形状B', type: '图片', ddImage: 'shape:1', previewUrl: 'blob:old' });
  second.layerTreeState.syncNodes(second.sceneState.nodes);

  assert.equal(manager.refreshImageResourcePreview('shape:1', 'blob:new'), 2);
  assert.equal(manager.getScenes().length, 2);
  assert.equal(second.sceneState.nodes[0].previewUrl, 'blob:new');
  assert.equal(manager.refreshButtonImageResourceReference('shape:1', { name: '形状新名', objectUrl: 'blob:new' }), 2);
  const first = manager.switchScene('scene_1');
  const button = first.sceneState.nodes.find((node) => node.id === 'button-a');
  assert.equal(button.buttonComponent.images.default.objectUrl, 'blob:new');
  assert.equal(button.buttonComponent.children[0].image.name, '形状新名');
  assert.equal(manager.countButtonImageResourceReferences('shape:1'), 2);

  manager.setActiveNodeId('shape-active');
  assert.equal(manager.removeImageNodesByResourceId('shape:1'), 2);
  assert.equal(first.sceneState.nodes.some((node) => node.id === 'shape-active'), false);
  assert.equal(first.layerTreeState.getFlattenedNodeIds().includes('shape-active'), false);
  assert.equal(second.sceneState.nodes.some((node) => node.id === 'shape-second'), false);
  assert.equal(manager.getActiveScene().activeNodeId, 'native-image');
});
