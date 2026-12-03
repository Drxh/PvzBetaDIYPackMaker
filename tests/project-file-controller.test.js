const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadController() {
  const context = {
    window: {},
    structuredClone,
    Blob,
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL() {} },
    setTimeout,
    btoa: (value) => Buffer.from(value, 'binary').toString('base64'),
    atob: (value) => Buffer.from(value, 'base64').toString('binary'),
  };
  context.window.document = { createElement: () => ({ click() {}, remove() {} }), body: { append() {} } };
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, '../src/editor/project-file-controller.js'), 'utf8'), context);
  return context.window.PvzBetaDIYMaker;
}

function snapshot() {
  return {
    scenes: { activeSceneId: 'scene_1', defaultSceneId: 'scene_1', scenes: [{ id: 'scene_1', name: 'Page01', nodes: [{ id: 'node_1', name: '贴图', ddImage: 'custom:1', previewUrl: 'blob:temporary' }], layerTree: { children: [{ kind: 'folder', id: 'folder_1', name: '组', children: [{ kind: 'node', id: 'node_1' }] }] } }] },
    variables: { scopes: { Save: [{ id: 'save_1', name: 'score', type: 'int', value: 1 }], Data: [], Config: [] } },
    buttonComponents: { components: [{ id: 'button_1', name: '按钮', clickActions: [{ type: 'set-variable', variable: 'Save.score', value: 2 }] }] },
    fontComponents: { components: [{ id: 'font_1', name: '文字', style: { color: '#fff' } }] },
    shapeAssets: { assets: [{ id: 'shape_1', name: '矩形', kind: 'rect' }] },
    levels: { levels: [{ id: 'level_1', name: '关卡', diyPatches: [{ offset: 140, bytes: [1, 2, 3] }], victoryActions: [{ variable: 'Save.score', value: 3 }] }] },
  };
}

test('工程文件保存后可按版本与格式读取，且不写入 blob URL', async () => {
  const api = loadController();
  const original = snapshot();
  original.fontComponents.components[0].style = { color: '#fff', family: 'ProjectFont', fontResourceId: 'custom-font:1' };
  const customAssets = [{ id: 'custom:1', name: 'icon.png', mimeType: 'image/png', byteLength: 3, dataBase64: 'AQID' }];
  const customFonts = [{ id: 'custom-font:1', family: 'ProjectFont', name: '项目字体', fileName: 'project.ttf', sourcePath: 'Fonts/project.ttf' }];
  const document = await api.buildProjectDocument({ snapshot: original, name: '示例工程', createdAt: '2026-01-01T00:00:00.000Z', now: () => '2026-01-02T00:00:00.000Z', customAssetLibrary: { exportProjectAssets: async () => customAssets }, customFontLibrary: { exportProjectFonts: () => customFonts, getDirectory: () => ({ label: 'Fonts' }) } });
  assert.equal(document.format, 'PVZ_BETA_DIY_PACK_MAKER_PROJECT');
  assert.equal(document.version, 1);
  assert.equal(document.meta.createdAt, '2026-01-01T00:00:00.000Z');
  assert.equal(document.project.scenes.scenes[0].nodes[0].previewUrl, undefined);
  assert.equal(JSON.stringify(document).includes('blob:'), false);
  assert.deepEqual(JSON.parse(JSON.stringify(document.customFonts)), customFonts);
  assert.equal(Object.hasOwn(document.customFonts[0], 'dataBase64'), false); // 图片仍按字节存储，字体只保存定位信息。
  const staged = await api.readProjectFile({ text: async () => JSON.stringify(document) }, { stageProjectAssets: (assets) => ({ assets }) });
  assert.equal(staged.name, '示例工程');
  // 工程往返覆盖可编辑内容；浏览器预览 URL 是唯一允许在写入时被剔除的临时字段。
  assert.equal(JSON.stringify(staged.document.project.variables), JSON.stringify(original.variables));
  assert.equal(JSON.stringify(staged.document.project.buttonComponents), JSON.stringify(original.buttonComponents));
  assert.equal(JSON.stringify(staged.document.project.fontComponents), JSON.stringify(original.fontComponents));
  assert.equal(JSON.stringify(staged.document.project.shapeAssets), JSON.stringify(original.shapeAssets));
  assert.equal(JSON.stringify(staged.document.project.levels), JSON.stringify(original.levels));
  assert.deepEqual(JSON.parse(JSON.stringify(staged.document.project.levels.levels[0].diyPatches)), [{ offset: 140, bytes: [1, 2, 3] }]);
});

test('工程文件拒绝错误格式、未知版本、重复资源和临时 URL', () => {
  const api = loadController();
  const project = snapshot();
  delete project.scenes.scenes[0].nodes[0].previewUrl;
  const document = { format: 'OTHER', version: 1, meta: { name: 'bad' }, customAssets: [], project };
  assert.throws(() => api.validateProjectDocument(document), /不是 DIY Pack Maker/);
  document.format = api.PROJECT_FILE_FORMAT;
  document.version = 2;
  assert.throws(() => api.validateProjectDocument(document), /不支持的工程版本/);
  document.version = 1;
  document.customAssets = [{ id: 'custom:1' }, { id: 'custom:1' }];
  assert.throws(() => api.validateProjectDocument(document), /自定义贴图 ID 无效或重复/);
  document.customAssets = [];
  document.project.scenes.scenes[0].nodes[0].previewUrl = 'blob:forbidden';
  assert.throws(() => api.validateProjectDocument(document), /临时图片地址/);
  delete document.project.scenes.scenes[0].nodes[0].previewUrl;
  document.customFonts = {};
  assert.throws(() => api.validateProjectDocument(document), /自定义字体数据无效/);
  document.customFonts = [{ id: 'custom-font:bad', family: '', fileName: 'bad.ttf' }];
  assert.throws(() => api.validateProjectDocument(document), /自定义字体引用无效/);
});

test('读取前拒绝普通 JSON，且不会进入自定义贴图暂存阶段', async () => {
  const api = loadController();
  let staged = false;
  await assert.rejects(
    () => api.readProjectFile({ text: async () => JSON.stringify({ hello: 'world' }) }, { stageProjectAssets: () => { staged = true; } }),
    /不是 DIY Pack Maker 工程文件/,
  );
  assert.equal(staged, false);
});

test('按钮控件与已放置按钮的原生状态贴图都会按 resourceId 重新恢复', async () => {
  const api = loadController();
  const project = snapshot();
  const nativeDefault = { resourceId: '0x006A7660', name: 'ALMANAC_CLOSEBUTTON', source: 'native' };
  const nativeChild = { resourceId: '0x006A7878', name: 'BRAIN', source: 'native' };
  project.buttonComponents = {
    components: [{ id: 'button:1', name: '按钮控件 1', images: { default: nativeDefault, hover: null, pressed: null, disabled: null }, texts: {}, children: [{ id: 'child:1', type: '贴图', image: nativeChild }] }],
    nextId: 2,
  };
  project.scenes.scenes[0].nodes = [{
    id: 'button-node:1', type: '按钮', componentId: 'button:1',
    buttonComponent: structuredClone(project.buttonComponents.components[0]),
  }];
  const resolvedIds = [];
  const hydrated = await api.hydrateProjectResourceUrls(project, {
    customAssetLibrary: { get: () => null },
    resolveNativeImage: async (resourceId) => {
      resolvedIds.push(resourceId);
      return { objectUrl: `blob:restored-${resolvedIds.length}`, ownsObjectUrl: true };
    },
  });
  const template = hydrated.buttonComponents.components[0];
  const sceneButton = hydrated.scenes.scenes[0].nodes[0].buttonComponent;
  const restoredUrls = [
    template.images.default.objectUrl,
    template.children[0].image.objectUrl,
    sceneButton.images.default.objectUrl,
    sceneButton.children[0].image.objectUrl,
  ];
  assert.equal(new Set(restoredUrls).size, 4);
  restoredUrls.forEach((objectUrl) => assert.match(objectUrl, /^blob:restored-/));
  assert.deepEqual([...resolvedIds].sort(), ['0x006A7660', '0x006A7660', '0x006A7878', '0x006A7878']);
});

test('已放置按钮动作会随工程快照完整保存，读取时不受资源 URL 清理影响', async () => {
  const api = loadController();
  const project = snapshot();
  project.scenes.scenes[0].nodes = [{
    id: 'button-node:actions',
    type: '按钮',
    componentId: 'button:1',
    buttonActions: [
      { id: 'action:1', type: 'set-scene', sceneId: 'scene_1' },
      { id: 'action:2', type: 'set-variable', variableId: 'save_1', value: 12 },
    ],
    buttonComponent: {
      id: 'button:1', images: { default: { resourceId: '0x006A7660', source: 'native' } }, children: [],
    },
  }];
  const document = await api.buildProjectDocument({
    snapshot: project,
    name: '动作回归',
    customAssetLibrary: { exportProjectAssets: async () => [] },
  });
  const hydrated = await api.hydrateProjectResourceUrls(document.project, {
    customAssetLibrary: { get: () => null },
    resolveNativeImage: async () => ({ objectUrl: 'blob:native', ownsObjectUrl: true }),
  });
  // 控制器在隔离 VM 内运行，比较跨 Realm 对象时以 JSON 结构为准。
  assert.equal(
    JSON.stringify(hydrated.scenes.scenes[0].nodes[0].buttonActions),
    JSON.stringify(project.scenes.scenes[0].nodes[0].buttonActions),
  );
  assert.equal(hydrated.scenes.scenes[0].nodes[0].buttonComponent.images.default.objectUrl, 'blob:native');
});

test('工程文件可写入用户在系统另存为窗口中选择的位置', async () => {
  const api = loadController();
  const writes = [];
  let closed = false;
  const handle = {
    async createWritable() {
      return {
        async write(text) { writes.push(text); },
        async close() { closed = true; },
      };
    },
  };
  const document = { format: api.PROJECT_FILE_FORMAT, version: 1, meta: { name: '保存测试' }, customAssets: [], project: snapshot() };
  await api.writeProjectDocument(handle, document);
  assert.equal(closed, true);
  assert.equal(JSON.parse(writes.join('')).meta.name, '保存测试');
});

test('保存点不会生成新的历史记录，撤回分支会清除被截断的保存点', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../src/editor/project-history-state.js'), 'utf8');
  const context = { window: {}, structuredClone };
  vm.runInNewContext(source, context);
  let state = { value: 0 };
  const history = context.window.PvzBetaDIYMaker.createProjectHistory({ capture: () => state, restore: (next) => { state = next; return true; } });
  state = { value: 1 };
  assert.equal(history.record('第一次'), true);
  const total = history.getState().total;
  history.markSaved();
  assert.equal(history.getState().total, total);
  assert.equal(history.getTimeline().at(-1).saved, true);
  history.undo();
  state = { value: 2 };
  history.record('新分支');
  assert.equal(history.getState().savedEntryId, null);
});

test('工程文件往返保存工程信息，且只接受裁剪后的 PNG Data URL 图标', async () => {
  const api = loadController();
  const iconDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
  const document = await api.buildProjectDocument({
    snapshot: snapshot(), name: '工程信息',
    projectInfo: { author: '作者', packageId: 'com.test.xxx', version: '', description: '简介', iconDataUrl },
    customAssetLibrary: { exportProjectAssets: async () => [] },
  });
  assert.equal(document.meta.author, '作者');
  assert.equal(document.meta.packageId, 'com.test.xxx');
  assert.equal(document.meta.version, 'v0.0.1');
  assert.equal(document.meta.iconDataUrl, iconDataUrl);
  const inspected = await api.inspectProjectFile({ text: async () => JSON.stringify(document) });
  assert.equal(JSON.stringify(inspected.projectInfo), JSON.stringify({ author: '作者', packageId: 'com.test.xxx', version: 'v0.0.1', description: '简介', iconDataUrl }));
  const loaded = await api.readProjectFile(
    { text: async () => JSON.stringify(document) },
    { stageProjectAssets: () => ({ assets: [] }) },
  );
  assert.equal(JSON.stringify(loaded.projectInfo), JSON.stringify(inspected.projectInfo));
  assert.equal(api.normalizeProjectInfo({ iconDataUrl: 'blob:temporary' }).iconDataUrl, '');
});

test('工程 JSON 的名称独立于保存文件名，保留用户确认的工程名称', async () => {
  const api = loadController();
  const document = await api.buildProjectDocument({
    snapshot: snapshot(),
    name: '关卡包：测试',
    createdAt: '2026-01-01T00:00:00.000Z',
    now: () => '2026-01-02T00:00:00.000Z',
    customAssetLibrary: { exportProjectAssets: async () => [] },
    customFontLibrary: { exportProjectFonts: () => [], getDirectory: () => null },
  });
  assert.equal(document.meta.name, '关卡包：测试');
});
