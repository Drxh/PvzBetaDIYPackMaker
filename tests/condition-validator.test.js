// [DIY新增-条件编译校验静态测试] 使用现有变量库的 Save/Data/Config 类型结构验证词法、语法、类型与错误偏移。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const sandbox = { window: {} };
vm.runInNewContext(
  fs.readFileSync(path.join(__dirname, '..', 'src', 'editor', 'condition-validator.js'), 'utf8'),
  sandbox,
  { filename: 'condition-validator.js' },
);

const validate = sandbox.window.PvzBetaDIYMaker.validateConditionExpression;
const variableGroups = [
  {
    scope: 'Save',
    entries: [
      { name: 'A', type: 'int' },
      { name: 'B', type: 'bool' },
      { name: 'enabled', type: 'bool' },
      { name: 'Zero', type: 'float' },
    ],
  },
  {
    scope: 'Data',
    entries: [
      { name: 'count', type: 'int' },
      { name: 'score', type: 'int' },
    ],
  },
  {
    scope: 'Config',
    entries: [
      { name: 'speed', type: 'float' },
      { name: 'caption', type: 'string' },
      { name: 'fixedText', type: 'const' },
    ],
  },
];

function expectValid(expression, expectedType) {
  const result = validate(expression, variableGroups);
  assert.equal(result.valid, true, `${expression}: ${result.message}`);
  assert.equal(result.message, '条件语法正确');
  assert.equal(result.errorOffset, null);
  assert.equal(result.type, expectedType);
  return result;
}

function expectInvalid(expression, messagePart) {
  const result = validate(expression, variableGroups);
  assert.equal(result.valid, false, `${expression} should be rejected`);
  assert.match(result.message, messagePart);
  assert.equal(Number.isInteger(result.errorOffset), true, 'errorOffset should be a zero-based integer');
  assert.equal(result.type, null);
  return result;
}

// [DIY测试-用户指定有效表达式] 验证逻辑、算术、比较、Config 浮点数与一元运算。
expectValid('Save.A && Save.B', 'bool');
expectValid('(Save.A + Data.count) > 5', 'bool');
expectValid('Config.speed >= 1.5', 'bool');
expectValid('!Save.enabled || Data.score == 0', 'bool');

// [DIY测试-变量大小写规则] 只允许前缀大小写不敏感，变量名本身必须精确匹配。
expectValid('sAvE.A', 'number');
expectInvalid('save.a', /不存在于当前变量库/);
expectInvalid('Save.Missing', /不存在于当前变量库/);

// [DIY测试-变量类型规则] string/const 不可引用，bool 不可参与算术或大小比较。
expectInvalid('Save.enabled + 1', /算术运算符 \+ 两侧必须是数值/);
expectInvalid('Save.enabled > 0', /只要包含 bool，就只能使用 == 或 !=/);
expectInvalid('Config.caption == true', /string，不能用于条件表达式/);
expectInvalid('Config.fixedText != false', /const，不能用于条件表达式/);
expectValid('Save.enabled == 1', 'bool');
expectValid('!0', 'bool');
expectValid('1', 'number');

// [DIY测试-运算边界] 常量除零、静态溢出、链式比较和不支持的运算符必须拒绝。
const divideByZero = expectInvalid('1 / 0', /除数为 0/);
assert.equal(divideByZero.errorOffset, 2, 'division error should point to /');
expectInvalid('1 / (2 - 2)', /除数为 0/);
const hugeFinite = '9'.repeat(200);
expectInvalid(`${hugeFinite} * ${hugeFinite}`, /结果不是有限数字/);
const chainedComparison = expectInvalid('1 < 2 < 3', /一次比较只能使用一个比较运算符/);
assert.equal(chainedComparison.errorOffset, 6, 'chained comparison should point to the second comparator');
const strictEquality = expectInvalid('Save.A === true', /不支持 ===/);
assert.equal(strictEquality.errorOffset, 7, '=== error should point to the unsupported operator');
expectInvalid('1 & 2', /不支持单独的 &/);
expectInvalid('1 | 2', /不支持单独的 \|/);
expectInvalid('TRUE', /必须使用小写 true 或 false/);
expectInvalid('"hello"', /不支持字符串或引号文本/);

// [DIY测试-结构错误] 空表达式、括号不匹配、缺少操作数和尾随内容均应定位错误。
expectInvalid('', /不能为空/);
expectInvalid('   ', /不能为空/);
const missingRightParen = expectInvalid('(Save.A > 0', /缺少右括号/);
assert.equal(missingRightParen.errorOffset, '(Save.A > 0'.length, 'missing right parenthesis should point to end of input');
expectInvalid('Save.A > 0)', /多余的右括号/);
expectInvalid('Save.A &&', /缺少操作数/);
expectInvalid('Save.A Save.B', /多余内容/);

console.log('condition-validator: all static tests passed');
