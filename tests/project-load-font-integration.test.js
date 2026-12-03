const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function sourceBetween(startMarker, endMarker, source = appSource) {
  const start = source.indexOf(startMarker);
  assert.ok(start >= 0, `找不到源码标记：${startMarker}`);
  const end = source.indexOf(endMarker, start);
  assert.ok(end > start, `找不到结束标记：${endMarker}`);
  return source.slice(start, end);
}

test('每次网页打开先显示工程主页，并将系统字体读取作为主页上的启动门禁', () => {
  assert.match(htmlSource, /<dialog[^>]+id="systemFontStartupDialog"/);
  assert.match(htmlSource, /id="readSystemFontsOnStartup"/);
  assert.match(appSource, /systemFontStartupController\.open\(\)/);
  assert.match(appSource, /onContinue: \(\) => \{ void restoreSavedResourceBinding\(\); \}/);
  assert.match(appSource, /void projectHomeController\.open\(\);\s*systemFontStartupController\.open\(\);/);
  const startupTail = appSource.slice(appSource.lastIndexOf('updateCanvasWorkspaceWidth();')).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(startupTail, /systemFontStartupController\.open\(\)/);
  assert.match(startupTail, /void projectHomeController\.open\(\);/);
  assert.doesNotMatch(startupTail, /void restoreSavedResourceBinding\(\);/);
});

test('页面启动控制器在系统字体目录 API 之前加载且 app.js 最后加载', () => {
  const catalogIndex = htmlSource.indexOf('src/resources/system-font-catalog.js');
  const controllerIndex = htmlSource.indexOf('src/resources/system-font-startup-controller.js');
  const appIndex = htmlSource.lastIndexOf('src="app.js?v=');
  assert.ok(catalogIndex >= 0);
  assert.ok(controllerIndex > catalogIndex);
  assert.ok(appIndex > controllerIndex);
});

test('读取工程按钮与文件选择 change 均不再调用系统字体读取', () => {
  const attachStart = appSource.indexOf('function attachProjectFileEvents()');
  assert.ok(attachStart >= 0);
  const activeMarker = appSource.indexOf('// [DIY工程文件-读取按钮只打开文件选择器] 系统字体已在网页启动门禁中读取', attachStart);
  const activeStart = appSource.indexOf("elements.openProject.addEventListener('click'", activeMarker);
  const activeEnd = appSource.indexOf('  const cancelProjectFontLoad', activeStart);
  assert.ok(activeStart >= 0 && activeEnd > activeStart);
  const activeHandlers = appSource.slice(activeStart, activeEnd).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(activeHandlers, /openProjectPicker\(\)/);
  assert.match(activeHandlers, /requestProjectLoad\(file\)/);
  assert.doesNotMatch(activeHandlers, /beginProjectLoadFontRead|readSystemFontFamilies|queryLocalFonts|projectLoadFontReadSessionActive/);
});

test('工程读取只复用页面启动后缓存的字体目录，不触发第二次读取', () => {
  const requestLoad = sourceBetween(
    '// [DIY调整-工程读取复用页面字体目录]',
    '\nfunction continueProjectLoadAfterFontCheck',
  );
  assert.match(requestLoad, /projectFontResolver\.getSystemCatalog\(\)/);
  assert.match(requestLoad, /projectFontResolver\.findMissing\(project, fontReferences\)/);
  assert.doesNotMatch(requestLoad, /beginProjectLoadFontRead\s*\(|consumeProjectLoadFontRead\s*\(|finishProjectLoadFontRead\s*\(|readSystemFontFamilies\s*\(|queryLocalFonts\s*\(/);
});

test('页面启动字体控制器将系统字体 API 调用直接放在用户 click 处理器中', () => {
  const source = fs.readFileSync(path.join(root, 'src/resources/system-font-startup-controller.js'), 'utf8');
  const activeMarker = source.indexOf('// [DIY调整-启动系统字体必须成功]');
  const handlerStart = source.indexOf('function handleTriggerClick()', activeMarker);
  const handlerEnd = source.indexOf('\n    // [DIY新增-系统字体读取失败可重试]', handlerStart);
  assert.ok(activeMarker >= 0 && handlerStart > activeMarker && handlerEnd > handlerStart);
  const handler = source.slice(handlerStart, handlerEnd).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const apiCall = handler.indexOf('readSystemFontFamilies()');
  const firstAwait = handler.indexOf('await ');
  assert.ok(apiCall >= 0);
  assert.ok(firstAwait === -1 || firstAwait > apiCall, '系统字体读取必须先在 click 调用栈中同步发起');
  assert.match(handler, /catalog\?\.source !== 'system'/);
  assert.match(handler, /families\.length === 0/);
  assert.match(handler, /resetForRetry\(\)/);
  assert.doesNotMatch(handler, /fallbackCatalog/);
  assert.match(handler, /continueToEditor\(\)/, '只有通过前面的 system 目录校验后才允许进入编辑器');
  assert.match(source, /trigger\?\.addEventListener\('click', handleTriggerClick\)/);
  assert.match(source, /dialog\?\.addEventListener\('cancel'/);
});
