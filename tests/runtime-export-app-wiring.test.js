// [DIY导出-接线测试] 防止导出入口把会话内读取的关卡字节 Map 传成未声明变量，导致导出在计划生成前失败。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

test('资源包导出优先使用工程内已保存差异，仅为旧关卡读取会话文件字节', () => {
  const app = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');
  assert.match(app, /filter\(\(level\) => !Array\.isArray\(level\.diyPatches\)\)/);
  assert.match(app, /const levelBytesById = new Map\(await Promise\.all/);
  assert.match(app, /levelDiyBytesById:\s*levelBytesById/);
});
