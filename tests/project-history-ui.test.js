// [DIY新增-工程历史 UI 静态测试] 验证属性/历史页签结构、图层面板独立性与恢复刷新接线。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const app = read('app.js');
const css = read('styles.css');
const historyModule = read('src/editor/project-history-state.js');
const variablePanel = read('src/editor/variable-panel-controller.js');

test('右侧属性与历史记录为页签，下方图层区域保持独立', () => {
  assert.match(html, /data-inspector-tab="properties">属性/);
  assert.match(html, /data-inspector-tab="history">历史记录/);
  assert.match(html, /id="propertyEditorContent"[\s\S]*?id="projectHistoryContent"/);
  assert.ok(html.indexOf('id="projectHistoryContent"') < html.indexOf('class="right-layer-stack"'));
  assert.match(html, /id="projectHistoryList"[\s\S]*?暂无工程记录/);
  assert.match(css, /\.project-history-entry\.is-current/);
  assert.match(css, /\.project-history-content\[hidden\]/);
});

test('历史状态模块在 app.js 前加载且不使用持久化存储', () => {
  const historyScriptIndex = html.indexOf('<script src="src/editor/project-history-state.js');
  const activeAppScriptIndex = html.lastIndexOf('<script src="app.js');
  assert.ok(historyScriptIndex >= 0 && historyScriptIndex < activeAppScriptIndex);
  assert.match(historyModule, /maxEntries = 100/);
  assert.match(historyModule, /history:initial/);
  assert.doesNotMatch(historyModule, /localStorage|sessionStorage|indexedDB/);
  assert.match(app, /maxEntries: 100/);
});

test('条件校验器必须早于条件编辑器加载，历史恢复刷新条件引用不会中断游标提交', () => {
  const validatorIndex = html.indexOf('<script src="src/editor/condition-validator.js');
  const editorIndex = html.indexOf('<script src="src/editor/condition-editor.js');
  assert.ok(validatorIndex >= 0 && validatorIndex < editorIndex);
  assert.match(read('src/editor/condition-validator.js'), /validateConditionExpression/);
  assert.match(html, /id="conditionExpressionStatus"/);
  assert.match(app, /conditionExpressionStatus: document\.querySelector\('#conditionExpressionStatus'\)/);
  assert.match(read('src/editor/condition-editor.js'), /if \(!status\) return result/);
});

test('工程快照覆盖工程信息、场景、变量、按钮、文字、形状贴图与会话关卡状态', () => {
  assert.match(app, /projectMeta: \{ name: currentProjectName, info: currentProjectInfo \}/);
  assert.match(app, /scenes: sceneManager\.getSnapshot\(\)/);
  assert.match(app, /variables: variableLibrary\.getSnapshot\(\)/);
  assert.match(app, /buttonComponents: buttonComponentLibrary\.getSnapshot\(\)/);
  assert.match(app, /fontComponents: fontComponentLibrary\.getSnapshot\(\)/);
  assert.match(app, /shapeAssets: shapeAssetLibrary\.getSnapshot\(\)/);
  assert.match(app, /levels: levelPanelController\.getSnapshot\(\)/);
  const restoreModule = read('src/editor/project-history-restore.js');
  assert.match(restoreModule, /sceneManager\.restoreSnapshot\(snapshot\.scenes\)/);
  assert.match(restoreModule, /variableLibrary\?\.restoreSnapshot\(snapshot\.variables\)/);
});

test('恢复快照后重新获取 Scene 引用并刷新画布、图层、属性、变量和条件引用', () => {
  assert.match(app, /restoreProjectHistoryState\(snapshot, previousSnapshot/);
  assert.match(app, /sceneState = restored\.sceneState/);
  assert.match(app, /layerTreeState = restored\.layerTreeState/);
  assert.match(app, /activeNodeId = restored\.activeNodeId/);
  assert.match(app, /renderSceneSelector\(\)[\s\S]*?renderSceneNodes\(\)[\s\S]*?selectNode\(activeNodeId\)/);
  assert.match(app, /projectHistoryResourceRefresh\.refresh\(/);
  assert.match(app, /conditionEditorController\.renderVariableReferences\(\)/);
  assert.match(app, /conditionEditorController\.renderAutocomplete\(\)/);
});

test('历史恢复必须保留用户当前左侧页签，不能从变量、关卡或弹窗跳回控件', () => {
  assert.match(app, /const leftPanelViewState = variablePanelController\.getViewState\?\.\(\)/);
  assert.match(app, /variablePanelController\.restoreViewState\?\.\(leftPanelViewState\)/);
  assert.match(variablePanel, /function getViewState\(\)/);
  assert.match(variablePanel, /function restoreViewState\(state\)/);
  assert.match(variablePanel, /\['controls', 'variables', 'levels', 'popups'\]\.includes\(panel\)/);
});

test('历史恢复不会无条件调用原生贴图目录渲染', () => {
  const restoreStart = app.indexOf('function restoreProjectHistorySnapshot(snapshot)');
  const restoreEnd = app.indexOf('// [DIY新增-工程历史状态实例]', restoreStart);
  const restoreBody = app.slice(restoreStart, restoreEnd);
  assert.doesNotMatch(restoreBody, /renderNativeImageFolder\(/);
  assert.match(restoreBody, /projectHistoryResourceRefresh\.refresh\(/);
  assert.match(historyModule, /isHistoryNavigationTarget/);
});

test('恢复协调与资源刷新模块在 app.js 前加载', () => {
  const restoreIndex = html.indexOf('src="src/editor/project-history-restore.js');
  const resourceIndex = html.indexOf('src="src/editor/project-history-resource-refresh.js');
  const historyIndex = html.indexOf('src="src/editor/project-history-state.js');
  const appIndex = html.lastIndexOf('<script src="app.js');
  assert.ok(restoreIndex >= 0 && resourceIndex > restoreIndex && historyIndex > resourceIndex && appIndex > historyIndex);
});

test('搜索结果局部刷新保留原生/自定义贴图节点，不使用 replaceChildren 或 innerHTML 重建列表', () => {
  const start = app.indexOf('function renderProjectHistoryAssetSearchResults()');
  const end = app.indexOf('// [DIY新增-历史恢复资源刷新路由]', start);
  const renderer = app.slice(start, end);
  assert.match(renderer, /nativeResource/);
  assert.match(renderer, /customAsset/);
  assert.match(renderer, /item\.remove\(\)/);
  assert.doesNotMatch(renderer, /replaceChildren|assetList\.innerHTML/);
  assert.match(renderer, /appendShapeResourceItem/);
  assert.match(renderer, /createButtonResourceItem/);
});

test('选择、切换场景与文件夹展开等 UI 状态不会单独写入历史', () => {
  assert.match(app, /delete normalized\.scenes\.activeSceneId/);
  assert.match(app, /scene\.activeNodeId = null/);
  assert.match(app, /delete entry\.expanded/);
  // 关卡/自定义贴图的自增 ID 只是临时分配器；草稿里新增再撤销动作时不能生成“修改工程”。
  assert.match(app, /delete normalized\.levels\.nextId/);
  assert.match(app, /delete normalized\.levels\.nextVictoryActionId/);
  assert.match(app, /delete normalized\.customAssets\.nextId/);
  assert.match(historyModule, /\[data-history-entry\], \[data-inspector-tab\]/);
});

test('真实的关卡与自定义贴图快照变化拥有明确历史名称，不回退为修改工程', () => {
  assert.match(app, /if \(JSON\.stringify\(before\.customAssets\?\.assetIds\) !== JSON\.stringify\(after\.customAssets\?\.assetIds\)\)/);
  assert.match(app, /return `新增贴图 \$\{getCustomAssetName\(addedId\)\}`/);
  assert.match(app, /return `删除贴图 \$\{getCustomAssetName\(removedId\)\}`/);
  assert.match(app, /if \(JSON\.stringify\(before\.levels\?\.levels\) !== JSON\.stringify\(after\.levels\?\.levels\)\)/);
  assert.match(app, /return `修改关卡胜利变量 \$\{changed\.name\}`/);
});

test('工程名称与工程信息作为可撤回会话数据保存，工程文件仍只以 meta 保存元数据', () => {
  const projectFile = read('src/editor/project-file-controller.js');
  assert.match(app, /function normalizeProjectName\(value\)[\s\S]*?\.trim\(\)/);
  assert.match(app, /function openProjectNameDialog\(\)/);
  assert.match(app, /function saveProjectName\(\)/);
  assert.match(app, /if \(!value\) return '工程名称不能为空/);
  assert.match(app, /getProjectNameLength\(value\) > 20/);
  assert.match(app, /historyLabel: `修改工程名称 \$\{nextName\}`/);
  assert.match(app, /if \(nextName === currentProjectName\)/);
  assert.match(app, /elements\.cancelProjectName\.addEventListener\('click', closeProjectNameDialog\)/);
  assert.match(app, /ensureProjectFileName\(currentProjectName\)/);
  assert.match(app, /elements\.projectDisplayName\.textContent = currentProjectName/);
  assert.match(html, /id="editProjectInfo" type="button">修改主要信息/);
  assert.match(app, /elements\.editProjectInfo\.addEventListener\('click', \(\) => openProjectSettings\('edit'\)\)/);
  assert.match(projectFile, /'projectMeta'/);
  assert.doesNotMatch(projectFile, /JSON\.stringify\(snapshot\.projectMeta/);
});

test('工程信息窗口的保存只提交信息历史，不能触发工程文件保存或系统文件选择', () => {
  const start = app.indexOf('async function saveProjectSettings()');
  const end = app.indexOf('\nasync function saveCurrentProject', start);
  const body = app.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(body, /recordProjectHistoryFromSnapshot\(before, \{ historyLabel: `修改工程信息 \$\{name\}` \}\)/);
  assert.match(body, /currentProjectName = name;[\s\S]*?currentProjectInfo = info;[\s\S]*?updateProjectFileUi\(\);/);
  assert.doesNotMatch(body, /saveCurrentProject\(/);
  assert.doesNotMatch(body, /chooseProjectSaveDestination\(/);
  assert.match(body, /closeProjectSettings\(\);/);
  assert.doesNotMatch(html, /id="projectSettingsIconHint"/);
  // 主要信息保存逻辑在 app.js：更新功能后必须刷新 file:// 页面的脚本缓存。
  assert.match(html, /app\.js\?v=20261203-recent-permission-2/);
});

test('另存为文件名不能覆盖工程 JSON 的 meta.name 或顶部工程名称', () => {
  const start = app.indexOf('async function saveCurrentProject');
  const end = app.indexOf('\nasync function chooseProjectSaveDestination', start);
  const body = app.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(body, /name: currentProjectName/);
  assert.doesNotMatch(body, /currentProjectName = projectDocument\.meta\.name/);
  assert.doesNotMatch(body, /selectedProjectName/);
});

test('工程保存与本地资源状态只显示在底部状态栏', () => {
  const topbar = html.slice(html.indexOf('<header class="topbar">'), html.indexOf('</header>'));
  const statusbar = html.slice(html.indexOf('<footer class="statusbar">'), html.indexOf('</footer>', html.indexOf('<footer class="statusbar">')));
  assert.doesNotMatch(topbar, /projectSaveStatus|resourceStatus/);
  assert.match(statusbar, /id="projectSaveStatus">未保存/);
  assert.match(statusbar, /id="resourceStatusDot"/);
  assert.match(statusbar, /id="resourceStatus">正在检查本地资源/);
  assert.doesNotMatch(html, /内存编辑/);
});

test('条件体只在确认写回后进入历史，历史恢复保持当前左侧页签', () => {
  assert.match(app, /function openSelectedNodeConditionEditor[\s\S]*?const historyBefore = captureProjectHistorySnapshot\(\)[\s\S]*?onApply:[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore/);
  assert.match(app, /visibleConditionMode\.addEventListener\('change',[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore/);
  assert.match(app, /disabledConditionMode\.addEventListener\('change',[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore/);
});

test('连续拖动、连续输入由独立事件控制器在结束时统一提交', () => {
  assert.match(historyModule, /pointerdown/);
  assert.match(historyModule, /pointerup/);
  assert.match(historyModule, /finishInput/);
  assert.match(historyModule, /focusout/);
  assert.match(app, /createProjectHistoryEventController/);
});

test('历史恢复后由游标移动完成再重绘时间线，并冻结恢复过程中的自动记录', () => {
  const restoreStart = app.indexOf('function restoreProjectHistorySnapshot(snapshot)');
  const restoreEnd = app.indexOf('// [DIY新增-工程历史状态实例]', restoreStart);
  const restoreBody = app.slice(restoreStart, restoreEnd);
  assert.doesNotMatch(restoreBody, /renderProjectHistoryList\(\)/);
  assert.match(app, /isSuspended: \(\) => historyRestoreInProgress/);
  assert.match(app, /historyEventController\?\.discardPending\(\)/);
  assert.match(historyModule, /function isRecordingSuspended\(\)/);
});

test('删除与变量修改通过各自操作入口显式提交历史，当前项有清晰视觉高亮', () => {
  const variables = read('src/editor/variable-panel-controller.js');
  assert.match(app, /function deleteCanvasNode\(nodeId\) \{[\s\S]*?captureProjectHistorySnapshot\(\)[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore\)/);
  assert.match(app, /function deleteSceneFromManager\(sceneId\) \{[\s\S]*?captureProjectHistorySnapshot\(\)[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore\)/);
  assert.match(app, /function confirmDeleteButtonComponent\(\) \{[\s\S]*?captureProjectHistorySnapshot\(\)[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore\)/);
  assert.match(variables, /captureHistory[\s\S]*?onMutation/);
  assert.match(variables, /const historyBefore = captureHistory\?\.\(\)/);
  assert.match(variables, /onMutation\?\.\(historyBefore/);
  assert.match(css, /\.project-history-entry\.is-current::before/);
  assert.match(css, /linear-gradient\(90deg/);
  assert.match(css, /\.project-history-entry\.is-undone.*background: rgba\(0, 0, 0, \.46\)/);
});

test('场景、图层、形状、文字与节点名称的确定性修改均有显式历史提交', () => {
  for (const functionName of [
    'createShapeAssetFromEditor',
    'createFontComponentFromEditor',
    'submitSceneRename',
    'submitSceneCreate',
    'commitLayerFolderRename',
    'changeSelectedLayerOrder',
    'updateSelectedNodeName',
  ]) {
    const start = app.indexOf(`function ${functionName}`);
    assert.ok(start >= 0, `missing ${functionName}`);
    const body = app.slice(start, app.indexOf('\nfunction ', start + 1));
    assert.match(body, /captureProjectHistorySnapshot\(\)/, `${functionName} must capture before mutation`);
    assert.match(body, /recordProjectHistoryFromSnapshot\(historyBefore/, `${functionName} must record after mutation`);
  }
  assert.match(app, /setDefaultScene: \(sceneId\) => \{[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore\)/);
  assert.match(app, /addLayerFolder\?\.addEventListener\('click',[\s\S]*?recordProjectHistoryFromSnapshot\(historyBefore\)/);
});

test('历史导航进入短暂隔离期，画布拖拽以明确的移动节点事务提交', () => {
  assert.match(app, /let historyNavigationInProgress = false/);
  assert.match(app, /historyNavigationInProgress = true[\s\S]*?queueMicrotask\(\(\) => \{ historyNavigationInProgress = false; \}\)/);
  assert.match(app, /isSuspended: \(\) => historyRestoreInProgress \|\| historyNavigationInProgress/);
  assert.match(app, /historyLabel: `移动\$\{getProjectHistoryNodeSubject\(getNode\(completedMove\.nodeId\)\)\}/);
  assert.match(historyModule, /click 不作为通用历史入口/);
  assert.doesNotMatch(historyModule, /addEventListener\('click', handleClickCapture/);
});

test('回退分支只保留深色视觉，当前状态保持独立高亮', () => {
  assert.match(app, /const isUndone = !entry\.initial && entry\.index >= historyState\.cursor/);
  assert.doesNotMatch(app, /后续状态/);
  assert.match(css, /\.project-history-entry\.is-undone \{[^}]*background: rgba\(0, 0, 0, \.46\)/);
  assert.doesNotMatch(css, /\.project-history-entry-undone/);
  assert.match(css, /\.project-history-entry\.is-current::before/);
});

test('历史记录按动作与对象短语着色，批量与删除文案保持规范', () => {
  assert.match(app, /function getProjectHistoryActionKind\(label, initial = false\)/);
  assert.match(app, /function getProjectHistoryActionPrefix\(label, initial = false\)/);
  assert.match(app, /function getProjectHistoryLabelParts\(label, initial = false\)/);
  assert.match(app, /button\.dataset\.historyAction = labelParts\.operationKind/);
  assert.match(app, /operation\.className = 'project-history-entry-operation'/);
  assert.match(app, /operation\.textContent = `\$\{labelParts\.operation\}\$\{labelParts\.subject\}`/);
  assert.match(app, /detail\.className = 'project-history-entry-detail'/);
  assert.match(app, /detail\.textContent = labelParts\.detail/);
  for (const action of ['add', 'delete', 'adjust', 'move', 'rename', 'default', 'lock', 'edit']) {
    assert.match(css, new RegExp(`data-history-operation=\\"${action}\\"`));
  }
  assert.doesNotMatch(app, /project-history-entry-subject/);
  assert.doesNotMatch(css, /project-history-entry-subject/);
  assert.match(css, /body\.light \.project-history-entry-operation\[data-history-operation="delete"\]/);
  assert.match(app, /批量新增场景 \$\{createdCount\} 个/);
  assert.match(variablePanel, /批量新增变量 \$\{activeVariableScope\} \$\{savedEntries\.length\} 个/);
  assert.match(app, /重命名文件夹 \$\{previousName/);
  assert.match(app, /删除文件夹 \$\{deletedFolderName/);
  assert.match(app, /\['关卡', 'level'\]/);
  assert.match(css, /\.project-history-entry-detail \{ color: inherit/);
});

test('浅色主题为历史状态与语义文字提供高对比覆盖', () => {
  assert.match(css, /body\.light \.project-history-entry\.is-current \{[^}]*color: #183b68/);
  assert.match(css, /body\.light \.project-history-entry-current \{[^}]*color: #173f72/);
  assert.match(css, /body\.light \.project-history-entry\.is-undone \{[^}]*color: #526278/);
  assert.match(css, /body\.light \.condition-tree-node\.is-reference/);
  assert.match(css, /body\.light \.condition-tree-node\.is-unknown/);
  assert.match(css, /body\.light \.selection-lock\.is-locked/);
  assert.match(css, /\.selection-node-edit\[hidden\], \.selection-lock\[hidden\] \{ display: none/);
  assert.match(css, /\.selection-lock \{ margin-left: auto; \}/);
  assert.match(css, /\.selection-node-edit:not\(\[hidden\]\) \+ \.selection-lock \{ margin-left: 8px; \}/);
  assert.match(css, /body\.light \.scene-management-limit/);
  assert.match(css, /body\.light \.variable-tree-action\.is-delete/);
  assert.match(css, /body\.light \.button-child-layer-actions \.is-delete/);
});

test('历史游标仅由撤回、重做、点击历史项和新分支推进，列表渲染不反推游标', () => {
  assert.match(historyModule, /function restoreAt\(nextCursor\)/);
  assert.match(historyModule, /cursor = safeCursor/);
  assert.match(historyModule, /if \(cursor < entries\.length\) entries = entries\.slice\(0, cursor\)/);
  assert.doesNotMatch(historyModule, /alignToSnapshot/);
  assert.doesNotMatch(app, /projectHistory\.alignToSnapshot/);
});

// [DIY回归测试-画布工具栏] 确保自动缩放保留且用户缩放入口不重新出现。
test('画布顶部工具不再提供用户缩放百分比或缩放调节入口', () => {
  const start = html.indexOf('<div class="canvas-toolbar">');
  const end = html.indexOf('<div class="canvas-stage">', start);
  const toolbar = html.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.doesNotMatch(toolbar, /100%|缩放|zoom|放大|缩小/i);
  assert.match(app, /getBoundingClientRect\(\)/);
});
