// [DIY新增-贴图方向键微移] 静态保护：方向键必须在通用历史监听器之前被消费，
// 并同时覆盖画布贴图与按钮贴图子控件，不能影响表单输入。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

test('画布贴图方向键每次按键微移 1px，并写入明确历史', () => {
  assert.match(source, /case 'ArrowLeft': return \{ x: -1, y: 0 \}/);
  assert.match(source, /case 'ArrowRight': return \{ x: 1, y: 0 \}/);
  assert.match(source, /case 'ArrowUp': return \{ x: 0, y: -1 \}/);
  assert.match(source, /case 'ArrowDown': return \{ x: 0, y: 1 \}/);
  assert.match(source, /node\.type !== '图片' \|\| node\.locked/);
  assert.match(source, /historyLabel: `移动贴图 \$\{node\.name\}`/);
});

test('按钮贴图子控件方向键微移不穿透到工程历史或输入框', () => {
  assert.match(source, /function nudgeSelectedButtonChildImage\(offset\)/);
  assert.match(source, /child\.type !== '贴图' \|\| child\.locked/);
  assert.match(source, /buttonChildLayerManager\.setGeometry\(child\.id, \{/);
  assert.match(source, /isKeyboardNudgeInputTarget\(event\.target\)/);
  assert.match(source, /event\.stopImmediatePropagation\(\)/);
  assert.ok(source.indexOf('nudgeSelectedImageWithArrowKey(event)') < source.indexOf('historyEventController.bind()'));
});
