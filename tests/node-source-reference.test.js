const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');

test('属性栏为按钮、文字、形状、自定义和原生贴图提供来源定位', () => {
  for (const kind of ['button', 'text', 'shape', 'custom', 'native']) {
    assert.match(app, new RegExp(`kind: '${kind}'`));
  }
  assert.match(app, /function revealSelectedNodeSource\(\)/);
  assert.match(app, /function focusResourceSource\(selector, id\)/);
  assert.match(app, /reference\.kind === 'text'\) \{/);
  assert.match(app, /reference\.kind === 'shape'\) \{/);
  assert.match(app, /reference\.kind === 'custom'\) \{/);
  assert.match(app, /reference\.kind === 'native'\) \{/);
  assert.match(app, /focusResourceSource\('\[data-resource-id\]', reference\.id\)/);
  assert.match(app, /replace\(\/\^IMAGE_\//);
});
