# PvzBetaDIYPackMaker

DIY 包制作器的网页原型。当前提供 Scenes 的图形编辑器式界面：左侧资源目录、中间 800×600 场景画布、右上属性和右下图层堆栈，并支持深浅主题切换。

`src/resources/ddimage-catalog.js` 保存游戏内 438 个 `DDImage*` 地址及原始 `IMAGE_*` 名称。它由 `tools/Import-DDImageCatalog.ps1` 从变量表机械导入，供后续素材选择器使用。

首次打开时，制作器会要求用户分别选择 `resources.xml` 与 `images` 文件夹；两者都成功读取后才加载素材。浏览器通过 IndexedDB 保存用户授权的文件/文件夹句柄，方便下次重新授权读取；不会使用 Cookie。选择了 XML 但某张图片缺失时，资源项和右侧预览会明确显示对应 DDImage 与“未找到文件”。资源根目录只显示 `贴图`；其中包含已绑定时显示的 `原生贴图` 与始终可用的 `自定义贴图`。自定义贴图目录保留“导入自定义贴图”入口；任一图片都可拖入画布生成 `Image` 节点。

此版本仅为界面原型，尚未写入 JSON 或导出 DLL。

## 一键更新

启动 `tools\DIYPackMakerUpdater\DIYPackMakerUpdater.exe` 后保持窗口开启；它会持续监听 `updatetmpfile`，并在窗口中显示校验、解压、备份、替换和归档过程。

更新包名称必须是：

```text
DIYPackMaker_Update_v版本_YYYYMMDD-HHMMSS.zip
```

例如 `DIYPackMaker_Update_v1.4.0_20261121-153000.zip`。完整的打包结构、清单和安全限制见 [UPDATE_PACKAGE_RULES.md](UPDATE_PACKAGE_RULES.md)。

## 给后续 AI 的维护说明

修改前需阅读本文件、工作区 `AGENTS.md` 与 `PvzBetaAGENT/Mod框架Bot/AGENT.md`。

- 本项目仍未建立首次提交；现有文件均属于当前用户工作。未经明确要求，不要删除、重置、提交或推送。
- 默认只做静态检查；不要自行启动游戏。浏览器交互验证由用户决定。
- 不能擅自新增 JSON 键、节点类型、伪函数或 DLL 行为。当前编辑器内存模型不是最终 JSON 规范。
- 保持模块职责分离，禁止为了方便把模型、资源读取、吸附计算全部堆进 `app.js`。
- 不要恢复过去演示用的 20 个关卡按钮；`src/editor/testdll-scene.js` 当前故意为空画布。

## 当前功能边界

### 资源区

- 根目录为 `贴图`、`按钮`、`文字`。
- `贴图` 下包含 `原生贴图` 与 `自定义贴图`。原生贴图仅在本地资源绑定成功后显示；自定义贴图始终可用，并保留“导入自定义贴图”入口。
- 原生贴图由 `resources.xml` 解析，真实图片从用户选择的 `images` 文件夹读取。
- `src/resources/ddimage-catalog.js` 有 438 条 DDImage 地址与 `IMAGE_*` 名称；由 `tools/Import-DDImageCatalog.ps1` 机械导入。
- 左侧可在列表 / 图标视图间切换、筛选资源、返回上级目录。
- 未找到对应真实文件时，仍保留 DDImage 条目并显示“未找到文件”。
- 文件与文件夹授权使用 IndexedDB 保存，**不使用 Cookie**。

### 场景画布

- 逻辑画布固定为 **800 × 600**，页面根据可用空间缩放显示。
- 必须从资源区按住并拖入画布，才创建图片节点；单击资源不能创建节点。
- 新图片按原始图片尺寸创建。节点可拖出 800 × 600，超出范围由画布裁剪。
- 点击节点选中；按住节点可拖动；悬浮节点显示虚线边框。
- 右侧当前可编辑节点名称、X/Y、宽高、绘制顺序、DDImage 与动作文本。
- 图层列表以绘制顺序从高到低排列。

### 网格、吸附和快捷键

- 网格支持关闭或 10 / 20 / 40 / 80 px 间隔，透明度可调。
- 网格菜单中的“网格置于最前”默认勾选；勾选时网格覆盖控件，取消时网格位于控件后方。
- 吸附菜单可独立开关“吸附网格”与“吸附控件”。
- 控件吸附比较左边缘、中心线、右边缘；横向和纵向均支持，因此控件中心能与另一控件中心对齐。
- 命中控件吸附时显示红色辅助线并高亮目标。
- 网格与吸附菜单互斥打开；点击画布、控件或其他位置，或按 Escape 时必须收起。

| 快捷键 | 效果 |
| --- | --- |
| `Ctrl+C` | 复制当前选中节点 |
| `Ctrl+V` | 粘贴节点，自动偏移 10 × 10 px |
| `+` / 小键盘 `+` | 绘制顺序 +1 |
| `-` / 小键盘 `-` | 绘制顺序 -1，最低 0 |
| `Delete` | 删除选中节点；编辑输入框时不触发 |
| 页面任意位置右键 | 已拦截，当前不执行功能，预留后续菜单 |

拖动节点时，按 `+`、`-` 不得中断拖动。

## 明确尚未实现

以下项目目前只有界面或预留，不能当作完成：

- `按钮`、`文字`资源页的“新增按钮”“新增文字”入口没有实际创建功能。
- 保存、JSON 导入导出、Scenes 序列化、按钮参数编辑、文字转贴图、DLL 打包导出未实现。
- 顶栏“保存”“导出 DLL”是视觉占位。
- 右键已拦截，但没有右键菜单。

## 文件职责

| 文件 / 目录 | 职责 |
| --- | --- |
| `index.html` | 页面结构、控件 ID、模块加载顺序 |
| `styles.css` | 深浅主题、三栏布局、画布、网格、辅助线与交互样式 |
| `app.js` | UI 编排、渲染、拖拽、快捷键、属性面板协调；不要承载底层模型 |
| `src/editor/scene-state.js` | 节点新增、复制、删除、绘制顺序变更 |
| `src/editor/canvas-preferences.js` | 网格与吸附偏好；不参与未来 Scenes JSON 导出 |
| `src/editor/control-alignment-snapper.js` | 控件边缘 / 中心线吸附和辅助线信息 |
| `src/editor/testdll-scene.js` | 演示场景种子数据；当前应保持空节点数组 |
| `src/resources/` | DDImage 目录、本地资源绑定、IndexedDB 与自定义贴图库 |
| `tools/Import-DDImageCatalog.ps1` | 变量表转 DDImage 前端目录的导入工具，不是运行时脚本 |
| `tools/DIYPackMakerUpdater/` | 一键更新器源码与轻量 EXE；运行中的更新器目录不可由更新包覆盖 |
| `UPDATE_PACKAGE_RULES.md` | 给后续 AI 的更新包命名、清单与安全打包规则 |

## 修改后的最低静态检查

涉及画布功能时，至少执行：

```powershell
$node = 'C:\Users\16035\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
& $node --check '.\app.js'
& $node --check '.\src\editor\scene-state.js'
& $node --check '.\src\editor\canvas-preferences.js'
& $node --check '.\src\editor\control-alignment-snapper.js'
```

不要因为本 README 提到浏览器而自行动态测试；需要页面验证时交给用户。
