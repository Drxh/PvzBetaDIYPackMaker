// [DIY新增-字体控件多文件导入回归测试] 验证普通用户只看到字体文件多选入口，目录选择仍仅供工程字体修复流程使用。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

// [DIY测试-普通用户字体控件入口] HTML 注释中的旧按钮不计入活动界面。
const activeHtml = html.replace(/<!--[\s\S]*?-->/g, '');

test('字体控件不再显示加载字体目录按钮', () => {
  assert.match(activeHtml, /id="loadCustomFont"/);
  assert.doesNotMatch(activeHtml, /id="loadCustomFontDirectory"/);
  assert.match(activeHtml, /加载字体文件（可多选）/);
});

test('字体文件选择器允许一次选择多个文件', () => {
  const input = activeHtml.match(/<input\b(?=[^>]*\bid="customFontInput")([^>]*)>/i);
  assert.ok(input, '应存在 customFontInput');
  assert.match(input[1], /\bmultiple\b/i);
  assert.match(input[1], /\.ttf/);
  assert.match(input[1], /\.otf/);
  assert.match(input[1], /\.woff2?/);
});

test('批量加载按顺序处理 FileList 中的每个字体文件', () => {
  assert.match(app, /async function loadCustomFontFiles\(files, target = 'text'\)/);
  assert.match(app, /const list = Array\.from\(files \|\| \[\]\)/);
  assert.match(app, /for \(let index = 0; index < list\.length; index \+= 1\)/);
  assert.match(app, /await customFontLibrary\.addFile\(file\)/);
  assert.match(app, /failedFiles\.push\(file\.name/);
});

test('文件选择 change 事件传入整个 FileList，不再只取第一项', () => {
  assert.match(app, /const files = elements\.customFontInput\.files;\s*if \(files\?\.length\) void loadCustomFontFiles\(files, pendingCustomFontTarget\);/);
  assert.doesNotMatch(app, /const\s*\[file\]\s*=\s*elements\.customFontInput\.files/);
});

test('工程缺失字体修复仍保留独立目录选择能力', () => {
  assert.match(activeHtml, /id="customFontDirectoryInput"[^>]*webkitdirectory[^>]*multiple/);
  assert.match(app, /if \(pendingProjectFontLoad\) void resolveProjectFontsFromDirectory\(files\)/);
});


test('批量导入中单个字体失败不会阻断其他文件', async () => {
  const startMarker = `async function loadCustomFontFiles(files, target = 'text') {`;
  const endMarker = '\nasync function loadCustomFontDirectory(files)';
  const start = app.indexOf(startMarker);
  const end = app.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, '应能定位完整的批量导入函数');

  const attempted = [];
  const loaded = [];
  const appended = [];
  const trigger = { disabled: false, textContent: '加载字体文件', title: '' };
  const context = {
    elements: { loadCustomFont: trigger },
    customFontLibrary: {
      async addFile(file) {
        attempted.push(file.name);
        if (file.fail) throw new Error('invalid font');
        const font = { id: file.name, name: file.name, family: `Family-${file.name}` };
        loaded.push(font);
        return font;
      },
      list() { return loaded; },
    },
    appendCustomFontOption(font, options) { appended.push({ font, options }); },
    projectFontResolver: { getSystemCatalog() { return { families: [] }; } },
  };
  vm.runInNewContext(`${app.slice(start, end)}\nglobalThis.__loadCustomFontFiles = loadCustomFontFiles;`, context);

  await context.__loadCustomFontFiles([
    { name: 'first.ttf' },
    { name: 'broken.otf', fail: true },
    { name: 'last.woff2' },
  ], 'text');

  assert.deepEqual(attempted, ['first.ttf', 'broken.otf', 'last.woff2']);
  assert.deepEqual(appended.map((entry) => entry.font.name), ['first.ttf', 'last.woff2']);
  assert.equal(trigger.disabled, false);
  assert.equal(trigger.textContent, '已加载 2');
  assert.match(trigger.title, /1 个文件失败/);
});
