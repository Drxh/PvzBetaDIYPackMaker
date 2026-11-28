// [DIY测试-βdiy预留校验] 验证已确认的 DWORD 范围：出怪开关不大于 0x64，其余指定开关仅允许 0/1。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sandbox = { window: {}, ArrayBuffer, Uint8Array, DataView };
vm.runInNewContext(
  fs.readFileSync(path.join(__dirname, '..', 'src', 'validation', 'beta-diy-file-validator.js'), 'utf8'),
  sandbox,
  { filename: 'beta-diy-file-validator.js' },
);

const api = sandbox.window.PvzBetaDIYMaker;
const validate = api.validateBetaDiyBytes;

assert.equal(api.diyAddressToFileOffset(0x700200), 0x700);
assert.equal(api.diyAddressToFileOffset(0x700238), 0x738);
assert.equal(api.diyAddressToFileOffset(0x7B40FC), 0xFC);
assert.equal(api.diyAddressToFileOffset(0x7B410E), 0x10E);

const accepted = new Uint8Array(0x20000);
new DataView(accepted.buffer).setUint32(0, 0x64, true);
new DataView(accepted.buffer).setUint32(0x700, 1, true);
new DataView(accepted.buffer).setUint32(0x10E, 1, true);
assert.equal(validate(accepted).valid, true, '出怪 DWORD 不大于 0x64、其余开关为 0/1 时应通过');

const badSpawnValue = new Uint8Array(0x20000);
new DataView(badSpawnValue.buffer).setUint32(0, 0x65, true);
const spawnResult = validate(badSpawnValue);
assert.equal(spawnResult.valid, false);
assert.equal(spawnResult.detail.address, 0x7B4000);
assert.equal(spawnResult.detail.fileOffset, 0);
assert.equal(spawnResult.detail.value, 0x65);

const badPlantSwitch = new Uint8Array(0x20000);
new DataView(badPlantSwitch.buffer).setUint32(0x700, 2, true);
const plantResult = validate(badPlantSwitch);
assert.equal(plantResult.valid, false);
assert.equal(plantResult.detail.address, 0x700200);
assert.equal(plantResult.detail.fileOffset, 0x700);
assert.equal(plantResult.detail.value, 2);

const badLevelSwitch = new Uint8Array(0x20000);
new DataView(badLevelSwitch.buffer).setUint32(0x102, 3, true);
const levelResult = validate(badLevelSwitch);
assert.equal(levelResult.valid, false);
assert.equal(levelResult.detail.address, 0x7B4102);
assert.equal(levelResult.detail.fileOffset, 0x102);
assert.equal(levelResult.detail.value, 3);

assert.equal(validate(new Uint8Array(0x10)).valid, true, '短文件缺失尾部按 00 处理');
assert.equal(validate(new Uint8Array(0x20001)).valid, false, '超过 0x20000 必须拒绝');

console.log('beta-diy-file-validator: all static tests passed');
