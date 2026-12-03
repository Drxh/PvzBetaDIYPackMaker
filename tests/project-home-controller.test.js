// [DIY工程主页-静态回归] 最近工程只由 FileSystemHandle 读取；失效条目必须从本地列表移除。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src/editor/project-home-controller.js'), 'utf8');
const store = fs.readFileSync(path.join(root, 'src/resources/project-recent-store.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('欢迎页在资源准备完成后打开，提供新建、读取与最近工程列表', () => {
  assert.match(html, /id="projectHome"/);
  assert.match(html, /id="projectHomeNew"/);
  assert.match(html, /id="projectHomeOpen"/);
  assert.match(html, /id="projectHomeRecentList"/);
  assert.match(app, /onContinue: \(\) => \{ void restoreSavedResourceBinding\(\); \}/);
  assert.match(app, /void projectHomeController\.open\(\);\s*systemFontStartupController\.open\(\);/);
});

test('最近工程由 IndexedDB 与 %TEMP% 本地桥共同保存，点击失效文件会自动删除记录', () => {
  assert.match(store, /const storeName = 'recent-projects'/);
  assert.match(store, /cachedDocument/);
  assert.match(store, /projectDocument = null/);
  assert.match(store, /async function requestPersistentStorage\(\)/);
  assert.match(store, /navigator\.storage\?\.persist/);
  assert.match(store, /const externalStoreUrl = 'http:\/\/127\.0\.0\.1:31283\/projects'/);
  assert.match(store, /async function requestExternalStore\(method, document = null\)/);
  assert.match(store, /cachedDocument: projectDocument/);
  assert.match(store, /externalEntries\.slice\(0, 20\)/);
  assert.match(app, /await entry\.handle\.getFile\(\)/);
  assert.match(source, /await removeRecentProject\?\.\(entry\.id\)/);
  assert.match(app, /pendingProjectFileHandle = entry\.handle/);
  assert.match(source, /await entry\.handle\?\.getFile\?\.\(\)/);
  assert.match(source, /!entry\.handle && entry\.cachedDocument/);
  assert.match(app, /projectHomeController\.close\(\);[\s\S]*?updateProjectLoadProgress\(100/);
  assert.match(app, /const cachedFile = \{/);
  assert.match(app, /projectDocument: prepared\.document/);
});

test('最近工程外部桥只监听 loopback，并把缓存写入 %TEMP%', () => {
  const bridge = fs.readFileSync(path.join(root, 'tools/DIYPackMakerRecentStore/Program.cs'), 'utf8');
  assert.match(bridge, /Path\.GetTempPath\(\)/);
  assert.match(bridge, /PvzBetaDIYPackMaker/);
  assert.match(bridge, /http:\/\/127\.0\.0\.1:\{Port\}\//);
  assert.match(bridge, /request\.Url\?\.AbsolutePath != "\/projects"/);
  assert.match(bridge, /File\.Move\(temporaryPath, cachePath, overwrite: true\)/);
});

test('顶部主要信息按钮打开工程信息窗口，保存信息进入历史并作为 DLL 导出默认值', () => {
  assert.match(html, /id="projectSettingsDialog"/);
  assert.match(html, /id="projectSettingsAuthor"/);
  assert.match(html, /id="projectSettingsIconCanvas" width="80" height="70"/);
  assert.match(html, /id="projectSettingsIconZoom" type="range"/);
  assert.match(html, /id="projectSettingsIconOffsetX" type="range"/);
  assert.match(html, /id="projectSettingsIconOffsetY" type="range"/);
  assert.match(html, /id="projectDisplayName">未命名 DIY 包<\/span><button class="project-info-button" id="editProjectInfo"/);
  assert.match(app, /elements\.editProjectInfo\.addEventListener\('click', \(\) => openProjectSettings\('edit'\)\)/);
  assert.match(app, /projectInfo: currentProjectInfo/);
  assert.match(app, /getDefaultProjectInfo: \(\) => currentProjectInfo/);
  assert.match(app, /function renderProjectSettingsIconCrop\(\)/);
  assert.match(app, /await serializeProjectSettingsIcon\(\)/);
  const settingsStart = app.indexOf('async function saveProjectSettings()');
  const settingsEnd = app.indexOf('\nasync function saveCurrentProject', settingsStart);
  const settingsSave = app.slice(settingsStart, settingsEnd);
  assert.doesNotMatch(settingsSave, /chooseProjectSaveDestination|saveCurrentProject/);
  assert.match(settingsSave, /recordProjectHistoryFromSnapshot\(before/);
});

test('新建工程仍先保护未保存内容，确认后才进入工程信息表单', () => {
  assert.match(app, /function requestNewProject\(\)[\s\S]*?projectNewConfirmDialog\.showModal\(\)/);
  assert.match(app, /function requestNewProject\(\)[\s\S]*?openProjectSettings\('new'\)/);
  assert.match(app, /elements\.newProject\.addEventListener\('click', requestNewProject\)/);
  assert.match(app, /pendingNewProjectAfterSave = false;[\s\S]*?openProjectSettings\('new'\)/);
});
