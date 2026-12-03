// [DIY预留-关卡文件读取测试] 当前只识别文件名，不推断或验证关卡 JSON。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'src/editor/level-panel-controller.js'), 'utf8');
const context = vm.createContext({ window: {} });
vm.runInContext(source, context);
const { summarizeLevelFile, normalizeLevelSnapshot, normalizeDiyPatches, isSupportedLevelFileName, validateLevelFile, parseVictoryVariableReference } = context.window.PvzBetaDIYMaker;

test('关卡文件使用去掉扩展名后的文件名作为临时关卡名称', () => {
  const result = summarizeLevelFile([{ name: '测试关卡.βdiy' }]);
  assert.deepEqual({ ...result }, { isValid: true, name: '测试关卡', fileName: '测试关卡.βdiy' });
});

test('空文件列表不会被添加为关卡', () => {
  const empty = summarizeLevelFile([]);
  assert.equal(empty.isValid, false);
});

test('关卡历史快照只保留可显示的会话条目', () => {
  const result = normalizeLevelSnapshot({
    levels: [
      { id: 'level-2', name: '关卡二', fileName: '关卡二.βdiy' },
      { id: '', name: '无效关卡', fileName: 'bad.βdiy' },
    ],
  });
  assert.deepEqual(JSON.parse(JSON.stringify(result)), [{
    id: 'level-2',
    name: '关卡二',
    fileName: '关卡二.βdiy',
    registrationId: 'LeveL_1',
    victoryActions: [],
  }]);
});

test('旧工程会补齐滚动的 LeveL 编号，重复或无效编号不会进入运行时', () => {
  const result = normalizeLevelSnapshot({
    levels: [
      { id: 'level-2', name: '旧关卡', registrationId: '' },
      { id: 'level-3', name: '已有编号', registrationId: 'LeveL_5' },
      { id: 'level-4', name: '重复编号', registrationId: 'LeveL_5' },
    ],
  });
  assert.deepEqual(JSON.parse(JSON.stringify(result.map((entry) => entry.registrationId))), ['LeveL_1', 'LeveL_5', 'LeveL_6']);
});

test('关卡快照只保留设置变量类型的胜利后变量设置', () => {
  const result = normalizeLevelSnapshot({
    levels: [{
      id: 'level-3', name: '关卡三', fileName: '关卡三.βdiy',
      registrationId: 'LeveL_3',
      victoryActions: [
        { id: 'victory-1', type: '设置变量', variable: { scope: 'Save', id: 'score' }, value: '6' },
        { id: 'victory-2', type: '设置场景', value: 'Page01' },
      ],
    }],
  });
  assert.deepEqual(JSON.parse(JSON.stringify(result[0].victoryActions)), [{
    id: 'victory-1', type: '设置变量', variable: { scope: 'Save', id: 'score' }, value: '6',
  }]);
});

test('关卡快照保存相对默认 DIY 的差异段，而不保存完整文件字节', () => {
  const result = normalizeLevelSnapshot({
    levels: [{
      id: 'level-4', name: '差异关卡', fileName: '差异关卡.βdiy',
      registrationId: 'LeveL_4',
      diyPatches: [{ offset: 140, bytes: [1, 2, 3] }],
    }],
  });
  assert.deepEqual(JSON.parse(JSON.stringify(result[0].diyPatches)), [{ offset: 140, bytes: [1, 2, 3] }]);
  assert.deepEqual(JSON.parse(JSON.stringify(normalizeDiyPatches([{ offset: -1, bytes: [1] }]))), []);
});

test('浏览器关卡读取拒绝 txt，即使拖入时绕过了文件选择器的 accept 属性', async () => {
  assert.equal(isSupportedLevelFileName('说明.txt'), false);
  const result = await validateLevelFile([{ name: '说明.txt', arrayBuffer: async () => new ArrayBuffer(0) }], async () => ({ valid: true }));
  assert.equal(result.isValid, false);
  assert.match(result.message, /仅支持/);
});

test('浏览器关卡读取对 .βdiy 同时执行已确认的字节校验', async () => {
  let validated = false;
  const result = await validateLevelFile([{ name: '测试关卡.βdiy', arrayBuffer: async () => new ArrayBuffer(0) }], async () => {
    validated = true;
    return { valid: false, message: '出怪开关存在大于 0x64 的 int 值' };
  });
  assert.equal(validated, true);
  assert.equal(result.isValid, false);
  assert.match(result.message, /出怪开关/);
});

// [DIY回归测试-关卡胜利变量引用] 覆盖包含冒号的变量 ID，防止下拉选择后引用丢失。
test('关卡胜利变量引用按第一个冒号拆分，保留包含冒号的变量 ID', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(parseVictoryVariableReference('Save:variable:1'))), { scope: 'Save', id: 'variable:1' });
  assert.deepEqual(JSON.parse(JSON.stringify(parseVictoryVariableReference('Config:variable:28:sub'))), { scope: 'Config', id: 'variable:28:sub' });
  assert.equal(parseVictoryVariableReference(''), null);
  assert.equal(parseVictoryVariableReference(':variable:1'), null);
  assert.equal(parseVictoryVariableReference('Save:'), null);
});
