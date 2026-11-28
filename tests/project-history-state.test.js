// [DIY新增-工程历史状态测试] 使用 Node 内置测试覆盖会话快照、撤回/重做、分支与上限。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.resolve(__dirname, '../src/editor/project-history-state.js'), 'utf8');
const browserWindow = {};
vm.runInNewContext(source, vm.createContext({ window: browserWindow, structuredClone, queueMicrotask }));
const { createProjectHistory, resolveHistoryShortcut } = browserWindow.PvzBetaDIYMaker;

function fixture(maxEntries = 100) {
  const state = { scenes: [{ id: 'scene_1', name: 'Page01', nodes: [], layers: [] }], variables: [], defaultSceneId: 'scene_1', selectedNodeId: null };
  const restored = [];
  const history = createProjectHistory({
    capture: () => state,
    restore: (snapshot) => { Object.keys(state).forEach((key) => delete state[key]); Object.assign(state, snapshot); restored.push(structuredClone(snapshot)); },
    maxEntries,
  });
  return { state, history, restored };
}

test('变量新增后撤回与重做恢复变量值和历史高亮', () => {
  const { state, history, restored } = fixture();
  state.variables.push({ id: 'v1', name: 'gold', value: '100' });
  assert.equal(history.record('新增变量 Save.gold'), true);
  assert.equal(history.undo(), true);
  assert.equal(state.variables.length, 0);
  assert.equal(history.getState().canRedo, true);
  assert.equal(history.redo(), true);
  assert.equal(state.variables[0].name, 'gold');
  assert.equal(history.getEntries()[0].current, true);
  assert.equal(restored.length, 2);
});

test('新增画布节点后撤回与重做恢复节点快照', () => {
  const { state, history } = fixture();
  state.scenes[0].nodes.push({ id: 'Image01', name: 'Sun', x: 20, y: 30, width: 50, height: 50 });
  history.record('新增贴图 Sun');
  history.undo();
  assert.equal(state.scenes[0].nodes.length, 0);
  history.redo();
  assert.equal(state.scenes[0].nodes[0].x, 20);
});

test('连续拖动期间不逐帧记录，结束时只生成一条历史', () => {
  const { state, history } = fixture();
  const gestureStart = structuredClone(state);
  state.scenes[0].nodes.push({ id: 'N1', name: '节点', x: 0, y: 0 });
  history.record('新增节点 节点');
  const dragStart = structuredClone(state);
  state.scenes[0].nodes[0].x = 10;
  state.scenes[0].nodes[0].y = 5;
  state.scenes[0].nodes[0].x = 25;
  state.scenes[0].nodes[0].y = 15;
  assert.equal(history.getState().total, 1);
  history.record('移动节点 节点', state);
  assert.equal(history.getState().total, 2);
  assert.deepEqual(dragStart.scenes[0].nodes[0], { id: 'N1', name: '节点', x: 0, y: 0 });
  assert.deepEqual(gestureStart.scenes[0].nodes, []);
});

test('撤回后发生新修改会清空重做分支', () => {
  const { state, history } = fixture();
  state.variables.push({ id: 'a', name: 'A' }); history.record('新增变量 A');
  state.variables.push({ id: 'b', name: 'B' }); history.record('新增变量 B');
  history.undo();
  state.variables.push({ id: 'c', name: 'C' }); history.record('新增变量 C');
  assert.equal(JSON.stringify(state.variables.map((item) => item.name)), JSON.stringify(['A', 'C']));
  assert.equal(history.getState().canRedo, false);
  assert.equal(JSON.stringify(history.getEntries().map((entry) => entry.label)), JSON.stringify(['新增变量 A', '新增变量 C']));
});

test('恢复历史会调用统一恢复适配器以同步画布、图层、变量与属性状态', () => {
  const { state, history, restored } = fixture();
  state.scenes[0].nodes.push({ id: 'N1', name: '目标节点', x: 8 });
  state.scenes[0].layers.push({ id: 'folder1', name: '文件夹 1' });
  state.variables.push({ id: 'v1', name: 'gold', value: '88' });
  history.record('新增节点 目标节点');
  state.scenes[0].nodes[0].x = 99;
  history.record('移动节点 目标节点');
  history.undo();
  assert.equal(state.scenes[0].nodes[0].x, 8);
  assert.equal(state.scenes[0].layers[0].name, '文件夹 1');
  assert.equal(state.variables[0].value, '88');
  assert.deepEqual(restored.at(-1), state);
});

test('input、textarea、select 和 dialog 内的 Ctrl+Z 保留原生撤回', () => {
  const dialogTarget = { tagName: 'BUTTON', closest: (selector) => selector === 'dialog' ? {} : null };
  for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
    assert.equal(resolveHistoryShortcut({ ctrlKey: true, key: 'z', target: { tagName } }), null);
  }
  assert.equal(resolveHistoryShortcut({ ctrlKey: true, key: 'z', target: dialogTarget }), null);
  assert.equal(resolveHistoryShortcut({ ctrlKey: true, key: 'z', target: { tagName: 'DIV' } }), 'undo');
  assert.equal(resolveHistoryShortcut({ ctrlKey: true, shiftKey: true, key: 'Z', target: { tagName: 'DIV' } }), 'redo');
  assert.equal(resolveHistoryShortcut({ ctrlKey: false, key: 'z', target: { tagName: 'DIV' } }), null);
});

test('历史超过 100 条时移除最旧记录并保留可撤回的 100 条', () => {
  const { state, history } = fixture(100);
  for (let index = 1; index <= 105; index += 1) {
    state.variables.push({ id: `v${index}`, name: `V${index}` });
    history.record(`新增变量 V${index}`);
  }
  assert.equal(history.getState().total, 100);
  assert.equal(history.getEntries()[0].label, '新增变量 V6');
  for (let index = 0; index < 100; index += 1) assert.equal(history.undo(), true);
  assert.equal(history.undo(), false);
  assert.equal(state.variables.length, 5);
  assert.equal(state.variables[0].name, 'V1');
});

test('空历史不显示记录且无法撤回/重做', () => {
  const { history } = fixture();
  assert.equal(history.getEntries().length, 0);
  assert.equal(history.undo(), false);
  assert.equal(history.redo(), false);
});

test('真实事件控制器将连续 pointermove 合并为 pointerup 时的一条历史', async () => {
  const { state, history } = fixture();
  const listeners = new Map();
  const fakeDocument = {
    addEventListener(type, handler, capture = false) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push({ handler, capture: Boolean(capture) });
    },
    dispatch(type, target = {}) {
      const event = { type, target, key: '', ctrlKey: false, altKey: false, metaKey: false, shiftKey: false };
      for (const item of listeners.get(type) || []) item.handler(event);
    },
  };
  const controller = browserWindow.PvzBetaDIYMaker.createProjectHistoryEventController({
    document: fakeDocument,
    history,
    capture: () => state,
    describe: () => '移动节点 Sun',
  });
  controller.bind();
  fakeDocument.dispatch('pointerdown');
  state.scenes[0].nodes.push({ id: 'N1', x: 0, y: 0 });
  state.scenes[0].nodes[0].x = 10;
  state.scenes[0].nodes[0].x = 25;
  state.scenes[0].nodes[0].y = 15;
  assert.equal(history.getState().total, 0);
  fakeDocument.dispatch('pointerup');
  await Promise.resolve();
  assert.equal(history.getState().total, 1);
});

test('真实事件控制器将同一输入框连续 input 合并到 change/失焦提交', async () => {
  const { state, history } = fixture();
  const listeners = new Map();
  const fakeDocument = {
    addEventListener(type, handler, capture = false) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push({ handler, capture: Boolean(capture) });
    },
    dispatch(type, target = {}) {
      const event = { type, target, key: '', ctrlKey: false, altKey: false, metaKey: false, shiftKey: false };
      for (const item of (listeners.get(type) || []).filter((entry) => entry.capture)) item.handler(event);
      for (const item of (listeners.get(type) || []).filter((entry) => !entry.capture)) item.handler(event);
    },
  };
  browserWindow.PvzBetaDIYMaker.createProjectHistoryEventController({ document: fakeDocument, history, capture: () => state, describe: () => '修改变量 Save.gold' }).bind();
  const input = { tagName: 'INPUT' };
  fakeDocument.dispatch('input', input);
  state.variables.push({ id: 'v1', value: '1' });
  fakeDocument.dispatch('input', input);
  state.variables[0].value = '12';
  fakeDocument.dispatch('input', input);
  state.variables[0].value = '123';
  assert.equal(history.getState().total, 0);
  fakeDocument.dispatch('change', input);
  assert.equal(history.getState().total, 1);
  assert.equal(history.undo(), true);
  assert.equal(state.variables.length, 0);
});

test('点击历史条目可直接恢复指定状态并更新当前高亮', () => {
  const { state, history } = fixture();
  state.variables.push({ id: 'v1', name: 'A' });
  history.record('新增变量 A');
  state.variables.push({ id: 'v2', name: 'B' });
  history.record('新增变量 B');
  assert.equal(history.jumpTo(history.getEntries()[0].id), true);
  assert.equal(state.variables.length, 1);
  assert.equal(state.variables[0].name, 'A');
  assert.equal(history.getEntries()[0].current, true);
  assert.equal(history.getEntries()[1].current, false);
  assert.equal(history.getState().canRedo, true);
});


test('撤回到初始状态时历史时间线高亮初始快照', () => {
  const { state, history } = fixture();
  state.variables.push({ id: 'v1', name: 'A' });
  history.record('新增变量 A');
  assert.equal(history.undo(), true);
  const timeline = history.getTimeline();
  assert.equal(timeline[0].id, 'history:initial');
  assert.equal(timeline[0].current, true);
  assert.equal(timeline[1].current, false);
  assert.equal(history.jumpTo(timeline[1].id), true);
  assert.equal(state.variables.length, 1);
});


// [DIY新增-快照深拷贝隔离测试] record 必须复制快照；后续原对象和嵌套对象变化不能污染旧记录。
test('历史记录保存独立深快照，不会被后续嵌套属性修改污染', () => {
  const { state, history } = fixture();
  const mutableSnapshot = {
    scenes: [{ id: 'scene_1', nodes: [{ id: 'N1', name: '初始名', style: { color: 'red' } }] }],
    variables: [{ id: 'V1', value: '1' }],
  };
  history.record('新增节点 N1', mutableSnapshot);
  mutableSnapshot.scenes[0].nodes[0].style.color = 'blue';
  mutableSnapshot.variables[0].value = '2';
  state.scenes[0].nodes.push({ id: 'latest', name: '最新节点' });
  assert.equal(history.jumpTo(history.getEntries()[0].id), true);
  assert.equal(state.scenes[0].nodes[0].style.color, 'red');
  assert.equal(state.variables[0].value, '1');
});

// [DIY新增-历史跳转保留重做分支测试] 跳转旧记录只移动游标，不新增记录或截断后续分支。
test('跳转旧历史项不新增记录且保留后续重做分支', () => {
  const { state, history } = fixture();
  state.variables.push({ id: 'v1', name: 'A' }); history.record('新增变量 A');
  const firstId = history.getEntries()[0].id;
  state.variables.push({ id: 'v2', name: 'B' }); history.record('新增变量 B');
  const beforeCount = history.getState().total;
  assert.equal(history.jumpTo(firstId), true);
  assert.equal(history.getState().total, beforeCount);
  assert.equal(history.getState().cursor, 1);
  assert.equal(history.getState().canRedo, true);
  assert.equal(state.variables.length, 1);
  assert.equal(history.redo(), true);
  assert.deepEqual(state.variables.map((entry) => entry.name), ['A', 'B']);
});

// [DIY新增-恢复失败指针保护] restore 返回 false 时游标与当前历史状态不移动。
test('目标快照恢复失败时不移动历史指针或高亮', () => {
  const state = { value: 0 };
  let failRestore = false;
  const history = createProjectHistory({
    capture: () => ({ value: state.value }),
    restore: (snapshot) => {
      if (failRestore) return false;
      state.value = snapshot.value;
      return true;
    },
  });
  state.value = 1; history.record('修改值 1');
  state.value = 2; history.record('修改值 2');
  failRestore = true;
  assert.equal(history.jumpTo(history.getEntries()[0].id), false);
  assert.equal(history.getState().cursor, 2);
  assert.equal(history.getEntries()[1].current, true);
  assert.equal(state.value, 2);
});

// [DIY新增-历史项指针隔离测试] 点击历史条目不建立普通 pointer gesture，也不生成额外提交。
test('历史条目的 pointerdown/pointerup 不创建工程手势历史', async () => {
  const { state, history } = fixture();
  state.variables.push({ id: 'v1', name: 'A' });
  history.record('新增变量 A');
  const listeners = new Map();
  const fakeDocument = {
    addEventListener(type, handler, capture = false) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push({ handler, capture: Boolean(capture) });
    },
    dispatch(type, target) {
      const event = { type, target };
      for (const listener of listeners.get(type) || []) listener.handler(event);
    },
  };
  browserWindow.PvzBetaDIYMaker.createProjectHistoryEventController({
    document: fakeDocument, history, capture: () => state, describe: () => '误记历史',
  }).bind();
  const historyTarget = { closest: (selector) => selector.includes('[data-history-entry]') ? {} : null };
  fakeDocument.dispatch('pointerdown', historyTarget);
  fakeDocument.dispatch('pointerup', historyTarget);
  await Promise.resolve();
  assert.equal(history.getState().total, 1);
});

test('历史控制器不把普通 click 当作工程修改，避免历史导航被误记为修改工程', async () => {
  const { state, history } = fixture();
  state.variables.push({ id: 'v1', name: 'A' });
  history.record('新增变量 A');
  const listeners = new Map();
  const fakeDocument = {
    addEventListener(type, handler, capture = false) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push({ handler, capture: Boolean(capture) });
    },
    dispatch(type, target = {}) {
      const event = { type, target, key: '', ctrlKey: false, altKey: false, metaKey: false, shiftKey: false };
      for (const item of listeners.get(type) || []) item.handler(event);
    },
  };
  browserWindow.PvzBetaDIYMaker.createProjectHistoryEventController({
    document: fakeDocument,
    history,
    capture: () => state,
    describe: () => '修改工程',
  }).bind();
  state.variables[0].name = '点击后变化';
  fakeDocument.dispatch('click', { closest: () => null });
  await Promise.resolve();
  assert.equal(history.getState().total, 1);
});

// [DIY修复-恢复事件隔离测试] 历史恢复期间触发的 input/change/focusout 不能被当成新的“修改工程”。
test('历史恢复期间的浏览器事件不会新增历史记录', async () => {
  const { state, history } = fixture();
  state.variables.push({ id: 'v1', name: 'A' });
  history.record('新增变量 A');
  const listeners = new Map();
  const fakeDocument = {
    addEventListener(type, handler, capture = false) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push({ handler, capture: Boolean(capture) });
    },
    dispatch(type, target = {}) {
      const event = { type, target, key: '', ctrlKey: false, altKey: false, metaKey: false, shiftKey: false };
      for (const item of listeners.get(type) || []) item.handler(event);
    },
  };
  let restoring = false;
  const controller = browserWindow.PvzBetaDIYMaker.createProjectHistoryEventController({
    document: fakeDocument,
    history,
    capture: () => state,
    describe: () => '修改工程',
    isSuspended: () => restoring,
  });
  controller.bind();
  restoring = true;
  fakeDocument.dispatch('pointerdown');
  state.variables[0].name = '恢复中的值';
  fakeDocument.dispatch('pointerup');
  fakeDocument.dispatch('input', { tagName: 'INPUT' });
  fakeDocument.dispatch('change', { tagName: 'INPUT' });
  fakeDocument.dispatch('focusout', { tagName: 'INPUT' });
  await Promise.resolve();
  assert.equal(history.getState().total, 1);
  restoring = false;
  assert.equal(controller.discardPending(), undefined);
  assert.equal(history.getState().total, 1);
});

// [DIY修复-历史游标高亮测试] 跳转旧状态后，当前项只能是目标项，之后的记录保留为可重做分支。
test('跳转旧状态后目标项高亮，后续项保留但不作为当前状态', () => {
  const { state, history } = fixture();
  state.variables.push({ id: 'v1', name: 'A' }); history.record('新增变量 A');
  state.variables.push({ id: 'v2', name: 'B' }); history.record('新增变量 B');
  const firstId = history.getEntries()[0].id;
  assert.equal(history.jumpTo(firstId), true);
  const timeline = history.getTimeline();
  assert.equal(timeline.filter((entry) => entry.current).length, 1);
  assert.equal(timeline.find((entry) => entry.current)?.id, firstId);
  assert.equal(history.getState().canRedo, true);
  assert.equal(timeline.at(-1).current, false);
});

test('历史游标只由时间线操作改变，外部状态变化不能覆盖用户选择的当前项', () => {
  const { state, history } = fixture();
  state.variables.push({ id: 'v1', name: 'A' }); history.record('新增变量 A');
  const firstSnapshot = structuredClone(state);
  state.variables.push({ id: 'v2', name: 'B' }); history.record('新增变量 B');
  const firstId = history.getEntries()[0].id;
  assert.equal(history.jumpTo(firstId), true);
  Object.keys(state).forEach((key) => delete state[key]);
  Object.assign(state, firstSnapshot);
  const timeline = history.getTimeline();
  assert.equal(timeline.find((entry) => entry.current)?.label, '新增变量 A');
  assert.equal(history.getState().cursor, 1);
  assert.equal(history.getState().canRedo, true);
});
