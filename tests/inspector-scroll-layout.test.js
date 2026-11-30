const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const styles = fs.readFileSync(path.resolve(__dirname, '../styles.css'), 'utf8');

test('右侧页签固定，属性和历史内容使用独立滚动区', () => {
  assert.match(styles, /\.properties-pane \{ display: flex;[\s\S]*?overflow: hidden;/);
  assert.match(styles, /\.properties-pane > \.panel-heading \{ flex: 0 0 52px; \}/);
  assert.match(styles, /\.properties-pane > #propertyEditorContent, \.properties-pane > #projectHistoryContent \{ min-height: 0; flex: 1 1 auto; overflow: auto; \}/);
});
