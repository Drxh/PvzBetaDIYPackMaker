// [DIY导出-DLL 配置测试] 覆盖元数据限制、稳定包标识符与 80×70 图标的实际 20KB 压缩兜底。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.resolve(__dirname, '../src/editor/dll-export-menu-controller.js'), 'utf8');
const browserWindow = {};
vm.runInNewContext(source, vm.createContext({
  window: browserWindow,
  Uint8Array,
  Uint32Array,
  Array,
  Blob,
  Response,
  CompressionStream,
  TextEncoder,
  Math,
  Number,
  String,
  Object,
  RegExp,
  Map,
  Error,
}));

const api = browserWindow.PvzBetaDIYMaker;

test('导出 DLL 元数据按中文等效长度限制，并生成可编辑的时间 ID 包标识符', () => {
  assert.equal(api.measureDllExportMetaLength('测试Pack'), 8);
  const generated = api.generateDllExportPackageIdentifier('pack', 1735689600000);
  assert.match(generated, /^com\.pack\.[a-z0-9]{6}$/);
  assert.notEqual(generated, api.generateDllExportPackageIdentifier('pack', 1735689601000));
  assert.equal(JSON.stringify(api.parseDllExportPackageIdentifier('com.pack.abc123')), JSON.stringify({ middle: 'pack', suffix: 'abc123' }));
  assert.equal(api.parseDllExportPackageIdentifier('com.old.xxx'), null);
  assert.equal(api.ensureDllExportPackageIdentifier('com.old.xxx').startsWith('com..'), true);
  assert.equal(api.validateDllExportPackageIdentifierParts('', 'abc123'), '');
  assert.match(api.validateDllExportPackageIdentifierParts('中文', 'abc123'), /中间名/);
  assert.match(api.validateDllExportPackageIdentifierParts('pack', 'short'), /6 位/);
});

test('80×70 图标超过 20KB 时会编码为不超过 20KB 的调色板 PNG', async () => {
  const opaquePixels = new Uint8ClampedArray(80 * 70 * 4);
  for (let offset = 0; offset < opaquePixels.length; offset += 4) {
    opaquePixels[offset] = (offset / 4) % 256;
    opaquePixels[offset + 1] = (offset / 7) % 256;
    opaquePixels[offset + 2] = (offset / 13) % 256;
    opaquePixels[offset + 3] = 255;
  }
  const fakeCanvas = {
    toBlob(callback) { callback(new Blob([new Uint8Array(21 * 1024)])); },
    getContext() { return { getImageData: () => ({ data: opaquePixels, width: 80, height: 70 }) }; },
  };
  const result = await api.compressDllExportIconCanvas(fakeCanvas);
  assert.equal(result.compressed, true);
  assert.ok(result.blob.size <= 20 * 1024);
  assert.deepEqual(Array.from(new Uint8Array(await result.blob.slice(0, 8).arrayBuffer())), [137, 80, 78, 71, 13, 10, 26, 10]);
});

test('导出 DLL 菜单已经接入工具栏，并包含实际图标选择、裁剪和 20KB 校验', () => {
  const root = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(html, /id="dllExportDialog"/);
  assert.match(html, /id="dllExportIconCanvas" width="80" height="70"/);
  assert.match(html, /id="dllExportForceBakeNativeImages"[^>]*type="checkbox"/);
  assert.match(html, /id="dllExportPackageMiddle"/);
  assert.match(html, /id="dllExportPackageSuffix"[^>]*maxlength="6"[^>]*disabled/);
  assert.match(html, /id="projectSettingsPackageIdLock"/);
  assert.match(html, /此处是 mod 唯一标识 ID/);
  assert.match(html, /id="chooseDllExportIcon"/);
  assert.doesNotMatch(html, /id="dllExportIconHint"/);
  assert.match(html, /dll-export-menu-controller\.js/);
  assert.match(app, /createDllExportMenuController/);
  assert.match(app, /exportRuntimePackage\.addEventListener\('click', \(\) => dllExportMenuController\.open\(\)\)/);
  assert.match(source, /async function compressIconCanvas/);
  assert.match(source, /async function encodePalettePng/);
  assert.match(source, /palettePng\.size <= ICON_LIMIT_BYTES/);
  assert.match(html, /强制烘焙贴图/);
  assert.match(source, /forceBakeNativeImages/);
  assert.match(source, /loadIconSource\(String\(projectInfo\.iconDataUrl \?\? ''\)\.trim\(\)\)/);
  assert.match(source, /loadIconSource\(fileUrl, \{ revokeOnReset: true, reset: false \}\)/);
  assert.match(source, /downloadDll\(result, `\$\{modId\}\.dll`\)/);
  assert.doesNotMatch(source, /已导出 DLL|图标已压缩|showMessage/);
  assert.doesNotMatch(source, /showSaveFilePicker/);
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(css, /\.dll-export-dialog \{[^}]*overflow: hidden/);
  assert.match(css, /\.dll-export-icon-preview \{[^}]*width: 160px[^}]*height: 140px/);
  assert.match(css, /@media \(max-height: 700px\) \{ \.dll-export-dialog \{ overflow-y: auto/);
});
