const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');
const styles = fs.readFileSync(path.resolve(__dirname, '../styles.css'), 'utf8');

test('禁用条件只对按钮节点显示，且属性栏样式不得覆盖 hidden', () => {
  assert.match(app, /const isButton = node\?\.type === '按钮';/);
  assert.match(app, /disabledConditionField\.hidden = !isButton/);
  assert.match(styles, /\.property-group label\[hidden\], \.property-group button\[hidden\] \{ display: none !important; \}/);
});
