// [DIY预留-关卡入口静态测试] 当前关卡页只应提供独立页签与新增入口，不应提前接入关卡数据模型。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const controller = read('src/editor/variable-panel-controller.js');
const css = read('styles.css');
const levelController = read('src/editor/level-panel-controller.js');

test('关卡作为左侧第三页签，提供独立新增入口与空态', () => {
  assert.match(html, /data-left-panel-tab="levels">关卡/);
  assert.match(html, /id="levelPanel" hidden/);
  assert.match(html, /id="createLevelEntry"[^>]*>＋ 新增关卡/);
  assert.match(html, /id="levelList"/);
  assert.match(html, /id="levelPanelEmpty"[^>]*>创建的关卡会显示在这里/);
  assert.match(css, /\.level-create-entry/);
});

test('新增关卡弹窗选择或拖入关卡文件，新增分页保持禁用', () => {
  assert.match(html, /id="levelCreateDialog"/);
  assert.match(html, /data-level-create-page="file">从文件读取/);
  assert.match(html, /data-level-create-page="new" disabled[^>]*>新增（待开发）/);
  assert.match(html, /id="levelFileDrop"/);
  assert.match(html, /id="levelFileInput" type="file" accept="\.βdiy,\.diy" hidden/);
  assert.match(html, /id="confirmLevelFile" type="button" disabled>添加/);
  assert.match(levelController, /elements\.levelFileInput\.click\(\)/);
  assert.match(levelController, /elements\.levelFileDrop\.addEventListener\('drop'/);
  assert.match(levelController, /function validateLevelFile\(files, validateBetaDiyFile\)/);
  assert.match(levelController, /仅支持βdiy文件/);
  assert.match(levelController, /await validateBetaDiyFile\(file\)/);
  assert.match(levelController, /正在校验关卡文件/);
  assert.match(levelController, /summarizeLevelFile/);
  assert.match(css, /\.level-create-page\[hidden\] \{ display: none; \}/);
  assert.match(levelController, /edit\.dataset\.editLevel = level\.id/);
  assert.match(levelController, /remove\.dataset\.deleteLevel/);
  assert.doesNotMatch(levelController, /localStorage|sessionStorage|indexedDB/);
});

test('新增和编辑关卡都显示默认锁定的稳定运行时编号，解除锁后才允许修改', () => {
  const app = read('app.js');
  assert.match(html, /id="levelCreateRegistrationId"[^>]*disabled/);
  assert.match(html, /id="levelEditRegistrationId"[^>]*disabled/);
  assert.match(html, /id="toggleLevelCreateRegistrationLock"/);
  assert.match(html, /id="toggleLevelEditRegistrationLock"/);
  assert.match(html, /此处是关卡唯一标识ID，请确认后再修改/);
  assert.match(levelController, /const REGISTRATION_ID_PATTERN = \/\^LeveL_/);
  assert.match(levelController, /nextRegistrationNumber/);
  assert.match(levelController, /function validateRegistrationId/);
  assert.match(levelController, /updateRegistrationIdControl\('create', !elements\.levelCreateRegistrationId\.disabled\)/);
  assert.match(levelController, /updateRegistrationIdControl\('edit', !elements\.levelEditRegistrationId\.disabled\)/);
  assert.match(app, /levelCreateRegistrationId: document\.querySelector\('#levelCreateRegistrationId'\)/);
  assert.match(app, /levelEditRegistrationId: document\.querySelector\('#levelEditRegistrationId'\)/);
  assert.match(css, /\.level-registration-field/);
});

test('Config 新增变量可选字体与背景 RGB，并支持拖放、置顶和置底排序', () => {
  const app = read('app.js');
  const variableLibrary = read('src/editor/variable-library.js');
  assert.match(html, /id="variableEditorConfigColors" hidden/);
  assert.match(html, /id="variableEditorUseTextColor"/);
  assert.match(html, /id="variableEditorUseButtonColor"/);
  assert.match(controller, /function syncConfigColorControls\(\)/);
  assert.match(controller, /function readEditorConfigColors\(\)/);
  assert.match(controller, /function handleConfigDrop\(event\)/);
  assert.match(controller, /data-pin-config-variable/);
  assert.match(controller, /moveConfigVariableTo/);
  assert.match(variableLibrary, /function moveTo\(scope, id, targetIndex\)/);
  assert.match(app, /variableEditorConfigColors: document\.querySelector\('#variableEditorConfigColors'\)/);
  assert.match(css, /\.variable-editor-config-colors/);
  assert.match(css, /\.variable-tree-entry\.is-config-dragging/);
});

test('切换关卡或弹窗页时隐藏资源搜索、资源列表与资源绑定，不创建关卡数据', () => {
  assert.match(controller, /function showLevelsPanel\(\)/);
  assert.match(controller, /function showPopupsPanel\(\)/);
  assert.match(controller, /const isDedicatedPanel = isLevelsPanel \|\| isPopupsPanel/);
  assert.match(controller, /elements\.assetSearchBox\.hidden = isDedicatedPanel/);
  assert.match(controller, /elements\.assetList\.hidden = isDedicatedPanel/);
  assert.match(controller, /elements\.levelPanel\.hidden = !isLevelsPanel/);
  assert.match(controller, /elements\.popupPanel\.hidden = !isPopupsPanel/);
  assert.match(controller, /setResourceBindingVisibility\(false\)/);
  assert.doesNotMatch(controller, /createLevelEntry\.addEventListener/);
});

test('新增与删除关卡写入工程历史，并可由工程快照恢复会话关卡列表', () => {
  const app = read('app.js');
  assert.match(levelController, /const historyBefore = captureHistory\?\.\(\)/);
  assert.match(levelController, /historyLabel: `新增关卡 \$\{level\.name\}`/);
  assert.match(levelController, /historyLabel: `删除关卡 \$\{removed\.name\}`/);
  assert.match(levelController, /function getSnapshot\(\)/);
  assert.match(levelController, /function restoreSnapshot\(snapshot\)/);
  assert.match(app, /levels: levelPanelController\.getSnapshot\(\)/);
  assert.match(app, /levelPanelController\.restoreSnapshot\(snapshot\.levels\)/);
  assert.match(app, /\['关卡', 'level'\]/);
  assert.match(app, /validateBetaDiyFile: window\.PvzBetaDIYMaker\.validateBetaDiyFile/);
});

test('新增与编辑关卡均可设置胜利后变量，新增时直接生成设置变量行', () => {
  const app = read('app.js');
  assert.match(html, /id="levelCreateDialog"[\s\S]*?关卡胜利后设置的变量[\s\S]*?id="addNewLevelVictoryAction"[^>]*>＋ 新增设置变量/);
  assert.match(html, /id="levelEditDialog"[\s\S]*?关卡胜利后设置的变量[\s\S]*?id="addLevelVictoryAction"[^>]*>＋ 新增设置变量/);
  assert.match(levelController, /function createVictoryAction\(\)/);
  assert.match(levelController, /type: '设置变量'/);
  assert.match(levelController, /elements\.addNewLevelVictoryAction\.addEventListener/);
  assert.match(levelController, /elements\.addLevelVictoryAction\.addEventListener/);
  assert.match(app, /addNewLevelVictoryAction: document\.querySelector\('#addNewLevelVictoryAction'\)/);
  assert.match(app, /addLevelVictoryAction: document\.querySelector\('#addLevelVictoryAction'\)/);
  assert.match(levelController, /function cloneVictoryActionDrafts\(actions\)/);
  assert.match(levelController, /function createVictoryActionVariable\(context, actionId\)/);
  assert.match(levelController, /openVariableEditor\(scope, null/);
  assert.match(levelController, /current\.variable = \{ scope, id: entry\.id \}/);
  assert.match(levelController, /editHistoryBefore = captureHistory\?\.\(\) \?\? editHistoryBefore/);
  assert.match(levelController, /victoryActions: normalizeVictoryActions\(pendingVictoryActions\)/);
  assert.match(levelController, /victoryActions: normalizeVictoryActions\(entry\.victoryActions\)/);
  assert.match(css, /\.level-victory-action-row/);
});

test('关卡编辑只在保存时提交；取消会丢弃草稿与未选择变量的空设置', () => {
  const app = read('app.js');
  assert.match(html, /id="levelEditDialog"/);
  assert.match(html, /id="chooseLevelReplacement"[^>]*>替换βdiy文件/);
  assert.match(html, /id="addLevelVictoryAction"[^>]*>＋ 新增设置变量/);
  assert.match(html, /id="levelReplacementFileInput" type="file" accept="\.βdiy,\.diy" hidden/);
  assert.match(levelController, /function openEditDialog\(levelId\)/);
  assert.match(levelController, /function saveEditingLevel\(\)/);
  assert.match(levelController, /const nextActions = normalizeVictoryActions\(editingVictoryActions\)/);
  assert.match(levelController, /if \(JSON\.stringify\(level\) === JSON\.stringify\(updated\)\)/);
  assert.match(levelController, /const registrationChanged = level\.registrationId !== updated\.registrationId/);
  assert.match(levelController, /historyLabel: hasReplacement \|\| registrationChanged \? `修改关卡 \$\{updated\.name\}` : `修改关卡胜利变量 \$\{level\.name\}`/);
  assert.match(levelController, /edit\.dataset\.editLevel = level\.id/);
  assert.match(levelController, /elements\.levelReplacementFileInput\.click\(\)/);
  assert.match(levelController, /function closeEditDialog\(\) \{\s*dismissEditDialog\(\);\s*\}/);
  assert.match(levelController, /elements\.confirmLevelReplacement\.addEventListener\('click', saveEditingLevel\)/);
  assert.match(html, /id="confirmLevelReplacement" type="button">保存/);
  assert.match(app, /levelEditDialog: document\.querySelector\('#levelEditDialog'\)/);
  assert.match(css, /\.level-edit-dialog/);
});

// [DIY回归测试-关卡胜利变量 UI] 验证下拉框将完整变量 ID 写回动作草稿。
test('胜利变量下拉框按首个分隔符解析 scope 与完整变量 ID', () => {
  assert.match(levelController, /function parseVictoryVariableReference\(value\)/);
  assert.match(levelController, /const separatorIndex = text\.indexOf\(':'\)/);
  assert.match(levelController, /const reference = parseVictoryVariableReference\(value\)/);
  assert.match(levelController, /variableLibrary\?\.get\(reference\.scope, reference\.id\)/);
});

test('关卡替换文件说明最终由保存按钮提交，取消仍独立存在', () => {
  assert.match(html, /选择新文件后，点击“保存”才会替换当前关卡来源。/);
  assert.match(html, /id="cancelLevelEdit"[^>]*>取消/);
  assert.match(html, /id="confirmLevelReplacement"[^>]*>保存/);
});

test('左侧各页签搜索框只显示对应的简短提示', () => {
  assert.match(html, /id="assetSearch"[^>]*placeholder="筛选控件"/);
  assert.match(controller, /controls: '筛选控件'/);
  assert.match(controller, /variables: '筛选变量'/);
  assert.match(controller, /levels: '筛选关卡'/);
  assert.match(controller, /popups: '筛选弹窗'/);
  assert.doesNotMatch(controller, /支持拼音|精确匹配|拼音首字母/);
});
