// [DIY打包-DLL 静态测试] 用真实 NewDIYDLL 模板验证浏览器 PE 替换器可同时写入 JSON 与 PNG 包。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const zlib = require('node:zlib');

function loadPatcher() {
  const context = { window: {}, Uint8Array, TextEncoder, TextDecoder, Array, Math, Error, Object, String, RegExp, Set };
  vm.createContext(context);
  const source = fs.readFileSync(path.join(__dirname, '../src/editor/new-diy-dll-patcher.js'), 'utf8');
  vm.runInContext(source, context);
  return context.window.PvzBetaDIYMaker;
}

function readUntilNul(bytes) {
  const end = bytes.indexOf(0);
  return new TextDecoder().decode(end < 0 ? bytes : bytes.subarray(0, end));
}

function readEmbeddedTemplate() {
  const source = fs.readFileSync(path.join(__dirname, '../src/editor/new-diy-dll-template.js'), 'utf8');
  const block = source.match(/const GZIP_BASE64 = \[([\s\S]*?)\]\.join/);
  assert.ok(block, '未找到内嵌 DLL 的 GZIP_BASE64 数组');
  const base64 = [...block[1].matchAll(/"([A-Za-z0-9+/=]+)"/g)].map((match) => match[1]).join('');
  return zlib.gunzipSync(Buffer.from(base64, 'base64'));
}

function readTestTemplate() {
  return process.env.PVZ_DIY_TEMPLATE_DLL
    ? fs.readFileSync(process.env.PVZ_DIY_TEMPLATE_DLL)
    : readEmbeddedTemplate();
}

test('NewDIYDLL 将原生资源组登记视为可选能力，内嵌模板可解压为PE', () => {
  const root = path.resolve(__dirname, '..');
  const nativeSource = fs.readFileSync(path.join(root, 'NewDIYDLL/src/new_diy_dll.cpp'), 'utf8');
  const embeddedSource = fs.readFileSync(path.join(root, 'src/editor/new-diy-dll-template.js'), 'utf8');
  assert.match(nativeSource, /if \(g_registerNativeResourceGroup == nullptr\) return true;/);
  assert.doesNotMatch(nativeSource, /g_registerSceneImageProvider != nullptr && g_registerNativeResourceGroup != nullptr/);
  // 仅提取内嵌 DLL 的 Base64 数组；最后一个分段可能短于 32 个字符，不能遗漏。
  const base64Block = embeddedSource.match(/const GZIP_BASE64 = \[([\s\S]*?)\]\.join/);
  assert.ok(base64Block, '未找到内嵌 DLL 的 GZIP_BASE64 数组');
  const compressed = [...base64Block[1].matchAll(/"([A-Za-z0-9+/=]+)"/g)].map((match) => match[1]).join('');
  assert.ok(compressed.length > 0, '内嵌模板必须包含 gzip Base64');
  assert.equal(readEmbeddedTemplate().subarray(0, 2).toString('ascii'), 'MZ');
});

test('NewDIYDLL 写入 JSON 与 Image(ID) 贴图包后仍可由资源目录定位', () => {
  const api = loadPatcher();
  const template = readTestTemplate();
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
  const runtimeJson = JSON.stringify({ config: {}, IntroMain: { InitScenes: 'Page01' }, Scenes: { Page01: {} } });
  const output = new Uint8Array(api.patchNewDiyDllTemplate(template.buffer.slice(template.byteOffset, template.byteOffset + template.byteLength), {
    packageName: '测试包', author: '作者', version: 'v1.0.0', description: '简介',
    modId: 'com.test.package.xxx', runtimeJson, images: [{ id: 30000, data: png }], thumbnail: png,
  }));
  const jsonResource = api.findNewDiyDllResource(output, 10, 3);
  const imagesResource = api.findNewDiyDllResource(output, 10, 4);
  const thumbnailResource = api.findNewDiyDllResource(output, 10, 5);
  assert.equal(readUntilNul(output.subarray(jsonResource.offset, jsonResource.offset + jsonResource.size)), runtimeJson);
  const bundle = output.subarray(imagesResource.offset, imagesResource.offset + imagesResource.size);
  assert.equal(new TextDecoder().decode(bundle.subarray(0, 8)), 'PVZDIMG1');
  assert.equal(bundle[10], 1);
  assert.equal(bundle[12] | (bundle[13] << 8), 30000);
  const offset = bundle[14] | (bundle[15] << 8) | (bundle[16] << 16) | (bundle[17] << 24);
  const size = bundle[18] | (bundle[19] << 8) | (bundle[20] << 16) | (bundle[21] << 24);
  assert.deepEqual([...bundle.subarray(offset, offset + size)], [...png]);
  assert.deepEqual([...output.subarray(thumbnailResource.offset, thumbnailResource.offset + thumbnailResource.size)], [...png]);
  // 动态资源必须落在模板最后一个节，保持 PE 节表按 RVA 升序；否则 Windows 会拒绝装载。
  const sections = jsonResource.pe.sections;
  assert.equal(sections.at(-1).name, '.pvrsc');
  assert.ok(sections.every((section, index) => index === 0 || sections[index - 1].virtualAddress <= section.virtualAddress));
});

test('NewDIYDLL 模板不保留固定大资源槽，导出大小随实际内容增长', () => {
  const api = loadPatcher();
  const template = readTestTemplate();
  const smallJson = JSON.stringify({ config: {}, Scenes: {} });
  const output = new Uint8Array(api.patchNewDiyDllTemplate(template.buffer.slice(template.byteOffset, template.byteOffset + template.byteLength), {
    packageName: '动态包', author: '作者', version: '', description: '',
    modId: 'com.test.dynamic', runtimeJson: smallJson, images: [],
  }));
  // 模板本身仅保留资源树；以前的 4 MB 图片空槽不能重新出现。
  assert.ok(template.byteLength < 100 * 1024);
  assert.ok(output.byteLength < 100 * 1024);
  const manifest = api.findNewDiyDllResource(output, 'PVZMOD_INFO', 1);
  assert.match(readUntilNul(output.subarray(manifest.offset, manifest.offset + manifest.size)), /ModID=com\.test\.dynamic/);
});
