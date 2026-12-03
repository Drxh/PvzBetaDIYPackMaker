# DIYPackMaker 架构索引

本文件只记录当前浏览器制作器的职责边界。它不是 DLL、游戏 JSON 或 MessageBox 的运行时规范；新增运行时能力必须先由需求明确授权。

## 页面与编排

| 模块 | 责任 | 不负责 |
| --- | --- | --- |
| `index.html` | 稳定 DOM 结构、控件 ID、脚本加载顺序 | 业务状态与数据转换 |
| `styles.css` | 深浅主题、三栏布局、弹窗、画布和状态样式 | 用颜色替代业务状态判断 |
| `app.js` | 模块装配、跨模块 UI 协调、画布渲染、事件路由 | 新的独立模型或文件格式逻辑 |

`app.js` 中的动作编辑窗口负责参数控件、选择器和历史事务；`action-draft-utils.js` 只抽取无 DOM 的动作默认值、可用性和变量值规范化。弹窗回调通过同一编辑窗口打开独立草稿，必须由弹窗完整保存后才写入历史，不能复制两套动作类型、校验或变量/场景/关卡选择逻辑。「弹出弹窗」选择器只从会话弹窗库按名称/标题筛选已完整保存的弹窗，绝不在动作窗口中新建弹窗。动作中真正新建的变量保持独立工程历史；关闭动作窗口前会先写入“新增变量”，随后才写宿主的动作/弹窗修改历史。

## 编辑器状态

| 目录 | 模块 | 责任 |
| --- | --- | --- |
| `src/editor` | `scene-state.js` | 当前场景的节点增删、复制和基础状态 |
| `src/editor` | `scene-manager-state.js` | 多场景、默认场景、场景切换和各场景状态 |
| `src/editor` | `layer-tree-state.js` | 图层/文件夹树和画布扁平绘制顺序 |
| `src/editor` | `variable-library.js`、`variable-panel-controller.js` | Save / Data / Config 模型和变量面板 |
| `src/editor` | `button-component-library.js`、`button-child-*` | 按钮模板与按钮内部图层 |
| `src/editor` | `action-draft-utils.js` | 按钮与弹窗回调共用的纯动作草稿工具，不触碰 DOM、工程历史或运行时 |
| `src/editor` | `font-component-library.js`、`text-component-preview.js` | 文字控件数据和预览 |
| `src/editor` | `level-panel-controller.js` | 当前会话的关卡与胜利后变量设置 |
| `src/editor` | `popup-library.js`、`popup-panel-controller.js` | 弹窗 UI 会话数据、名称/长度校验和左侧列表；不生成 `MessageBox`，不接入工程文件 |

## 工程文件与历史

| 模块 | 责任 |
| --- | --- |
| `project-file-controller.js` | `.pvzdiyproject.json` 格式、版本和结构校验、资源暂存及原子恢复 |
| `project-history-state.js` | 仅当前浏览器会话的撤回、重做、分支和手势合并 |
| `project-history-restore.js` | 从历史快照恢复模块状态并重新取得场景引用 |
| `project-history-resource-refresh.js` | 历史导航中的资源面板差异刷新，保护原生资源 DOM |
| `project-font-resolver.js` | 工程读取后的字体缺失检查与系统/自定义字体解析 |
| `project-ai-prompt-controller.js` / `project-ai-prompt.css` | 独立提示词弹窗、一键复制与失败时选区回退，不修改工程状态 |

提示词内容以 `docs/AI_PROJECT_PROMPT.md` 为审核与维护源；修改后运行 `node tools/sync-project-ai-prompt.cjs` 生成 `project-ai-prompt-content.js`，支持直接打开本地页面。静态测试保证弹窗文本与 Markdown 一致。

工程文件必须排除历史记录、DOM 状态、`FileSystemHandle`、Blob/Object URL 和本地原生资源绑定。弹窗目前是会话 UI：完整保存后会进入当前会话历史快照，但**不得**加入 `project-file-controller.js` 或 `.pvzdiyproject.json`，直到后续需求明确授权其工程格式和运行时语义。任何新增功能先判断：它是否属于工程内容；若是，再在后续需求明确后接入快照与工程文件；若否，不得写入它们。

## 资源与浏览器边界

- `src/resources/local-resource-binding.js`、`resource-manifest.js`、`resource-binding-store.js` 仅处理用户重新绑定的 `resources.xml` 与 `images`。工程文件只保留原生资源稳定引用。
- `custom-asset-library.js` 管理自定义贴图的 File/Object URL 会话缓存；工程文件保存字节数据，历史快照只保存稳定资源 ID。
- `shape-asset-library.js` 保存形状定义，恢复后重新生成 SVG 预览。
- `custom-font-library.js` 与 `system-font-*` 管理字体可用性与浏览器授权；不能将系统字体目录句柄写入工程文件。

## 测试约定

每个独立状态模块优先使用 Node 静态测试。涉及 UI 接线时可断言 HTML、CSS 和事件标识；涉及工程读取时必须覆盖失败不污染当前工程。新增 UI 必须同时检查深色与 `body.light` 覆盖，并在同一轮执行：

```powershell
node --test tests/*.test.js
node --check app.js
Get-ChildItem src -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }
git diff --check
```
