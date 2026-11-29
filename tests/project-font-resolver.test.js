const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadResolver() {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, '../src/editor/project-font-resolver.js'), 'utf8'), context);
  return context.window.PvzBetaDIYMaker.createProjectFontResolver;
}

test('工程字体会区分可用系统字体、缺失系统字体和缺失自定义字体', async () => {
  const createResolver = loadResolver();
  const customFonts = new Map([['custom-font:1', { id: 'custom-font:1', family: 'ProjectCustom' }]]);
  const resolver = createResolver({
    readSystemFontFamilies: async () => ({ source: 'system', families: [{ family: 'Microsoft YaHei' }, { family: 'FZShuTi' }] }),
    customFontLibrary: {
      get: (id) => customFonts.get(id) ?? null,
      getByFamily: (family) => [...customFonts.values()].find((font) => font.family === family) ?? null,
      findMatchingFile: () => null,
      setDirectory() {},
      addFile: async () => null,
    },
  });
  await resolver.refreshSystemFonts();
  const missing = resolver.findMissing({
    styles: [
      { family: 'Microsoft YaHei' },
      { family: 'FZShuTi' },
      { family: 'MissingSystem' },
      { family: 'ProjectCustom', fontResourceId: 'custom-font:1' },
      { family: 'MissingCustom', fontResourceId: 'custom-font:2' },
    ],
  }, [{ id: 'custom-font:2', family: 'MissingCustom', fileName: 'missing.ttf', sourcePath: 'Fonts/missing.ttf' }]);
  assert.equal(missing.length, 2);
  assert.equal(missing[0].family, 'MissingSystem');
  assert.equal(missing[0].sourcePath, '系统字体：MissingSystem');
  assert.equal(missing[1].family, 'MissingCustom');
  assert.equal(missing[1].sourcePath, 'Fonts/missing.ttf');
});

test('工程读取可复用属性面板已读取的系统字体目录', () => {
  const createResolver = loadResolver();
  const resolver = createResolver({
    readSystemFontFamilies: async () => ({ source: 'fallback', families: [] }),
    customFontLibrary: { get: () => null, getByFamily: () => null, findMatchingFile: () => null, setDirectory() {}, addFile: async () => null },
  });
  resolver.setSystemCatalog({ source: 'system', families: ['KaiTi', { family: 'Microsoft YaHei' }] });
  assert.deepEqual([...resolver.getSystemCatalog().families], ['KaiTi', { family: 'Microsoft YaHei' }]);
  assert.equal(resolver.getSystemCatalog().source, 'system');
});

test('工程存在同名系统字体时优先清除自定义字体引用', () => {
  const createResolver = loadResolver();
  const resolver = createResolver({
    readSystemFontFamilies: async () => ({ source: 'system', families: [{ family: 'KaiTi' }] }),
    customFontLibrary: { get: () => null, getByFamily: () => null, findMatchingFile: () => null, setDirectory() {}, addFile: async () => null },
  });
  resolver.setSystemCatalog({ source: 'system', families: [{ family: 'KaiTi' }] });
  const original = { style: { family: 'KaiTi', fontResourceId: 'custom-font:1' } };
  const preferred = resolver.preferSystemFonts(original);
  assert.equal(preferred.style.fontResourceId, null);
  assert.equal(original.style.fontResourceId, 'custom-font:1');
  assert.equal(resolver.findMissing(preferred, [{ id: 'custom-font:1', family: 'KaiTi', fileName: 'KaiTi.ttf' }]).length, 0);
});


test('工程读取阶段同步发起系统字体读取，字体检查消费同一结果', async () => {
  const createResolver = loadResolver();
  let calls = 0;
  let resolveRead;
  const resolver = createResolver({
    readSystemFontFamilies: () => {
      calls += 1;
      return new Promise((resolve) => { resolveRead = resolve; });
    },
    customFontLibrary: { get: () => null, getByFamily: () => null, findMatchingFile: () => null, setDirectory() {}, addFile: async () => null },
  });
  const applied = [];
  const attempt = resolver.beginProjectLoadFontRead((catalog) => applied.push(catalog.source));
  assert.equal(calls, 1, 'beginProjectLoadFontRead 必须同步调用字体读取函数');
  const duplicateAttempt = resolver.beginProjectLoadFontRead((catalog) => applied.push(`duplicate:${catalog.source}`));
  assert.equal(duplicateAttempt, attempt, '同一读取会话重复触发 begin 时必须复用原 attempt');
  assert.equal(calls, 1, '重复 begin 不得再次请求系统字体');
  const consumedPromise = resolver.consumeProjectLoadFontRead();
  assert.equal(consumedPromise, attempt.promise, '文件选择后应取得工程读取阶段发起的同一个 Promise');
  assert.equal(resolver.consumeProjectLoadFontRead(), attempt.promise, '读取会话结束前重复消费仍应复用同一个 Promise');
  assert.equal(resolver.beginProjectLoadFontRead(), attempt, '文件选择 change 后到字体检查完成前仍必须保持会话锁');
  assert.equal(calls, 1, '消费 Promise 不得再次读取系统字体');

  resolveRead({ source: 'system', families: [{ family: 'Microsoft YaHei' }] });
  const catalog = await consumedPromise;
  assert.equal(catalog.source, 'system');
  assert.deepEqual(applied, ['system'], '字体目录应只应用一次');

  assert.equal(resolver.finishProjectLoadFontRead(consumedPromise), true, '工程字体检查完成后应释放本次读取会话');
  assert.equal(resolver.consumeProjectLoadFontRead(), null, '会话结束后不应残留待消费请求');
  assert.equal(resolver.getSystemCatalog().source, 'system', '资源绑定后的读取重入应复用已获得的字体目录');
  assert.equal(calls, 1, '工程恢复重入不得再次请求系统字体');
});


test('文件选择后到工程字体检查结束期间的重复触发不会产生第二次系统字体授权', async () => {
  const createResolver = loadResolver();
  let calls = 0;
  let resolveRead;
  const resolver = createResolver({
    readSystemFontFamilies: () => {
      calls += 1;
      return new Promise((resolve) => { resolveRead = resolve; });
    },
    customFontLibrary: { get: () => null, getByFamily: () => null, findMatchingFile: () => null, setDirectory() {}, addFile: async () => null },
  });

  const firstAttempt = resolver.beginProjectLoadFontRead();
  const consumedPromise = resolver.consumeProjectLoadFontRead();
  assert.equal(consumedPromise, firstAttempt.promise);
  // 模拟文件选择器关闭后，进度阶段发生重复事件/重入。
  const repeatedAttempt = resolver.beginProjectLoadFontRead();
  assert.equal(repeatedAttempt, firstAttempt);
  assert.equal(resolver.consumeProjectLoadFontRead(), consumedPromise);
  assert.equal(calls, 1, '同一工程读取会话只能调用一次 queryLocalFonts');

  resolveRead({ source: 'system', families: [{ family: 'Microsoft YaHei' }] });
  await consumedPromise;
  assert.equal(resolver.finishProjectLoadFontRead(consumedPromise), true);
  const nextAttempt = resolver.beginProjectLoadFontRead();
  assert.notEqual(nextAttempt, firstAttempt, '工程字体检查完成后，下一次明确点击可以开始新读取');
  assert.equal(calls, 2);
  resolver.cancelProjectLoadFontRead();
});

test('取消文件选择后再次点击会启动新读取，较早的异步结果不会覆盖新目录', async () => {
  const createResolver = loadResolver();
  let calls = 0;
  const resolvers = [];
  const resolver = createResolver({
    readSystemFontFamilies: () => {
      calls += 1;
      return new Promise((resolve) => resolvers.push(resolve));
    },
    customFontLibrary: { get: () => null, getByFamily: () => null, findMatchingFile: () => null, setDirectory() {}, addFile: async () => null },
  });
  const applied = [];
  const first = resolver.beginProjectLoadFontRead((catalog) => applied.push(catalog.families[0]?.family));
  resolver.cancelProjectLoadFontRead();
  const second = resolver.beginProjectLoadFontRead((catalog) => applied.push(catalog.families[0]?.family));
  assert.equal(calls, 2, '第二次明确点击应重新请求一次，而不是复用已取消的请求');
  assert.equal(resolver.finishProjectLoadFontRead(first.promise), false, '旧请求不能结束并清除新会话');

  const firstConsumed = first.promise;
  const secondConsumed = resolver.consumeProjectLoadFontRead();
  resolvers[0]({ source: 'system', families: [{ family: 'OldFont' }] });
  await firstConsumed;
  assert.deepEqual(applied, [], '较早请求完成时不应覆盖新请求的字体目录');
  resolvers[1]({ source: 'system', families: [{ family: 'NewFont' }] });
  const catalog = await secondConsumed;
  assert.equal(catalog.families[0].family, 'NewFont');
  assert.deepEqual(applied, ['NewFont']);
  assert.equal(resolver.getSystemCatalog().families[0].family, 'NewFont');
  assert.equal(resolver.finishProjectLoadFontRead(secondConsumed), true);
});

test('系统字体读取返回 fallback 时，工程恢复重入仍复用结果而不重复请求', async () => {
  const createResolver = loadResolver();
  let calls = 0;
  const resolver = createResolver({
    readSystemFontFamilies: async () => {
      calls += 1;
      return { source: 'fallback', families: [{ family: 'Arial' }] };
    },
    customFontLibrary: { get: () => null, getByFamily: () => null, findMatchingFile: () => null, setDirectory() {}, addFile: async () => null },
  });
  resolver.beginProjectLoadFontRead();
  const firstRead = resolver.consumeProjectLoadFontRead();
  const catalog = await firstRead;
  assert.equal(catalog.source, 'fallback');
  assert.equal(resolver.consumeProjectLoadFontRead(), firstRead, '字体检查结束前 fallback 结果仍应保持在同一会话中');
  assert.equal(resolver.getSystemCatalog().families[0].family, 'Arial');
  assert.equal(resolver.finishProjectLoadFontRead(firstRead), true);
  assert.equal(resolver.consumeProjectLoadFontRead(), null, '会话结束后资源绑定重入不应再消费旧请求');
  assert.equal(calls, 1, 'fallback 也属于本次读取的有效结果，不得因此重试');
});

test('即使此前已读取过系统字体，新的工程读取阶段仍会重新发起一次读取', async () => {
  const createResolver = loadResolver();
  let calls = 0;
  const resolver = createResolver({
    readSystemFontFamilies: async () => {
      calls += 1;
      return { source: 'system', families: [{ family: 'NewlyInstalledFont' }] };
    },
    customFontLibrary: { get: () => null, getByFamily: () => null, findMatchingFile: () => null, setDirectory() {}, addFile: async () => null },
  });
  resolver.setSystemCatalog({ source: 'system', families: [{ family: 'OldCatalogFont' }] });
  const attempt = resolver.beginProjectLoadFontRead();
  assert.equal(calls, 1, '不能因为已有 system catalog 就跳过本次按钮点击');
  const catalog = await resolver.consumeProjectLoadFontRead();
  assert.equal(catalog.families[0].family, 'NewlyInstalledFont');
  assert.equal(typeof attempt.promise.then, 'function');
});
