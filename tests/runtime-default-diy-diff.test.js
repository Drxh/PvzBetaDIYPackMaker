// [DIY导出-默认关卡差异测试] 验证导出只保留相对 PvzBetaHook NormalDIY 的变更字节，不携带完整文件。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadDiffApi() {
  const context = { window: {}, Uint8Array, ArrayBuffer, Object, Array, Number, Math, Error };
  context.window.PvzBetaDIYMaker = {};
  const source = fs.readFileSync(path.resolve(__dirname, '../src/editor/runtime-default-diy-diff.js'), 'utf8');
  vm.runInNewContext(source, context, { filename: 'runtime-default-diy-diff.js' });
  return context.window.PvzBetaDIYMaker;
}

test('默认 NormalDIY 不生成差异段', () => {
  const api = loadDiffApi();
  assert.equal(JSON.stringify(api.createNormalDiyDifferencePatches(api.createNormalDiyBytes())), JSON.stringify([]));
});

test('相邻变化字节合并成单个差异段，短文件尾部按零比较', () => {
  const api = loadDiffApi();
  const bytes = api.createNormalDiyBytes();
  bytes[100] = 0x11;
  bytes[101] = 0x22;
  bytes[102] = 0x33;
  assert.equal(JSON.stringify(api.createNormalDiyDifferencePatches(bytes).slice(0, 1)), JSON.stringify([{ offset: 100, bytes: [17, 34, 51] }]));
  // 空文件会把默认基线中的非零字节显式清为 0，而不是偷塞完整 NormalDIY。
  const patches = api.createNormalDiyDifferencePatches(new Uint8Array());
  assert.equal(patches.some((patch) => patch.offset === 140 && patch.bytes[0] === 0), true);
});
