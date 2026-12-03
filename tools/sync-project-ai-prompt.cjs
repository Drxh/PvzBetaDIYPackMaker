// 将审核用 Markdown 同步为 file:// 可直接载入的脚本，避免运行时 fetch 本地文件。
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const prompt = fs.readFileSync(path.join(root, 'docs/AI_PROJECT_PROMPT.md'), 'utf8').replace(/\r\n/g, '\n');
const output = '// 自动生成自 docs/AI_PROJECT_PROMPT.md；运行 node tools/sync-project-ai-prompt.cjs 同步。\n'
  + 'window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { PROJECT_AI_PROMPT: '
  + JSON.stringify(prompt) + ' });\n';
fs.writeFileSync(path.join(root, 'src/editor/project-ai-prompt-content.js'), output);
