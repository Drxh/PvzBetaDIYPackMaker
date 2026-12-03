const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const storeSource = fs.readFileSync(path.join(__dirname, '../src/resources/project-recent-store.js'), 'utf8');
const homeSource = fs.readFileSync(path.join(__dirname, '../src/editor/project-home-controller.js'), 'utf8');

function loadStore(records = new Map()) {
  const context = { window: {}, navigator: {}, AbortController, setTimeout, clearTimeout,
    indexedDB: { open() {
      const request = {};
      queueMicrotask(() => {
        request.result = { close() {}, transaction() {
          const transaction = { objectStore: () => ({
            getAll: () => operation([...records.values()]),
            put: (entry) => operation(entry, () => records.set(entry.id, entry)),
          }) };
          function operation(result, commit = () => {}) {
            const operationRequest = { result };
            queueMicrotask(() => { commit(); operationRequest.onsuccess?.(); transaction.oncomplete(); });
            return operationRequest;
          }
          return transaction;
        } };
        request.onsuccess();
      });
      return request;
    } } };
  vm.runInNewContext(storeSource, context);
  return context.window.PvzBetaDIYMaker;
}

test('重启后有句柄的工程仍保留快照，权限撤销可直接恢复', async () => {
  const records = new Map();
  const document = { meta: { name: '工程' }, scenes: [] };
  const handle = { kind: 'file', name: 'project.json', queryPermission: async () => 'denied',
    getFile: async () => { throw Error('不得读取未授权文件'); } };
  assert.equal(await loadStore(records).saveRecentProject({ handle, name: '工程', projectDocument: document }), true);
  const restarted = loadStore(records);
  const entries = await restarted.listRecentProjects();
  assert.equal(entries.length, 1);
  const result = await restarted.resolveRecentProject(entries[0]);
  assert.equal(result.handle, null);
  assert.deepEqual(JSON.parse(await result.file.text()), document);
});

test('点击待授权的旧记录时请求权限，成功后优先读取最新磁盘文件', async () => {
  const calls = [];
  const file = { name: 'new.json' };
  const handle = { queryPermission: async () => 'prompt',
    requestPermission: async () => { calls.push('permission'); return 'granted'; },
    getFile: async () => { calls.push('file'); return file; } };
  const result = await loadStore().resolveRecentProject({ handle, cachedDocument: {} });
  assert.equal(result.file, file);
  assert.equal(result.handle, handle);
  assert.deepEqual(calls, ['permission', 'file']);
});

test('文件已移动或授权被取消时仍可恢复缓存，旧记录无快照时保留错误', async () => {
  const api = loadStore();
  const handle = { getFile: async () => { throw Error('NotAllowed'); } };
  const result = await api.resolveRecentProject({ handle, cachedDocument: { saved: true } });
  assert.deepEqual(JSON.parse(await result.file.text()), { saved: true });
  await assert.rejects(api.resolveRecentProject({ handle }), /NotAllowed/);
});

test('首页列举不访问句柄，点击失败不删除记录并可再次点击', async () => {
  let reads = 0;
  let removes = 0;
  const rows = [];
  function element() {
    const children = {};
    return { hidden: true, dataset: {}, disabled: false,
      querySelector: (selector) => children[selector] ||= {},
      addEventListener(event, callback) { this[event] = callback; } };
  }
  const context = { window: {}, document: { body: { classList: { add() {}, remove() {} } }, createElement: element } };
  vm.runInNewContext(homeSource, context);
  const elements = { projectHome: element(), projectHomeRecentList: {
    replaceChildren() { rows.length = 0; }, append(row) { rows.push(row); },
  } };
  const controller = context.window.PvzBetaDIYMaker.createProjectHomeController({ elements,
    listRecentProjects: async () => [{ id: 'old', name: 'old', handle: { getFile() { reads++; throw Error('prompt'); } } }],
    removeRecentProject: async () => { removes++; }, onOpenRecent: async () => { throw Error('prompt'); },
  });
  await controller.open();
  assert.equal(reads, 0);
  assert.equal(rows.length, 1);
  await rows[0].click();
  assert.equal(removes, 0);
  assert.equal(rows[0].disabled, false);
  assert.match(rows[0].querySelector('small').textContent, /prompt/);
});
