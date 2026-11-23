// [DIY新增-Scenes 实际事件回归] 不启动浏览器：派发具备捕获/冒泡语义的 pointerdown、click、keydown，执行真实菜单控制器。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// [DIY新增-Scenes 事件测试工具] 模拟 DOM 目标查找、容器包含关系、监听器和事件传播，不靠正则推断交互结果。
class FakeElement {
  constructor({ id = '', parent = null, tag = 'div', dataset = {} } = {}) {
    this.id = id;
    this.parent = parent;
    this.tag = tag;
    this.dataset = dataset;
    this.listeners = new Map();
    this.attrs = {};
    this.hidden = false;
    this.disabled = false;
    this.open = false;
    this.classes = new Set();
    this.classList = {
      toggle: (cls, force) => {
        if (force === undefined ? !this.classes.has(cls) : Boolean(force)) this.classes.add(cls);
        else this.classes.delete(cls);
      },
    };
  }
  addEventListener(type, fn, capture = false) {
    const list = this.listeners.get(type) || [];
    list.push({ fn, capture: capture === true || capture?.capture === true });
    this.listeners.set(type, list);
  }
  contains(other) {
    for (let node = other; node; node = node.parent) if (node === this) return true;
    return false;
  }
  closest(selectors) {
    const parts = selectors.split(',').map((s) => s.trim());
    for (let node = this; node; node = node.parent) {
      if (parts.some((s) => s.startsWith('#') ? node.id === s.slice(1)
        : /^\[data-([a-z-]+)\]$/.test(s) && Object.hasOwn(node.dataset, s.slice(6, -1).replace(/-([a-z])/g, (_, chr) => chr.toUpperCase())))) return node;
    }
    return null;
  }
  setAttribute(key, val) { this.attrs[key] = String(val); }
  getAttribute(key) { return this.attrs[key] ?? null; }
  showModal() { this.open = true; this.showCalls = (this.showCalls || 0) + 1; }
  close() { this.open = false; this.closeCalls = (this.closeCalls || 0) + 1; }
}

// [DIY新增-Scenes 冒泡测试派发器] 先捕获、再冒泡；stopPropagation 阻止后续父级监听。
function dispatch(target, type, extra = {}) {
  const path = [];
  for (let node = target; node; node = node.parent) path.push(node);
  const event = {
    target, type, key: extra.key, prevented: false, stopped: false,
    stopPropagation() { this.stopped = true; },
    preventDefault() { this.prevented = true; },
  };
  for (const phase of ['capture', 'bubble']) {
    const nodes = phase === 'capture' ? [...path].reverse() : path;
    for (const node of nodes) {
      for (const listener of node.listeners.get(type) || []) {
        if (listener.capture === (phase === 'capture')) listener.fn(event);
        if (event.stopped) return event;
      }
    }
  }
  return event;
}

// [DIY新增-Scenes 真实控制器加载] vm 中实际调用源模块注册的 createSceneMenuController 工厂。
const source = fs.readFileSync(path.resolve(__dirname, '../src/editor/scene-menu-controller.js'), 'utf8');
const context = { window: {} };
vm.runInNewContext(source, context, { filename: 'scene-menu-controller.js' });
const { createSceneMenuController } = context.window.PvzBetaDIYMaker;
// [DIY新增-Scenes 状态集成夹具] 事件测试同时运行真实 scene-manager-state.js，以实际 active/default Scene ID 断言行为。
const managerSource = fs.readFileSync(path.resolve(__dirname, '../src/editor/scene-manager-state.js'), 'utf8');
vm.runInNewContext(managerSource, context, { filename: 'scene-manager-state.js' });
const { createSceneManagerState } = context.window.PvzBetaDIYMaker;

// [DIY新增-Scenes 完整事件场景夹具] 监听真实按钮事件、构建可冒泡的菜单树及可打开的 dialog。
function fixture() {
  const document = new FakeElement({ id: 'document' });
  const root = new FakeElement({ id: 'sceneDropdown', parent: document });
  const trigger = new FakeElement({ id: 'sceneMenuTrigger', parent: root, tag: 'button' });
  const panel = new FakeElement({ id: 'sceneMenuPanel', parent: root });
  const list = new FakeElement({ id: 'sceneManagementList', parent: panel });
  const row = new FakeElement({ parent: list });
  const sceneButton = new FakeElement({ parent: row, tag: 'button', dataset: { switchScene: 'scene_2' } });
  const renameButton = new FakeElement({ parent: row, tag: 'button', dataset: { renameScene: 'scene_2' } });
  const defaultButton = new FakeElement({ parent: row, tag: 'button', dataset: { setDefaultScene: 'scene_2' } });
  // [DIY新增-删除按钮交互夹具] 删除按钮作为独立行内动作参与真实事件传播测试。
  const deleteButton = new FakeElement({ parent: row, tag: 'button', dataset: { deleteScene: 'scene_2' } });
  const prevButton = new FakeElement({ id: 'scenePagePrev', parent: panel, tag: 'button' });
  const nextButton = new FakeElement({ id: 'scenePageNext', parent: panel, tag: 'button' });
  const createButton = new FakeElement({ id: 'sceneCreateEntry', parent: panel, tag: 'button' });
  const innerBlank = new FakeElement({ parent: panel });
  const outside = new FakeElement({ id: 'canvas', parent: document });
  const createDialog = new FakeElement({ id: 'sceneCreateDialog', parent: document });
  const renameDialog = new FakeElement({ id: 'sceneRenameDialog', parent: document });
  const calls = { switch: [], rename: [], create: 0, defaults: [], deletes: [], pages: [], menuRefresh: 0, globalClicks: 0, globalPointers: 0, capturedInsideClose: 0, dialogOpenChecks: [] };
  // [DIY新增-Scenes 真实状态初始化] 第一个 Page01 与第二个可管理场景均由实际场景管理模型创建。
  const manager = createSceneManagerState({
    initialScene: {
      id: 'scene_1', name: 'Page01', sceneState: { nodes: [] },
      layerTreeState: { rootId: 'root', getTree: () => ({ name: 'Page01', children: [] }) }, activeNodeId: null,
    },
    createSceneState: () => ({ nodes: [] }),
    createLayerTreeState: () => ({ rootId: 'root', getTree: () => ({ children: [] }) }),
  });
  assert.equal(manager.createScenes({ name: 'Scene02' }).ok, true);
  manager.switchScene('scene_1');
  let page = 0;
  let controller;

  // [DIY新增-Scenes 模拟既有全局事件] 捕获监听仅检查外部，冒泡计数用于证明菜单操作不会穿透。
  document.addEventListener('pointerdown', (event) => {
    if (root.contains(event.target)) calls.capturedInsideClose += 0;
    else if (controller?.isOpen) calls.capturedInsideClose += 1;
  }, true);
  document.addEventListener('pointerdown', () => { calls.globalPointers += 1; });
  document.addEventListener('click', () => { calls.globalClicks += 1; });

  controller = createSceneMenuController({
    document, root, trigger, panel, sceneList: list,
    prevButton, nextButton, createButton, createDialog, renameDialog,
    switchScene: (id) => { calls.switch.push(id); return Boolean(manager.switchScene(id)); },
    renameScene: (id) => {
      calls.rename.push(id);
      renameDialog.showModal();
      calls.dialogOpenChecks.push({ type: 'rename', menuHidden: panel.hidden, opened: renameDialog.open });
      return renameDialog.open;
    },
    createScene: () => {
      calls.create += 1;
      createDialog.showModal();
      calls.dialogOpenChecks.push({ type: 'create', menuHidden: panel.hidden, opened: createDialog.open });
      return createDialog.open;
    },
    setDefaultScene: (id) => { calls.defaults.push(id); return manager.setDefaultScene(id).ok; },
    // [DIY新增-删除按钮真实状态回调] 交互测试直接调用场景管理状态模块的删除接口。
    deleteScene: (id) => { calls.deletes.push(id); return manager.deleteScene(id).ok; },
    changePage: (step) => { page += step; calls.pages.push(step); },
    refreshMenu: () => { calls.menuRefresh += 1; },
    onOpen: () => {},
  });
  controller.bind();
  function openMenu() {
    dispatch(trigger, 'pointerdown');
    dispatch(trigger, 'click');
    assert.equal(controller.isOpen, true);
    assert.equal(panel.hidden, false);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
  }
  function clickButton(node) {
    const pointer = dispatch(node, 'pointerdown');
    const click = dispatch(node, 'click');
    return { pointer, click };
  }
  return {
    controller, calls, document, root, trigger, panel, list, row, sceneButton, renameButton, defaultButton,
    prevButton, nextButton, createButton, deleteButton, innerBlank, outside, createDialog, renameDialog,
    manager,
    get activeScene() { return manager.getActiveScene().id; },
    get defaultScene() { return manager.getDefaultSceneId(); },
    get page() { return page; },
    openMenu, clickButton,
  };
}

// [DIY新增-Scenes 实际切换测试] 点击场景名仅切换到对应场景并关闭下拉框。
test('点击场景名：只切换场景，管理对话框不打开', () => {
  const f = fixture(); f.openMenu();
  const e = f.clickButton(f.sceneButton);
  assert.equal(e.pointer.stopped, true);
  assert.equal(e.click.stopped, true);
  assert.deepEqual(f.calls.switch, ['scene_2']);
  assert.equal(f.activeScene, 'scene_2');
  assert.equal(f.calls.create, 0);
  assert.deepEqual(f.calls.rename, []);
  assert.equal(f.controller.isOpen, false);
  assert.equal(f.calls.globalPointers, 0);
  assert.equal(f.calls.globalClicks, 0);
});

// [DIY新增-Scenes 重命名弹窗测试] 关闭菜单后打开正确 sceneId 的弹窗，当前场景不变化。
test('点击重命名：正确弹窗保持打开，不切换场景，也不触发全局点击', () => {
  const f = fixture(); f.openMenu();
  const e = f.clickButton(f.renameButton);
  assert.equal(e.pointer.stopped, true);
  assert.equal(e.click.stopped, true);
  assert.deepEqual(f.calls.rename, ['scene_2']);
  assert.deepEqual(f.calls.dialogOpenChecks, [{ type: 'rename', menuHidden: true, opened: true }]);
  assert.equal(f.renameDialog.open, true);
  assert.equal(f.activeScene, 'scene_1');
  assert.deepEqual(f.calls.switch, []);
  assert.equal(f.calls.globalClicks, 0);
});

// [DIY新增-Scenes 新建弹窗测试] 点击“＋”后必须先关闭菜单再打开 dialog，单次 click 不会使它立即关闭。
test('点击新增场景：dialog.open 保持 true，不切换场景，不会被同一次点击关闭', () => {
  const f = fixture(); f.openMenu();
  const e = f.clickButton(f.createButton);
  assert.equal(e.pointer.stopped, true);
  assert.equal(e.click.stopped, true);
  assert.equal(f.calls.create, 1);
  assert.deepEqual(f.calls.dialogOpenChecks, [{ type: 'create', menuHidden: true, opened: true }]);
  assert.equal(f.createDialog.open, true);
  assert.equal(f.createDialog.closeCalls || 0, 0);
  assert.equal(f.activeScene, 'scene_1');
  assert.deepEqual(f.calls.switch, []);
  assert.equal(f.calls.globalClicks, 0);
});

// [DIY新增-Scenes 默认场景测试] “设置默认”只更新默认 ID，不切换正在编辑的 Scene。
test('点击设置默认：只更新默认场景，不切换当前场景', () => {
  const f = fixture(); f.openMenu();
  f.clickButton(f.defaultButton);
  assert.deepEqual(f.calls.defaults, ['scene_2']);
  assert.equal(f.defaultScene, 'scene_2');
  assert.equal(f.activeScene, 'scene_1');
  assert.equal(f.controller.isOpen, true);
  assert.deepEqual(f.calls.switch, []);
});

// [DIY新增-Scenes 翻页测试] 翻页只改变当前页，不关闭菜单或切换 Scene。
test('上一页、下一页按钮只翻页，当前场景和弹层均保持不变', () => {
  const f = fixture(); f.openMenu();
  f.clickButton(f.nextButton);
  f.clickButton(f.prevButton);
  assert.deepEqual(f.calls.pages, [1, -1]);
  assert.equal(f.page, 0);
  assert.equal(f.controller.isOpen, true);
  assert.equal(f.activeScene, 'scene_1');
  assert.equal(f.calls.globalClicks, 0);
  assert.deepEqual(f.calls.switch, []);
});

// [DIY新增-Scenes 内外部点击测试] 点击弹层空白不会误关闭，只有点击外部时才关闭。
test('弹层内部空白不关闭菜单；真正外部 pointerdown 才关闭', () => {
  const f = fixture(); f.openMenu();
  f.clickButton(f.innerBlank);
  assert.equal(f.controller.isOpen, true);
  assert.equal(f.calls.globalClicks, 0);
  dispatch(f.outside, 'pointerdown');
  assert.equal(f.controller.isOpen, false);
  assert.equal(f.panel.hidden, true);
});

// [DIY新增-Scenes 弹窗与菜单隔离] dialog.showModal 后，关闭菜单或后续点击都不能关闭新弹窗。
test('菜单关闭逻辑不能影响已经打开的新建/重命名 dialog', () => {
  for (const dialogKind of ['create', 'rename']) {
    const f = fixture(); f.openMenu();
    f.clickButton(dialogKind === 'create' ? f.createButton : f.renameButton);
    const dialog = dialogKind === 'create' ? f.createDialog : f.renameDialog;
    dispatch(f.outside, 'pointerdown');
    f.controller.close();
    assert.equal(dialog.open, true);
    assert.equal(dialog.closeCalls || 0, 0);
    const evt = dispatch(dialog, 'keydown', { key: 'Escape' });
    assert.equal(evt.prevented, false);
    assert.equal(dialog.open, true);
  }
});

// [DIY新增-Scenes Escape 关闭测试] 非弹窗状态 Escape 仅关闭下拉，不触发场景切换或 dialog。
test('Escape 关闭下拉菜单，但不会错误触发场景切换或弹窗关闭', () => {
  const f = fixture(); f.openMenu();
  const e = dispatch(f.panel, 'keydown', { key: 'Escape' });
  assert.equal(e.prevented, true);
  assert.equal(f.controller.isOpen, false);
  assert.deepEqual(f.calls.switch, []);
  assert.equal(f.createDialog.open, false);
});

// [DIY新增-Scenes 禁用状态测试] 分页、默认按钮和满额新增入口均不执行操作。
test('禁用管理操作不会变更状态或打开弹窗', () => {
  const f = fixture(); f.openMenu();
  f.prevButton.disabled = true;
  f.defaultButton.disabled = true;
  f.createButton.disabled = true;
  f.clickButton(f.prevButton);
  f.clickButton(f.defaultButton);
  f.clickButton(f.createButton);
  assert.deepEqual(f.calls.pages, []);
  assert.deepEqual(f.calls.defaults, []);
  assert.equal(f.calls.create, 0);
  assert.equal(f.controller.isOpen, true);
});

// [DIY新增-Scenes 重绘委托测试] 替换子行后，点击新增行上的重命名仍交给同一个控制器。
test('菜单行重绘后的按钮仍可触发重命名，不需要重新绑定', () => {
  const f = fixture(); f.openMenu();
  const newRow = new FakeElement({ parent: f.list });
  const newRename = new FakeElement({ parent: newRow, tag: 'button', dataset: { renameScene: 'scene_3' } });
  f.clickButton(newRename);
  assert.deepEqual(f.calls.rename, ['scene_3']);
  assert.equal(f.renameDialog.open, true);
});


// [DIY新增-删除按钮事件隔离测试] pointerdown 与 click 都在删除按钮所属菜单内截断，删除不触发场景切换或关闭菜单。
test('点击删除按钮：只删除对应场景，不触发切换、默认操作或外部关闭', () => {
  const f = fixture(); f.openMenu();
  const pointer = dispatch(f.deleteButton, 'pointerdown');
  const click = dispatch(f.deleteButton, 'click');
  assert.equal(pointer.stopped, true);
  assert.equal(click.stopped, true);
  assert.deepEqual(f.calls.deletes, ['scene_2']);
  assert.deepEqual(f.calls.switch, []);
  assert.deepEqual(f.calls.defaults, []);
  assert.equal(f.activeScene, 'scene_1');
  assert.equal(f.manager.getScenes().length, 1);
  assert.equal(f.controller.isOpen, true);
  assert.equal(f.calls.globalPointers, 0);
  assert.equal(f.calls.globalClicks, 0);
  assert.ok(f.calls.menuRefresh >= 1);
});

// [DIY新增-最后场景删除按钮禁用测试] 禁用的删除按钮即使收到模拟 click 也不会调用删除回调。
test('最后一个场景的删除按钮禁用后不调用状态删除接口', () => {
  const f = fixture();
  assert.equal(f.manager.deleteScene('scene_2').ok, true);
  f.deleteButton.disabled = true;
  f.openMenu();
  f.clickButton(f.deleteButton);
  assert.deepEqual(f.calls.deletes, []);
  assert.equal(f.manager.getScenes().length, 1);
  assert.equal(f.controller.isOpen, true);
});
