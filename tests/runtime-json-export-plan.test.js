// [DIY导出-静态测试] 验证运行时 JSON 计划的动作链与透明贴图任务，不启动浏览器或 DLL。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadExporter() {
  const context = { window: {}, structuredClone, Object, Array, String, Number, Map, Math, Error, Uint8Array, ArrayBuffer };
  context.window.PvzBetaDIYMaker = {};
  const defaultDiySource = fs.readFileSync(path.resolve(__dirname, '../src/editor/runtime-default-diy-diff.js'), 'utf8');
  vm.runInNewContext(defaultDiySource, context, { filename: 'runtime-default-diy-diff.js' });
  const source = fs.readFileSync(path.resolve(__dirname, '../src/editor/runtime-json-export-plan.js'), 'utf8');
  vm.runInNewContext(source, context, { filename: 'runtime-json-export-plan.js' });
  return context.window.PvzBetaDIYMaker;
}

function createPlan(api, value = snapshot(), options = {}) {
  return api.createRuntimeJsonExportPlan(value, {
    levelDiyBytesById: new Map([['level:one', api.createNormalDiyBytes()]]),
    ...options,
  });
}

function snapshot() {
  return {
    scenes: {
      defaultSceneId: 'scene:one',
      scenes: [{ id: 'scene:one', name: 'Page01', nodes: [
        { id: 'shape:node', type: '图片', visibleCondition: 'true', x: 10, y: 20, scaleX: 1, scaleY: 1, shapeDefinition: { kind: 'rect' }, ddImage: 'shape:1' },
        { id: 'text:node', type: '文字', visibleCondition: 'true', x: 40, y: 50, width: 80, height: 24, fontComponent: { text: '文字' } },
        { id: 'button:node', type: '按钮', visibleCondition: 'true', x: 100, y: 120, width: 90, height: 30,
          buttonActions: [
            { type: '设置变量', variable: { scope: 'Save', id: 'variable:score' }, value: '7' },
            { type: '进入关卡', levelId: 'level:one' },
          ],
          buttonComponent: { images: { default: { source: 'native', resourceId: '0x006A73FC' } }, texts: {}, children: [] } },
      ] }],
    },
    variables: { scopes: {
      Save: [{ id: 'variable:score', name: 'score', type: 'int', value: '0' }],
      Data: [{ id: 'variable:shown', name: 'shown', type: 'bool', value: 'true' }],
      Config: [{ id: 'variable:locked', name: 'locked', type: 'bool', value: 'false' }],
    } },
    levels: { levels: [{ id: 'level:one', name: '第一关', registrationId: 'LeveL_7', fileName: '第一关.βdiy', victoryActions: [{ variable: { scope: 'Save', id: 'variable:score' }, value: '9' }] }] },
  };
}

test('运行时导出计划把文字和形状标记为透明 PNG，并保留原生贴图地址', () => {
  const api = loadExporter();
  const plan = createPlan(api);
  const nodes = plan.runtimeJson.Scenes.Page01;
  assert.equal(nodes['button:node'].button[1], '0x006A73FC');
  assert.match(nodes['shape:node'].image[1], /^Image\(30000\)$/);
  assert.match(nodes['text:node'].image[1], /^Image\(30001\)$/);
  assert.equal(JSON.stringify(plan.resources.map((entry) => entry.kind)), JSON.stringify(['shape', 'text']));
  assert.equal(JSON.stringify(plan.resources.map((entry) => [entry.width, entry.height])), JSON.stringify([[1, 1], [80, 24]]));
  assert.equal(plan.resources.every((entry) => entry.transparent), true);
});

test('进入关卡按当前场景安装回调，胜利变量进入 Function 且 LeveL.Init 保留为空', () => {
  const api = loadExporter();
  const plan = createPlan(api);
  const actions = plan.runtimeJson.Scenes.Page01['button:node'].button[11];
  assert.equal(plan.runtimeJson.Scenes.Page01['button:node'].button.length, 13);
  assert.equal(plan.runtimeJson.Scenes.Page01['button:node'].button[3], 'false');
  assert.equal(JSON.stringify(plan.runtimeJson.Scenes.Page01['button:node'].button[5]), JSON.stringify([100, 120]));
  assert.equal(JSON.stringify(actions), JSON.stringify([
    'SetData(Save.score, 7)',
    'PlayingHookMenu("Page01")',
    'WinHookMenu("Page01", Function(LevelWin_level_one))',
    'NewGame("LeveL_7")',
  ]));
  assert.equal(JSON.stringify(plan.runtimeJson.Function.LevelWin_level_one), JSON.stringify(['SetData(Save.score, 9)']));
  assert.equal(JSON.stringify(plan.runtimeJson.LeveL.LeveL_7.Init), JSON.stringify([]));
  assert.equal(JSON.stringify(plan.runtimeJson.LeveL.LeveL_7.Feature), JSON.stringify({ patches: [] }));
  assert.equal(Object.hasOwn(plan.runtimeJson.LeveL.LeveL_7, 'DiyFile'), false);
  assert.equal(JSON.stringify(plan.levels), JSON.stringify([{
    id: 'level:one', name: '第一关', registrationId: 'LeveL_7', fileName: '第一关.βdiy', patches: [],
  }]));
});

test('旧工程缺少关卡登记号时，NewGame 与 LeveL 都回退到同一个滚动编号', () => {
  const api = loadExporter();
  const value = snapshot();
  delete value.levels.levels[0].registrationId;
  const plan = createPlan(api, value);
  const actions = plan.runtimeJson.Scenes.Page01['button:node'].button[11];
  assert.ok(actions.includes('NewGame("LeveL_1")'));
  assert.ok(Object.hasOwn(plan.runtimeJson.LeveL, 'LeveL_1'));
});

test('按钮禁用条件与禁用贴图按 ExtraDIYList 固定 ABI 输出', () => {
  const api = loadExporter();
  const value = snapshot();
  const button = value.scenes.scenes[0].nodes[2];
  button.disabledCondition = 'Save.score >= 7';
  button.buttonComponent.images.disabled = { source: 'native', resourceId: '0x006A73F4' };
  const exported = createPlan(api, value).runtimeJson.Scenes.Page01['button:node'].button;
  assert.equal(exported[3], 'Save.score >= 7');
  assert.equal(exported[4], '0x006A73F4');
});

test('已保存的关卡差异可直接导出，不依赖本次会话保留的 File', () => {
  const api = loadExporter();
  const value = snapshot();
  value.levels.levels[0].diyPatches = [{ offset: 140, bytes: [1, 2, 3] }];
  const plan = api.createRuntimeJsonExportPlan(value, { levelDiyBytesById: new Map() });
  assert.equal(JSON.stringify(plan.runtimeJson.LeveL.LeveL_7.Feature.patches), JSON.stringify([{ offset: 140, bytes: [1, 2, 3] }]));
});

test('运行时变量按 ExtraDIYList 的 config / Save / Data 类型结构输出，且 config 固定为根首项', () => {
  const api = loadExporter();
  const runtimeJson = createPlan(api).runtimeJson;
  assert.equal(Object.keys(runtimeJson)[0], 'config');
  assert.equal(JSON.stringify(runtimeJson.config), JSON.stringify({ locked: { type: 'bool', value: false } }));
  assert.equal(JSON.stringify(runtimeJson.Save), JSON.stringify({ score: ['int', 0] }));
  assert.equal(JSON.stringify(runtimeJson.Data), JSON.stringify({ shown: ['bool', true] }));
  assert.equal(Object.hasOwn(runtimeJson, 'Config'), false);
});

test('Config 变量导出保持制作器注册顺序，供 ExtraDIYList 配置页按序显示', () => {
  const api = loadExporter();
  const plan = api.createRuntimeJsonExportPlan({
    scenes: { defaultSceneId: 'scene-1', scenes: [{ id: 'scene-1', name: 'Page01', nodes: [] }] },
    variables: { scopes: {
      Config: [
        { id: 'variable:notice', name: 'notice', type: 'const', value: '先显示', textColor: '0xFFEEDDFF', buttonColor: '0x112233FF' },
        { id: 'variable:caption', name: 'caption', type: 'string', value: '后显示' },
      ], Save: [], Data: [],
    } }, levels: { levels: [] },
  }, { resolveNativeAddress: () => null, levelDiyBytesById: new Map() });
  assert.deepEqual(Object.keys(plan.runtimeJson.config), ['notice', 'caption']);
  assert.equal(JSON.stringify(plan.runtimeJson.config.notice), JSON.stringify({ type: 'const', value: '先显示', textColor: '0xFFEEDDFF', buttonColor: '0x112233FF' }));
  assert.equal(JSON.stringify(plan.runtimeJson.config.caption), JSON.stringify({ type: 'string', value: '后显示' }));
});

test('弹出弹窗导出为单按钮 MessageBox，回调动作使用当前场景独立 Function', () => {
  const api = loadExporter();
  const value = snapshot();
  value.scenes.scenes[0].nodes[2].buttonActions = [{ type: '弹出弹窗', popupId: 'popup:one' }];
  value.popups = { popups: [{
    id: 'popup:one', name: '提示', mode: 0, title: '标题', text: '正文',
    single: { label: '确认', actions: [{ type: '设置变量', variable: { scope: 'Save', id: 'variable:score' }, value: '8' }] },
    left: { label: '', actions: [] }, right: { label: '', actions: [] },
  }] };
  const plan = createPlan(api, value);
  const actions = plan.runtimeJson.Scenes.Page01['button:node'].button[11];
  assert.equal(JSON.stringify(actions), JSON.stringify([
    'MessageBox(0, "标题", "正文", "确认", "", Function(Popup_scene_one_popup_one_single), null)',
  ]));
  assert.equal(JSON.stringify(plan.runtimeJson.Function.Popup_scene_one_popup_one_single), JSON.stringify(['SetData(Save.score, 8)']));
  assert.equal(Object.hasOwn(plan.runtimeJson, 'Popups'), false);
});

test('双按钮弹窗保留左右独立回调，并允许回调继续弹出现有弹窗', () => {
  const api = loadExporter();
  const value = snapshot();
  value.scenes.scenes[0].nodes[2].buttonActions = [{ type: '弹出弹窗', popupId: 'popup:two' }];
  value.popups = { popups: [
    { id: 'popup:one', name: '后续', mode: 0, title: '后续', text: '继续', single: { label: '好', actions: [] }, left: { label: '', actions: [] }, right: { label: '', actions: [] } },
    { id: 'popup:two', name: '确认', mode: 1, title: '确认', text: '继续吗',
      single: { label: '', actions: [] },
      left: { label: '继续', actions: [{ type: '弹出弹窗', popupId: 'popup:one' }] },
      right: { label: '取消', actions: [{ type: '设置变量', variable: { scope: 'Save', id: 'variable:score' }, value: '0' }] },
    },
  ] };
  const plan = createPlan(api, value);
  const actions = plan.runtimeJson.Scenes.Page01['button:node'].button[11];
  assert.equal(JSON.stringify(actions), JSON.stringify([
    'MessageBox(1, "确认", "继续吗", "继续", "取消", Function(Popup_scene_one_popup_two_left), Function(Popup_scene_one_popup_two_right))',
  ]));
  assert.equal(JSON.stringify(plan.runtimeJson.Function.Popup_scene_one_popup_two_left), JSON.stringify([
    'MessageBox(0, "后续", "继续", "好", "", null, null)',
  ]));
  assert.equal(JSON.stringify(plan.runtimeJson.Function.Popup_scene_one_popup_two_right), JSON.stringify(['SetData(Save.score, 0)']));
});

test('弹出弹窗引用已删除的弹窗时拒绝导出', () => {
  const api = loadExporter();
  const value = snapshot();
  value.scenes.scenes[0].nodes[2].buttonActions = [{ type: '弹出弹窗', popupId: 'popup:missing' }];
  assert.throws(() => createPlan(api, value), /引用的弹窗不存在/);
});

test('弹出弹窗与进入关卡混用时拒绝导出，不能绕过动作编辑器限制', () => {
  const api = loadExporter();
  const value = snapshot();
  value.scenes.scenes[0].nodes[2].buttonActions = [
    { type: '弹出弹窗', popupId: 'popup:one' },
    { type: '进入关卡', levelId: 'level:one' },
  ];
  value.popups = { popups: [{
    id: 'popup:one', name: '提示', mode: 0, title: '标题', text: '正文',
    single: { label: '确认', actions: [] }, left: { label: '', actions: [] }, right: { label: '', actions: [] },
  }] };
  assert.throws(() => createPlan(api, value), /弹出弹窗不能与设置场景或进入关卡同时使用/);
});

test('原生按钮底图保留 DDImage 地址，按钮文字才生成透明覆盖 PNG', () => {
  const api = loadExporter();
  const value = snapshot();
  value.scenes.scenes[0].nodes[2].buttonComponent = {
    images: { default: { source: 'native', resourceId: 'IMAGE_TEST' } },
    texts: { default: { text: '开始' } },
    children: [],
    baseWidth: 90,
    baseHeight: 30,
  };
  const plan = createPlan(api, value, { resolveNativeAddress: (id) => id === 'IMAGE_TEST' ? '0x006A73FC' : null });
  const nodes = plan.runtimeJson.Scenes.Page01;
  assert.equal(nodes['button:node'].button[1], '0x006A73FC');
  assert.match(nodes['button:node__text'].image[1], /^Image\(30002\)$/);
  assert.equal(JSON.stringify(plan.resources.map((entry) => entry.kind)), JSON.stringify(['shape', 'text', 'text']));
});

test('原生 DDImage 只导出地址与资源组，不会被烘焙为 PNG', () => {
  const api = loadExporter();
  const value = snapshot();
  value.scenes.scenes[0].nodes[2].buttonComponent.children = [{
    id: 'native-child', type: '贴图', x: 3, y: 4, scaleX: 1, scaleY: 1,
    image: { source: 'native', resourceId: 'IMAGE_AQUARIUM1', address: '0x006A746C', resourceGroup: 'DelayLoad_Zombiquarium' },
  }];
  const plan = createPlan(api, value, {
    resolveNativeResourceGroup: (id) => id === '0x006A73FC' ? 'DelayLoad_Almanac' : null,
  });
  assert.equal(plan.runtimeJson.Scenes.Page01['button:node__native-child'].image[1], '0x006A746C');
  assert.equal(JSON.stringify(plan.runtimeJson.NativeResourceGroups), JSON.stringify(['DelayLoad_Almanac', 'DelayLoad_Zombiquarium']));
  assert.equal(plan.resources.some((entry) => entry.nodeId === 'button:node' && entry.kind === 'image'), false);
});

test('强制烘焙贴图会把缩放的原生 DDImage 转为最终尺寸 PNG，并归一运行时缩放', () => {
  const api = loadExporter();
  const value = snapshot();
  const imageNode = value.scenes.scenes[0].nodes[0];
  imageNode.ddImage = { source: 'native', resourceId: 'IMAGE_TEST' };
  imageNode.width = 40;
  imageNode.height = 20;
  imageNode.scaleX = 1.5;
  imageNode.scaleY = .5;
  const plan = createPlan(api, value, {
    forceBakeNativeImages: true,
    resolveNativeAddress: (id) => id === 'IMAGE_TEST' ? '0x006A73FC' : null,
  });
  const node = plan.runtimeJson.Scenes.Page01['shape:node'].image;
  const task = plan.resources.find((entry) => entry.nodeId === 'shape:node');
  assert.match(node[1], /^Image\(30000\)$/);
  assert.equal(JSON.stringify(node[4]), JSON.stringify([1, 1]));
  assert.equal(JSON.stringify([task.width, task.height, task.bakeScaleX, task.bakeScaleY]), JSON.stringify([40, 20, 1.5, .5]));
  assert.equal(plan.runtimeJson.NativeResourceGroups.includes('DelayLoad_Almanac'), false);
});

test('缩放的自定义贴图与按钮子贴图均把比例烘焙进 PNG，原生子贴图会自动要求强制烘焙', () => {
  const api = loadExporter();
  const value = snapshot();
  value.scenes.scenes[0].nodes[0] = {
    id: 'custom:image', type: '图片', visibleCondition: 'true', x: 0, y: 0, width: 24, height: 16, scaleX: 2, scaleY: 1.25,
    ddImage: { source: 'custom', resourceId: 'custom:one' },
  };
  const button = value.scenes.scenes[0].nodes[2];
  button.width = 180;
  button.height = 60;
  button.buttonComponent.baseWidth = 90;
  button.buttonComponent.baseHeight = 30;
  button.buttonComponent.children = [
    { id: 'custom-child', type: '贴图', x: 1, y: 2, width: 10, height: 12, scaleX: 1.5, scaleY: 1, image: { source: 'custom', resourceId: 'custom:two' } },
    { id: 'native-child', type: '贴图', x: 3, y: 4, width: 10, height: 12, scaleX: 1, scaleY: 1, image: { source: 'native', resourceId: 'IMAGE_TEST' } },
  ];
  assert.equal(api.shouldForceBakeNativeImages(value, { resolveNativeAddress: (id) => id === 'IMAGE_TEST' ? '0x006A73FC' : null }), true);
  const plan = createPlan(api, value);
  const customNode = plan.runtimeJson.Scenes.Page01['custom:image'].image;
  const customChild = plan.runtimeJson.Scenes.Page01['button:node__custom-child'].image;
  assert.equal(JSON.stringify(customNode[4]), JSON.stringify([1, 1]));
  assert.equal(JSON.stringify(customChild[4]), JSON.stringify([1, 1]));
  assert.equal(JSON.stringify(plan.resources.find((entry) => entry.nodeId === 'custom:image').bakeScaleX), JSON.stringify(2));
  assert.equal(JSON.stringify(plan.resources.find((entry) => entry.childId === 'custom-child').bakeScaleX), JSON.stringify(3));
});
