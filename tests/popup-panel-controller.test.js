// [DIY新增-弹窗页签测试] 不启动浏览器：验证会话模型、单/双按钮数据保留、回调独立性与页面接线边界。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const popupLibrarySource = read('src/editor/popup-library.js');
const popupController = read('src/editor/popup-panel-controller.js');
const actionUtils = read('src/editor/action-draft-utils.js');
const app = read('app.js');
const html = read('index.html');
const css = read('styles.css');
const variablePanel = read('src/editor/variable-panel-controller.js');

function loadPopupLibrary() {
  const context = { window: {}, structuredClone, Object, Array, String, Number, Set };
  context.window.PvzBetaDIYMaker = {};
  vm.runInNewContext(popupLibrarySource, context, { filename: 'popup-library.js' });
  return context.window.PvzBetaDIYMaker.popupLibrary;
}

test('弹窗会话可新增、编辑、删除，并拒绝空名与重名', () => {
  const library = loadPopupLibrary();
  const store = library.createPopupStore();
  assert.equal(store.save({ name: '', mode: 0 }).valid, false);
  const first = store.save({ name: '奖励提示', mode: 0, title: '奖励', text: '获得奖励' });
  assert.equal(first.valid, true);
  assert.equal(first.value.id, 'popup-1');
  assert.equal(store.save({ name: '奖励提示', mode: 1 }).valid, false);
  const edited = store.save({ ...first.value, name: '奖励确认', title: '确认' }, first.value.id);
  assert.equal(edited.valid, true);
  assert.equal(store.getSnapshot().popups[0].name, '奖励确认');
  assert.equal(store.remove(first.value.id).name, '奖励确认');
  assert.equal(store.getSnapshot().popups.length, 0);
});

test('编辑时可切换单/双按钮，完整保存只保留当前模式且左右回调互不共享', () => {
  const library = loadPopupLibrary();
  const leftActions = [{ id: 'left-action', type: '设置变量', variable: { scope: 'Save', id: 'a' }, value: '1' }];
  const rightActions = [{ id: 'right-action', type: '设置场景', sceneId: 'scene-1' }];
  const store = library.createPopupStore();
  const result = store.save({
    name: '确认弹窗', mode: 1, title: '确认', text: '继续吗？',
    single: { label: '确定', actions: [{ id: 'single-action', type: '进入关卡', levelId: null }] },
    left: { label: '取消', actions: leftActions },
    right: { label: '继续', actions: rightActions },
  });
  assert.equal(result.valid, true);
  const snapshot = store.getSnapshot();
  const restored = library.createPopupStore(snapshot);
  const popup = restored.getSnapshot().popups[0];
  assert.equal(popup.mode, 1);
  assert.deepEqual(popup.single, { label: '', actions: [] });
  assert.deepEqual(popup.left.actions, leftActions);
  assert.deepEqual(popup.right.actions, rightActions);
  assert.notEqual(popup.left.actions, popup.right.actions);
  popup.left.actions[0].value = '99';
  assert.equal(popup.right.actions[0].sceneId, 'scene-1');
  const savedSingle = restored.save({
    ...popup,
    mode: 0,
    single: { label: '确定', actions: [{ id: 'single-action', type: '进入关卡', levelId: null }] },
  }, popup.id);
  assert.equal(savedSingle.valid, true);
  assert.deepEqual(savedSingle.value.left, { label: '', actions: [] });
  assert.deepEqual(savedSingle.value.right, { label: '', actions: [] });
});

test('标题和按钮文字按六个中文字符等效长度校验', () => {
  const library = loadPopupLibrary();
  assert.equal(library.measureCjkEquivalentLength('abcdef'), 6);
  assert.equal(library.measureCjkEquivalentLength('中文六字符啊'), 12);
  assert.equal(library.validatePopupDraft({ name: '过长标题', mode: 0, title: '七个中文字符标题呀' }).valid, false);
  assert.equal(library.validatePopupDraft({ name: '过长按钮', mode: 1, left: { label: '七个中文字符按钮呀' } }).valid, false);
});

test('弹窗页签与编辑器只使用会话控制器，不接入工程文件或 MessageBox 生成', () => {
  assert.match(html, /data-left-panel-tab="popups">弹窗/);
  assert.match(html, /id="createPopupEntry"/);
  assert.match(html, /id="popupEditorDialog"/);
  assert.match(html, /id="popupModeSelect"/);
  assert.doesNotMatch(html, /0 单按钮|1 双按钮/);
  assert.match(html, /data-edit-popup-actions="single"/);
  assert.match(html, /data-edit-popup-actions="left"/);
  assert.match(html, /data-edit-popup-actions="right"/);
  assert.match(html, /class="popup-action-preview"/);
  assert.match(variablePanel, /showPopupsPanel/);
  assert.match(popupController, /onMutation\?\.\(before, \{ historyLabel: label \}\)/);
  assert.match(app, /popups: popupPanelController\.getSnapshot\(\)/);
  assert.match(app, /popupPanelController\.restoreSnapshot/);
  assert.doesNotMatch(read('src/editor/project-file-controller.js'), /popupPanelController|MessageBox/);
  assert.doesNotMatch(popupLibrarySource, /MessageBox\(/);
  assert.match(css, /\.popup-editor-dialog/);
  assert.match(css, /\.popup-mode-switch/);
  assert.match(css, /\.popup-double-config\[hidden\]/);
  assert.match(css, /text-overflow: ellipsis/);
  assert.match(css, /body\.light \.popup-editor-dialog/);
});

test('弹窗回调复用动作草稿工具；真实新变量先写外部历史，动作仍随弹窗完整保存', () => {
  assert.match(actionUtils, /createAction/);
  assert.match(actionUtils, /isActionTypeAvailable/);
  assert.match(app, /function openPopupCallbackActionEditor/);
  assert.match(app, /createPopupPanelController,\s*\} = window\.PvzBetaDIYMaker/);
  assert.match(app, /kind: 'popup'/);
  assert.match(app, /historyBefore: captureProjectHistorySnapshot\(\)/);
  assert.match(app, /allowVariableCreation: true/);
  assert.match(app, /function commitActionSessionVariableHistory\(session\)/);
  assert.match(app, /queueMicrotask\(\(\) => commitActionSessionVariableHistory\(buttonActionSession\)\)/);
  assert.match(app, /session\.onCommit\?\.\(cloneButtonActionValue\(session\.draft\)\)/);
  assert.doesNotMatch(app, /data-move-button-action/);
  assert.match(app, /buttonActionSession\) return false/);
  assert.match(popupController, /target\.actions = clone\(nextActions\)/);
  assert.match(popupLibrarySource, /function keepCurrentModeOnly/);
  assert.match(popupController, /onMutation\?\.\(before, \{ historyLabel: label \}\)/);
});

test('动作选择器不允许嵌套新建弹窗，只能引用左侧页已保存的弹窗', () => {
  assert.match(popupController, /function openEditor\(popupId = null\)/);
  assert.match(popupController, /getPopups: \(\) => clone\(popups\)/);
  assert.doesNotMatch(popupController, /editorOnSaved/);
  assert.doesNotMatch(app, /createButtonActionPopup/);
});

test('打开新增弹窗编辑器不写历史，只有完整保存才提交与回填', () => {
  const openStart = popupController.indexOf('function openEditor(');
  const saveStart = popupController.indexOf('function saveEditor(');
  const deleteStart = popupController.indexOf('function deletePopup(');
  const openBody = popupController.slice(openStart, saveStart);
  const saveBody = popupController.slice(saveStart, deleteStart);
  assert.ok(openStart >= 0 && saveStart > openStart, '编辑器入口必须存在');
  assert.doesNotMatch(openBody, /onMutation\?\./);
  assert.match(saveBody, /const result = library\.validatePopupDraft/);
  assert.match(saveBody, /onMutation\?\.\(before, \{ historyLabel: label \}\)/);
  assert.doesNotMatch(saveBody, /editorOnSaved/);
});

test('删除弹窗会通过统一依赖窗口清理画布按钮和其他弹窗回调中的引用', () => {
  assert.match(popupController, /beforeDeletePopup\?\.\(popup\) === false/);
  assert.match(popupController, /function removePopupActionDependencies\(predicate/);
  assert.match(app, /beforeDeletePopup: \(popup\) => preparePopupDependencyDeletion\(popup\)/);
  assert.match(app, /function preparePopupDependencyDeletion\(popup\)/);
  assert.match(app, /popupPanelController\.deletePopup\(popup\.id\)/);
});

// [DIY回归测试-弹窗长度提示] 覆盖整数、半字符、满额和超限后的剩余量。
test('弹窗标题与按钮文字只显示剩余中文字符等效长度', () => {
  const library = loadPopupLibrary();
  assert.equal(library.formatRemainingLengthHint(''), '还可输入 6 个中文字符等效长度');
  assert.equal(library.formatRemainingLengthHint('abc'), '还可输入 4.5 个中文字符等效长度');
  assert.equal(library.formatRemainingLengthHint('中文'), '还可输入 4 个中文字符等效长度');
  assert.equal(library.formatRemainingLengthHint('中文中文中文'), '还可输入 0 个中文字符等效长度');
  assert.equal(library.formatRemainingLengthHint('中文中文中文超出'), '还可输入 0 个中文字符等效长度');
  assert.match(popupController, /element\.textContent = library\.formatRemainingLengthHint\(value\)/);
});

test('弹窗编辑器初始提示只显示剩余量，输入占位文案保持简短', () => {
  assert.equal((html.match(/还可输入 6 个中文字符等效长度/g) ?? []).length, 4);
  assert.doesNotMatch(html, /0 \/ 6 个中文字符/);
  assert.doesNotMatch(html, /最多 6 个中文字符等效长度/);
  assert.match(html, /id="popupTitle"[^>]*placeholder="请输入标题"/);
  assert.equal((html.match(/placeholder="请输入按钮文字"/g) ?? []).length, 3);
});
