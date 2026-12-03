const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8').replace(/\r\n/g, '\n');

function load(files) {
  const context = { window: {}, structuredClone, Blob, URL, File: require('node:buffer').File, atob, btoa };
  files.forEach((file) => vm.runInNewContext(read(file), context));
  return context.window.PvzBetaDIYMaker;
}

test('窗口提示词与审核 Markdown 完全一致，入口位于两处新建工程左侧', () => {
  const api = load(['src/editor/project-ai-prompt-content.js']);
  assert.equal(api.PROJECT_AI_PROMPT, read('docs/AI_PROJECT_PROMPT.md'));
  const html = read('index.html');
  assert.match(html, /id="openProjectAiPrompt"[^>]*>提示词<\/button>\s*<button[^>]*id="newProject"/);
  assert.match(html, /id="projectHomeAiPrompt"[^>]*>提示词<\/button><button id="projectHomeNew"/);
  assert.ok(html.indexOf('project-ai-prompt-content.js?') < html.indexOf('project-ai-prompt-controller.js?'));
});

test('提示词空白工程通过真实文件读取及各状态库恢复', async () => {
  const api = load([
    'src/editor/project-file-controller.js', 'src/resources/custom-asset-library.js',
    'src/editor/scene-state.js', 'src/editor/layer-tree-state.js', 'src/editor/scene-manager-state.js',
    'src/editor/variable-library.js', 'src/editor/button-component-library.js',
    'src/editor/font-component-library.js', 'src/resources/shape-asset-library.js',
    'src/editor/project-history-restore.js', 'src/editor/level-panel-controller.js',
  ]);
  const json = read('docs/AI_PROJECT_PROMPT.md').match(/```json\n([\s\S]*?)\n```/)[1];
  const assets = api.createCustomAssetLibrary();
  const loaded = await api.readProjectFile({ text: async () => json }, assets);
  const transaction = assets.applyProjectAssetStage(loaded.stage);
  assert.equal(assets.restoreHistorySnapshot(loaded.document.project.customAssets), true);
  const sceneState = api.createSceneState({ nodes: [] });
  const manager = api.createSceneManagerState({
    initialScene: { sceneState, layerTreeState: api.createLayerTreeState({ nodes: [] }) },
    createSceneState: api.createSceneState, createLayerTreeState: api.createLayerTreeState,
  });
  const restored = api.restoreProjectHistoryState(loaded.document.project, null, {
    sceneManager: manager, variableLibrary: api.createVariableLibrary(),
    buttonComponentLibrary: api.createButtonComponentLibrary(),
    fontComponentLibrary: api.createFontComponentLibrary(), shapeAssetLibrary: api.createShapeAssetLibrary(),
  });
  assert.equal(restored.ok, true);
  assert.equal(restored.activeSceneId, 'scene_1');
  assert.equal(manager.getDefaultSceneId(), 'scene_1');
  assert.equal(api.normalizeLevelSnapshot(loaded.document.project.levels).length, 0);
  transaction.commit();
});

test('提示词实体示例组合后可读取、恢复并再次保存按钮子控件和变量', async () => {
  const api = load([
    'src/editor/project-file-controller.js', 'src/resources/custom-asset-library.js',
    'src/editor/scene-state.js', 'src/editor/layer-tree-state.js', 'src/editor/scene-manager-state.js',
    'src/editor/variable-library.js', 'src/editor/button-component-library.js',
    'src/editor/font-component-library.js', 'src/resources/shape-asset-library.js',
    'src/editor/project-history-restore.js', 'src/editor/button-child-layer-manager.js',
    'src/editor/popup-library.js',
  ]);
  // 按提示词指示组合实际示例，而非另造测试数据掩盖文档错误。
  const examples = [...read('docs/AI_PROJECT_PROMPT.md').matchAll(/```json\n([\s\S]*?)\n```/g)].map((match) => JSON.parse(match[1]));
  const [document, shape, image, font, fontNode, button, buttonNode, variables, actions, , popup] = examples;
  fontNode.fontComponent = structuredClone(font);
  button.texts.default.style = structuredClone(font.style);
  button.children[0].style = structuredClone(font.style);
  buttonNode.buttonComponent = structuredClone(button);
  buttonNode.buttonActions = [actions[0]];
  const project = document.project;
  project.shapeAssets = { assets: [shape], nextId: 2 };
  project.fontComponents = { components: [font], nextId: 2 };
  project.buttonComponents = { components: [button], nextId: 2 };
  project.variables = variables;
  project.popups = { popups: [popup], nextId: 2 };
  const scene = project.scenes.scenes[0];
  scene.nodes = [image, fontNode, buttonNode];
  scene.layerTree.children = scene.nodes.map(({ id }) => ({ id, kind: 'node' }));

  // 与编辑器真实创建的子控件字段/类型核对；贴图子控件也进入保存恢复验证。
  const childManager = api.createButtonChildLayerManager();
  const draft = { children: [], baseWidth: 180, baseHeight: 60 };
  childManager.reset(draft);
  const defaultChild = childManager.add('text');
  assert.deepEqual(Object.keys(button.children[0]).sort(), Object.keys(defaultChild).sort());
  for (const key of Object.keys(defaultChild.style)) {
    assert.equal(typeof button.children[0].style[key], typeof defaultChild.style[key]);
  }
  const picture = structuredClone(childManager.add('image'));
  picture.image = structuredClone(button.images.default);
  picture.width = 20;
  picture.height = 20;
  button.children.push(picture);
  buttonNode.buttonComponent.children.push(structuredClone(picture));

  const assets = api.createCustomAssetLibrary();
  const loaded = await api.readProjectFile({ text: async () => JSON.stringify(document) }, assets);
  const variableLibrary = api.createVariableLibrary();
  const buttonLibrary = api.createButtonComponentLibrary();
  const fontLibrary = api.createFontComponentLibrary();
  const shapeLibrary = api.createShapeAssetLibrary();
  const manager = api.createSceneManagerState({
    initialScene: { sceneState: api.createSceneState({ nodes: [] }), layerTreeState: api.createLayerTreeState({ nodes: [] }) },
    createSceneState: api.createSceneState, createLayerTreeState: api.createLayerTreeState,
  });
  const restored = api.restoreProjectHistoryState(loaded.document.project, null, {
    sceneManager: manager, variableLibrary, buttonComponentLibrary: buttonLibrary,
    fontComponentLibrary: fontLibrary, shapeAssetLibrary: shapeLibrary,
  });
  assert.equal(restored.ok, true);
  assert.equal(variableLibrary.save('Save', variables.scopes.Save[0]).error, null);
  assert.equal(variableLibrary.save('Config', variables.scopes.Config[0]).error, null);
  const popups = api.popupLibrary.createPopupStore();
  assert.equal(popups.restore(loaded.document.project.popups), true);
  assert.equal(api.popupLibrary.validatePopupDraft(popup).valid, true);
  const saved = await api.buildProjectDocument({
    snapshot: {
      ...project, scenes: manager.getSnapshot(), variables: variableLibrary.getSnapshot(),
      buttonComponents: buttonLibrary.getSnapshot(), fontComponents: fontLibrary.getSnapshot(),
      shapeAssets: shapeLibrary.getSnapshot(), popups: popups.getSnapshot(),
    },
    customAssetLibrary: assets, name: document.meta.name, projectInfo: document.meta,
  });
  const reread = await api.readProjectFile({ text: async () => JSON.stringify(saved) }, assets);
  const actual = JSON.parse(JSON.stringify(reread.document.project));
  assert.deepEqual(actual.buttonComponents, project.buttonComponents);
  assert.deepEqual(actual.scenes.scenes[0].nodes, scene.nodes);
  assert.deepEqual(actual.variables, variables);
  assert.deepEqual(actual.popups, project.popups);
  shapeLibrary.revokeAll?.();
});

test('复制优先写入剪贴板原文，不触发旧复制接口', async () => {
  const api = load(['src/editor/project-ai-prompt-controller.js']);
  const writes = [];
  assert.equal(await api.copyProjectAiPrompt({
    navigator: { clipboard: { writeText: async (value) => writes.push(value) } },
    document: { execCommand() { throw new Error('不得调用'); } }, textarea: { value: '完整提示词\nJSON' },
  }), true);
  assert.deepEqual(writes, ['完整提示词\nJSON']);
});

for (const mode of ['unavailable', 'denied']) {
  test(`剪贴板 ${mode} 时选择完整文本并回退复制`, async () => {
    const api = load(['src/editor/project-ai-prompt-controller.js']);
    const calls = [];
    const textarea = { value: '提示词', focus: () => calls.push('focus'), select: () => calls.push('select'), setSelectionRange: (a, b) => calls.push([a, b]) };
    assert.equal(await api.copyProjectAiPrompt({
      navigator: mode === 'denied' ? { clipboard: { writeText: async () => { throw new Error('权限拒绝'); } } } : {},
      document: { execCommand: (command) => { calls.push(command); return true; } }, textarea,
    }), true);
    assert.deepEqual(calls, ['focus', 'select', [0, 3], 'copy']);
  });
}

test('复制返回 false 或抛错均不报告成功', async () => {
  const api = load(['src/editor/project-ai-prompt-controller.js']);
  for (const execCommand of [() => false, () => { throw new Error('不支持'); }]) {
    assert.equal(await api.copyProjectAiPrompt({ navigator: {}, document: { execCommand }, textarea: { value: 'x', focus() {}, select() {}, setSelectionRange() {} } }), false);
  }
});

test('打开窗口、复制和失败反馈不修改工程，关闭后可重新打开', async () => {
  const api = load(['src/editor/project-ai-prompt-controller.js']);
  const ids = ['projectAiPromptDialog', 'projectAiPromptText', 'projectAiPromptStatus', 'copyProjectAiPrompt', 'openProjectAiPrompt', 'projectHomeAiPrompt', 'closeProjectAiPrompt'];
  const elements = Object.fromEntries(ids.map((id) => [id, { handlers: {}, addEventListener(name, callback) { this.handlers[name] = callback; }, focus() {}, select() {}, setSelectionRange() {} }]));
  const dialog = elements.projectAiPromptDialog;
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  let allowCopy = true;
  api.createProjectAiPromptController({ document: { getElementById: (id) => elements[id], execCommand: () => allowCopy }, navigator: {}, prompt: '完整提示词' });
  elements.projectHomeAiPrompt.handlers.click();
  assert.equal(dialog.open, true);
  await elements.copyProjectAiPrompt.handlers.click();
  assert.equal(elements.projectAiPromptStatus.textContent, '已复制到剪贴板。');
  assert.equal(elements.copyProjectAiPrompt.disabled, false);
  allowCopy = false;
  await elements.copyProjectAiPrompt.handlers.click();
  assert.match(elements.projectAiPromptStatus.textContent, /自动复制失败/);
  elements.closeProjectAiPrompt.handlers.click();
  assert.equal(dialog.open, false);
  elements.openProjectAiPrompt.handlers.click();
  assert.equal(dialog.open, true);
  assert.equal(elements.projectAiPromptText.value, '完整提示词');
});
