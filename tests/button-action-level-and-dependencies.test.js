// [DIY新增-进入关卡与删除依赖] 不启动浏览器：保护动作参数、引用扫描和删除后默认值回退链路。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function read(file) {
  return fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
}

const app = read('app.js');
const html = read('index.html');
const css = read('styles.css');
const levels = read('src/editor/level-panel-controller.js');
const variables = read('src/editor/variable-panel-controller.js');
const scenes = read('src/editor/scene-manager-state.js');
const actionUtils = read('src/editor/action-draft-utils.js');

test('进入关卡动作保存关卡 ID，新增后可用搜索选择器选择当前关卡', () => {
  assert.match(app, /actionDraftUtils\.createAction/);
  assert.match(actionUtils, /if \(type === '进入关卡'\) return \{ id, type, levelId: null \}/);
  assert.match(app, /function renderButtonActionLevelPicker\(\)/);
  assert.match(app, /levelPanelController\.getLevels\(\)\.filter/);
  assert.match(app, /action\.levelId = level\.id/);
  assert.match(app, /if \(action\.type === '进入关卡'\) openButtonActionLevelPicker\(action\.id\)/);
  assert.match(app, /未选择关卡/);
  assert.match(app, /action\.type === '进入关卡' && !getButtonActionLevel\(action\)/);
  assert.doesNotMatch(app, /action\.type === '进入关卡' && !levels\.has\(action\.levelId\)/);
  assert.match(html, /id="buttonActionLevelSearch"/);
  assert.match(html, /id="buttonActionLevelPickerList"/);
  assert.match(css, /\.button-action-level-search/);
  assert.match(css, /\.button-action-preview-entry\.is-warning/);
});

test('选择变量弹层可按名称、分区或类型即时筛选，并在打开时聚焦搜索框', () => {
  assert.match(html, /id="buttonActionVariableSearch"/);
  assert.match(app, /const query = String\(elements\.buttonActionVariableSearch\.value/);
  assert.match(app, /`\$\{entry\.name\} \$\{entry\.type\} \$\{scope\}`/);
  assert.match(app, /elements\.buttonActionVariableSearch\.addEventListener\('input', renderButtonActionVariablePicker\)/);
  assert.match(app, /queueMicrotask\(\(\) => elements\.buttonActionVariableSearch\.focus\(\)\)/);
  assert.match(css, /\.button-action-variable-search/);
});

test('弹出弹窗动作只可搜索并引用已完整保存的弹窗', () => {
  assert.match(actionUtils, /if \(type === '弹出弹窗'\) return \{ id, type, popupId: null \}/);
  assert.match(actionUtils, /if \(normalized\.type === '弹出信息'\) normalized\.type = '弹出弹窗'/);
  assert.match(html, /data-button-action-type="弹出弹窗"/);
  assert.match(html, /id="buttonActionPopupPicker"/);
  assert.match(html, /id="buttonActionPopupSearch"/);
  assert.match(app, /function renderButtonActionPopupPicker\(\)/);
  assert.match(app, /function openButtonActionPopupPicker\(actionId\)/);
  assert.match(app, /popupPanelController\.getPopups\(\)/);
  assert.match(app, /if \(action\.type === '弹出弹窗'\) openButtonActionPopupPicker\(action\.id\)/);
  assert.doesNotMatch(html, /createButtonActionPopup/);
  assert.doesNotMatch(app, /function createButtonActionPopup\(/);
  assert.doesNotMatch(app, /allowActionSession/);
  assert.match(css, /\.button-action-popup-search/);
});

test('弹出弹窗与场景跳转、进入关卡互斥，设置变量仍可并存', () => {
  assert.match(actionUtils, /const hasPopup = actionTypes\.includes\('弹出弹窗'\)/);
  assert.match(actionUtils, /const hasSceneOrLevel = actionTypes\.includes\('设置场景'\)/);
  assert.match(actionUtils, /if \(actionType === '弹出弹窗'\) return !hasSceneOrLevel/);
  assert.match(actionUtils, /return !hasPopup && !actionTypes\.includes\('设置场景'\) && !actionTypes\.includes\('进入关卡'\)/);
  assert.match(app, /actionDraftUtils\.isActionTypeAvailable/);
});

test('动作类型菜单和变量、关卡、弹窗选择器打开时遮罩底层操作', () => {
  assert.match(html, /id="buttonActionInteractionShield"/);
  assert.match(app, /function syncButtonActionInteractionShield\(\)/);
  assert.match(app, /!elements\.buttonActionPopupPicker\.hidden/);
  assert.match(app, /elements\.buttonActionInteractionShield\.hidden = !isOpen/);
  assert.match(css, /\.button-action-interaction-shield \{ position: absolute; z-index: 6;/);
  assert.match(css, /\.button-action-variable-picker \{ z-index: 9; \}/);
  assert.match(css, /\.button-action-type-menu \{ z-index: 9; \}/);
});

test('删除变量、场景、关卡和弹窗前扫描引用，确认后清理动作与条件体', () => {
  // getScenes() 只给场景菜单使用，依赖扫描必须读取所有场景的实际节点。
  assert.match(scenes, /function forEachNode\(callback, \{ excludeSceneId = null \} = \{\}\)/);
  assert.match(app, /sceneManager\.forEachNode\(callback, \{ excludeSceneId \}\)/);
  assert.doesNotMatch(app, /function forEachSceneNode[\s\S]*?sceneManager\.getScenes\(\)\.forEach/);
  assert.match(app, /function collectVariableDependencyReferences\(scope, entry\)/);
  assert.match(app, /function collectSceneDependencyReferences\(sceneId\)/);
  assert.match(app, /function collectLevelDependencyReferences\(levelId\)/);
  assert.match(app, /function collectPopupDependencyReferences\(popupId\)/);
  assert.match(app, /action\?\.type === '进入关卡' && action\.levelId === levelId/);
  assert.match(app, /removeButtonActionsMatching\(\(action\) => action\?\.type === '进入关卡' && action\.levelId === levelId\)/);
  assert.match(app, /removePopupActionDependencies/);
  assert.match(app, /action\?\.type === '弹出弹窗' && action\.popupId === popupId/);
  assert.match(app, /node\.visibleCondition = 'true'/);
  assert.match(app, /node\.disabledCondition = 'false'/);
  assert.match(app, /levelPanelController\.removeVictoryVariableReferences\(scope, entry\.id\)/);
  assert.match(app, /prepareDependencyDeletion\(/);
  assert.match(app, /beginDependencyCleanup/);
  assert.match(app, /dependencyDeleteReferences\.replaceChildren\(\.\.\.references\.map/);
  assert.match(html, /id="dependencyDeleteDialog"/);
  assert.match(html, /id="dependencyCleanupDialog"/);
  assert.match(css, /\.dependency-cleanup-dialog/);
  assert.match(css, /\.dependency-delete-dialog \{ width: min\(460px/);
  assert.match(css, /\.dependency-delete-body \{ flex: 0 1 278px/);
  assert.match(css, /project-file-shell > footer \.danger/);
});

test('变量和关卡控制器将清理回调与实体删除合并到同一条历史', () => {
  assert.match(variables, /beforeDeleteVariable/);
  assert.match(variables, /function deleteVariableEntry\(scope, variableId\)/);
  assert.match(levels, /beforeDeleteLevel/);
  assert.match(levels, /function deleteLevel\(levelId\)/);
  assert.match(levels, /function removeVictoryVariableReferences\(scope, variableId\)/);
});

test('关闭动作编辑器时会确认并丢弃未选择目标的关卡或弹窗动作', () => {
  assert.match(app, /function discardIncompleteButtonActionsBeforeClose\(\)/);
  assert.match(app, /buttonActionIncompleteDialog\.showModal\(\)/);
  assert.match(app, /function confirmDiscardIncompleteButtonActions\(\)/);
  assert.doesNotMatch(app, /window\.confirm\(/);
  assert.match(app, /action\.type === '弹出弹窗' && !getButtonActionPopup\(action\)/);
  assert.match(app, /discardIncompleteButtonActionsBeforeClose\(\)/);
});

test('动作编辑器新增变量会先回填草稿，再写入独立的变量历史', () => {
  const start = app.indexOf('function createButtonActionVariable(scope)');
  const block = app.slice(start, app.indexOf('\nfunction dependencyReferenceKey', start));
  assert.match(block, /selectButtonActionVariable\(scope, entry\.id\)/);
  assert.match(block, /queueMicrotask\(\(\) => commitActionSessionVariableHistory\(buttonActionSession\)\)/);
  assert.ok(block.indexOf('selectButtonActionVariable(scope, entry.id)') < block.indexOf('queueMicrotask(() => commitActionSessionVariableHistory(buttonActionSession))'));
  assert.match(app, /variableOnlySnapshot\.scenes = structuredClone\(historyBefore\.scenes\)/);
  assert.doesNotMatch(app, /variableOnlySnapshot\.scenes = cloneButtonActionValue/);
});
