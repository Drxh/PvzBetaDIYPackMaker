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

test('切换关卡页时隐藏资源搜索、资源列表与资源绑定，不创建关卡数据', () => {
  assert.match(controller, /function showLevelsPanel\(\)/);
  assert.match(controller, /elements\.assetSearchBox\.hidden = isLevelsPanel/);
  assert.match(controller, /elements\.assetList\.hidden = isLevelsPanel/);
  assert.match(controller, /elements\.levelPanel\.hidden = !isLevelsPanel/);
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
  assert.match(levelController, /victoryActions: cloneVictoryActions\(pendingVictoryActions\)/);
  assert.match(levelController, /victoryActions: normalizeVictoryActions\(entry\.victoryActions\)/);
  assert.match(css, /\.level-victory-action-row/);
});

test('关卡编辑窗口支持替换 βdiy 文件，并在关闭时写入胜利变量设置', () => {
  const app = read('app.js');
  assert.match(html, /id="levelEditDialog"/);
  assert.match(html, /id="chooseLevelReplacement"[^>]*>替换βdiy文件/);
  assert.match(html, /id="addLevelVictoryAction"[^>]*>＋ 新增设置变量/);
  assert.match(html, /id="levelReplacementFileInput" type="file" accept="\.βdiy,\.diy" hidden/);
  assert.match(levelController, /function openEditDialog\(levelId\)/);
  assert.match(levelController, /function replaceEditingLevelFile\(\)/);
  assert.match(levelController, /historyLabel: `修改关卡 \$\{level\.name\}`/);
  assert.match(levelController, /edit\.dataset\.editLevel = level\.id/);
  assert.match(levelController, /elements\.levelReplacementFileInput\.click\(\)/);
  assert.match(levelController, /function commitEditingVictoryActions\(\)/);
  assert.match(app, /levelEditDialog: document\.querySelector\('#levelEditDialog'\)/);
  assert.match(css, /\.level-edit-dialog/);
});
