const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

class MockTarget {
  constructor() { this.listeners = new Map(); }
  addEventListener(type, callback) {
    const callbacks = this.listeners.get(type) ?? [];
    callbacks.push(callback);
    this.listeners.set(type, callbacks);
  }
  dispatch(type, event = {}) {
    for (const callback of this.listeners.get(type) ?? []) callback(event);
  }
}

class MockDialog extends MockTarget {
  open = false;
  showModal() { this.open = true; }
  close() { this.open = false; }
}

function loadController() {
  const context = { window: {} };
  vm.runInNewContext(
    fs.readFileSync(path.resolve(__dirname, '../src/resources/system-font-startup-controller.js'), 'utf8'),
    context,
  );
  return context.window.PvzBetaDIYMaker.createSystemFontStartupController;
}

function createHarness(readSystemFontFamilies, applyCatalog, onContinue = () => {}) {
  const createController = loadController();
  const dialog = new MockDialog();
  const trigger = Object.assign(new MockTarget(), { disabled: false, textContent: '读取系统字体' });
  const status = { textContent: '等待读取系统字体。' };
  const controller = createController({
    dialog,
    trigger,
    status,
    readSystemFontFamilies,
    applyCatalog,
    fallbackCatalog: { source: 'fallback', families: [{ family: 'Arial', label: 'Arial' }] },
    onContinue,
  });
  return { controller, dialog, trigger, status };
}

test('每次页面打开先显示门禁，点击后同步只发起一次系统字体读取', async () => {
  let calls = 0;
  let resolveRead;
  const applied = [];
  const continued = [];
  const harness = createHarness(
    () => {
      calls += 1;
      return new Promise((resolve) => { resolveRead = resolve; });
    },
    (catalog) => { applied.push(catalog.source); return catalog; },
    (catalog) => continued.push(catalog.source),
  );

  harness.controller.open();
  assert.equal(harness.dialog.open, true);
  assert.equal(calls, 0, 'showModal 本身不应在无用户手势时调用 queryLocalFonts');

  harness.trigger.dispatch('click');
  assert.equal(calls, 1, 'click 处理器应同步发起系统字体读取');
  assert.equal(harness.trigger.disabled, true);
  resolveRead({ source: 'system', families: [{ family: 'Microsoft YaHei', label: '微软雅黑' }] });
  await harness.controller.getReadPromise();

  assert.deepEqual(applied, ['system']);
  assert.equal(harness.trigger.disabled, true);
  assert.equal(harness.trigger.textContent, '读取完成');
  assert.equal(harness.dialog.open, false, '读取完成后应自动关闭门禁并进入编辑器');
  assert.deepEqual(continued, ['system']);
  harness.trigger.dispatch('click');
  assert.equal(calls, 1, '读取完成后的重复事件不能再次请求系统字体');
});

test('屏蔽系统字体访问时不得进入编辑器，留在门禁并允许重新读取', async () => {
  let calls = 0;
  const applied = [];
  const continued = [];
  const harness = createHarness(
    async () => {
      calls += 1;
      if (calls === 1) return { source: 'fallback', families: [{ family: 'Arial', label: 'Arial' }] };
      return { source: 'system', families: [{ family: 'Microsoft YaHei', label: '微软雅黑' }] };
    },
    (catalog) => { applied.push(catalog.source); return catalog; },
    (catalog) => continued.push(catalog.source),
  );

  harness.controller.open();
  harness.trigger.dispatch('click');
  await harness.controller.getReadPromise();

  assert.equal(calls, 1);
  assert.deepEqual(applied, [], 'fallback 目录不得应用为启动成功结果');
  assert.deepEqual(continued, [], '系统字体未读取成功不得进入编辑器');
  assert.equal(harness.dialog.open, true, '屏蔽/拒绝后必须停留在启动门禁');
  assert.equal(harness.trigger.disabled, false, '失败后必须允许重新尝试');
  assert.equal(harness.trigger.textContent, '重新读取系统字体');
  assert.equal(harness.status.textContent, '系统字体读取失败，请重新读取。');

  harness.trigger.dispatch('click');
  await harness.controller.getReadPromise();
  assert.equal(calls, 2, '失败后再次点击应重新请求系统字体');
  assert.deepEqual(applied, ['system']);
  assert.deepEqual(continued, ['system']);
  assert.equal(harness.dialog.open, false, '只有真实系统字体读取成功后才关闭门禁');
});

test('系统字体读取 Promise 被拒绝时停留在门禁并允许重试', async () => {
  let calls = 0;
  const continued = [];
  const harness = createHarness(
    () => {
      calls += 1;
      if (calls === 1) return Promise.reject(new Error('NotAllowedError'));
      return Promise.resolve({ source: 'system', families: [{ family: 'Arial', label: 'Arial' }] });
    },
    (catalog) => catalog,
    (catalog) => continued.push(catalog.source),
  );

  harness.controller.open();
  harness.trigger.dispatch('click');
  await harness.controller.getReadPromise();
  assert.equal(harness.dialog.open, true);
  assert.equal(harness.trigger.disabled, false);
  assert.deepEqual(continued, []);

  harness.trigger.dispatch('click');
  await harness.controller.getReadPromise();
  assert.equal(calls, 2);
  assert.equal(harness.dialog.open, false);
  assert.deepEqual(continued, ['system']);
});

test('系统字体读取同步抛错时停留在门禁并允许重试', async () => {
  let calls = 0;
  const continued = [];
  const harness = createHarness(
    () => {
      calls += 1;
      if (calls === 1) throw new Error('queryLocalFonts unavailable');
      return Promise.resolve({ source: 'system', families: [{ family: 'Arial', label: 'Arial' }] });
    },
    (catalog) => catalog,
    (catalog) => continued.push(catalog.source),
  );

  harness.controller.open();
  harness.trigger.dispatch('click');
  assert.equal(harness.dialog.open, true);
  assert.equal(harness.trigger.disabled, false);
  assert.deepEqual(continued, []);

  harness.trigger.dispatch('click');
  await harness.controller.getReadPromise();
  assert.equal(calls, 2);
  assert.equal(harness.dialog.open, false);
  assert.deepEqual(continued, ['system']);
});

test('系统字体目录为空时视为读取失败，不应用目录也不进入编辑器', async () => {
  let applied = 0;
  let continued = 0;
  const harness = createHarness(
    async () => ({ source: 'system', families: [] }),
    (catalog) => { applied += 1; return catalog; },
    () => { continued += 1; },
  );

  harness.controller.open();
  harness.trigger.dispatch('click');
  await harness.controller.getReadPromise();

  assert.equal(applied, 0);
  assert.equal(continued, 0);
  assert.equal(harness.dialog.open, true);
  assert.equal(harness.trigger.disabled, false);
});

test('启动字体门禁阻止 Escape 关闭，避免跳过读取', () => {
  const harness = createHarness(
    async () => ({ source: 'system', families: [{ family: 'Arial' }] }),
    (catalog) => catalog,
  );
  let prevented = false;
  harness.dialog.dispatch('cancel', { preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
});
