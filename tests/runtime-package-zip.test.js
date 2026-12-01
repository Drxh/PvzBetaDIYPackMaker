// [DIY导出-静态测试] 验证资源包 ZIP 的条目边界；不创建下载、不启动浏览器。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadZipBuilder() {
  const context = { window: {}, TextEncoder, Uint8Array, Blob, Error };
  context.window.PvzBetaDIYMaker = {};
  const source = fs.readFileSync(path.resolve(__dirname, '../src/editor/runtime-package-zip.js'), 'utf8');
  vm.runInNewContext(source, context, { filename: 'runtime-package-zip.js' });
  return context.window.PvzBetaDIYMaker.buildRuntimePackageZip;
}

test('资源包 ZIP 包含标准本地头、中央目录和 JSON/PNG 条目', async () => {
  const buildRuntimePackageZip = loadZipBuilder();
  const archive = await buildRuntimePackageZip([
    { name: 'intro.json', data: '{"config":{}}' },
    { name: 'images/30000.png', data: new Uint8Array([137, 80, 78, 71]) },
  ]);
  const bytes = new Uint8Array(await archive.arrayBuffer());
  const text = new TextDecoder().decode(bytes);
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);
  assert.ok(text.includes('intro.json'));
  assert.ok(text.includes('images/30000.png'));
  assert.ok(bytes.some((value, index) => value === 0x50 && bytes[index + 1] === 0x4b && bytes[index + 2] === 0x05 && bytes[index + 3] === 0x06));
});

test('资源包拒绝路径穿越条目，不能写出包外文件', async () => {
  const buildRuntimePackageZip = loadZipBuilder();
  await assert.rejects(() => buildRuntimePackageZip([{ name: '../outside.json', data: '{}' }]), /名称无效/);
});
