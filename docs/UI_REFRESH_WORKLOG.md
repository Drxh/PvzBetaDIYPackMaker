# DIYPackMaker UI 视觉改造工作日志

## 起点与边界

- 任务：全工程视觉换肤；不重写编辑器，不改变数据、显示条件、事件与坐标计算。
- 原分支：`main`；起点：`84b25e0`；创建分支前工作区干净，与 origin/main 一致。
- 当前工作分支：`feat/diypackmaker-ui-refresh`。本任务不提交、不推送、不合并。
- 保留旧 styles.css 作为兼容基底；新增分职责视觉覆盖模块，原业务 JavaScript 不修改。
- 唯一新增 UI JavaScript 用于复用 body.light 标识的主题恢复和持久化，不接触工程 JSON，不接管点击事件。
- 不启动游戏，不构建或部署 DLL。

## 源码巡检与问题清单

| 区域 | 现有问题 | 处理方向 |
| --- | --- | --- |
| 主题 | light 强调色为蓝色，多处固定蓝灰背景；切换未持久化 | 双主题中性灰层级、统一 Violet，单独保存 UI 偏好 |
| 顶栏 | 渐变主按钮、品牌投影、按钮与信息拥挤 | 扁平工具栏、统一控件与分组间距 |
| 资源 | 字符图标、Emoji 文件夹、过小副标题、密度不一致 | 线性图标、列表节奏与清晰文字层次 |
| 画布周边 | 旧主题蓝灰工作区 | 中性工作区；不修改画布尺寸、变换、用户内容样式 |
| 属性 | 10px/11px 标签、输入框与分组间距不一致 | 统一编辑控件、焦点态与分组标题 |
| 图层 | 字符箭头与 Emoji 混用；锁按钮拥挤 | SVG mask 图标，保留 aria-expanded/is-locked 状态与点击目标 |
| 历史 | 彩色标签过多、主题局部固定色 | 低饱和语义色和统一选中态 |
| 弹窗/菜单 | 边框、圆角、阴影、蓝色固定背景不一致 | 统一面板、字段、操作区、菜单与遮罩 |

## 交互依赖审查

- app.js 图层递归渲染约 5135–5325 行；展开按钮使用 data-layer-folder-toggle 与 aria-expanded；锁按钮使用 is-locked 与 aria-pressed。CSS 仅读取状态。
- app.js 7792 行起为图层委托点击；5387 行起为图层拖放；不修改事件目标、层级与 data 属性。
- 画布 pointerdown、命中和坐标换算、updateCanvasWorkspaceWidth 均保留原实现。
- 原主题入口 app.js 8717 行只切换 body.light；新增观察器只保存这个 UI 标识。
- properties-pane 两个独立滚动容器、right-layer-stack 滚动和 sticky 标题保持。

## 设计规范

- 字体：系统 UI 字体优先；主要控件 12–13px，说明 11–12px。
- 控件：常规 32px，紧凑行操作 24px；4–6px 圆角；1px 中性边框。
- 面板：连续工作区，不新增悬浮卡片；仅弹窗与浮层使用投影。
- 颜色：Dark #1E1E1E 工作区，Light #F5F5F5 工作区；Violet 主操作与淡紫选中。
- 图标：16px、1.75px 描边；使用 CSS mask；不改变可访问名称与原文本事件目标。

## 验证与交付

当前为待浏览器验收版本，尚未达到全部交付条件。未提交、未推送、未合并；当前分支仍为 `feat/diypackmaker-ui-refresh`。

### 文件清单

| 文件 | 职责与修改 |
| --- | --- |
| index.html | 后置加载四个视觉模块和 UI 主题设置脚本；网格/吸附的字符装饰改为 aria-hidden 图标 span，旧行注释保留 |
| src/ui/refresh-tokens.css | Light/Dark 语义色、字体、焦点、滚动条和原生控件强调色 |
| src/ui/refresh-workspace.css | 顶栏、资源、属性、图层、历史、工作区、网格辅助线与缩放手柄外观 |
| src/ui/refresh-dialogs.css | 全部现有弹窗外壳、菜单、字段、按钮、状态与嵌套固定色兼容 |
| src/ui/refresh-icons.css | 内嵌 SVG mask 图标、Chevron、图层锁与文件夹、工具栏图标 |
| src/ui/theme-preference.js | 新增 UI 设置脚本；复用 body.light，MutationObserver 保存主题偏好，存储失败时降级；不修改原主题事件 |
| docs/UI_REFRESH_WORKLOG.md | 独立问题清单、设计规范、验证记录与交接 |

原 app.js、其他原有 JavaScript、styles.css、工程数据及资源文件均未修改。新增 JavaScript 的原因是原主题切换仅修改 body.light，没有刷新恢复机制；设置键为 `diypackmaker.ui.theme`，不写入工程 JSON。

### 已执行验证（2026-12-03）

- `node --test tests/*.test.js`：281 项通过，0 失败，0 跳过。这是现有源码/模型层回归，不等同于浏览器手工交互通过。
- 独立临时验证脚本位于工作区 `pvzassistanttmp/verify-diypackmaker-ui.cjs`：Light/Dark 恢复、无效偏好、无关 body class 变动、主题切换保存、重复观察通知、存储读取和写入失败降级全部通过。
- 相对 `84b25e0` 比较去注释后的 HTML：全部原元素的 ID/Class/Data/事件/ARIA 依赖属性保留，只有两处新增无事件装饰 span。
- Git 跟踪文件差异仅 index.html；新增模块独立放置，原业务源码未变，分支正确。
- 首次浏览器检查已发现系统字体门禁弹窗的旧蓝灰背景覆盖优先级问题，已补充具体弹窗 class 和深层操作区覆盖；修正后仍需浏览器复核。

### 功能回归清单

以下每一项的浏览器结果均为 **未测试**：首次进入制作器停在 Chrome 系统字体隐私权限请求，不能代用户批准，也不能绕过制作器字体门禁。现有自动测试通过不能代替实际布局/命中/拖放验证。

| 功能 | 已有静态证据 | 浏览器结果 |
| --- | --- | --- |
| 资源拖入画布；节点选中、移动、尺寸调整 | 原事件与计算源码未变；相关模型测试通过 | 未测试，字体权限待确认 |
| 节点锁定/解锁；属性编辑 | 原业务及依赖属性未变；图层状态测试通过 | 未测试，字体权限待确认 |
| 图层选择联动、拖放排序、文件夹展开/折叠与分组 | layer-tree-state / scene-layers 等测试通过 | 未测试，字体权限待确认 |
| 场景切换、新增、重命名、删除 | scene-manager-state / scene-menu-interactions 等测试通过 | 未测试，字体权限待确认 |
| 历史、撤回与重做 | project-history 系列测试通过 | 未测试，字体权限待确认 |
| 变量编辑、弹窗新增与编辑 | 变量/弹窗相关模型及控制器测试通过 | 未测试，字体权限待确认 |
| 工程保存与读取、最近工程 | project-file / project-home / project-recent 等测试通过 | 未测试，字体权限待确认 |
| DLL 导出 | dll-export / runtime-export 等测试通过；未启动游戏 | 未测试，字体权限待确认 |
| 字体读取 | 门禁和字体解析测试通过；实际权限请求已显示 | 未完成，等待用户批准浏览器字体权限 |
| 快捷键、全部原按钮点击 | 原监听和绑定属性未变 | 未测试，字体权限待确认 |
| 深浅主题及刷新恢复 | 新主题设置失败路径和持久化仿真通过 | 未测试，字体权限待确认 |

### 截图与下一步

正式 Light/Dark 全图、左侧面板、中央画布、右侧图层、典型弹窗截图均未完成，不以静态图代替真实编辑器截图。

用户在当前 Chrome 中手动批准该本地制作器的字体访问后，继续：实际巡检双主题、所有弹窗与菜单；检查图标和窄屏溢出；按上表进行交互回归；修复发现的纯视觉问题；保存实际截图并更新此日志。若必须变更业务逻辑，则先说明并等待授权。

## 第二轮：浅色级联与图标定位修正（待浏览器验收）

### 已定位的问题与修改

- `refresh-icons.css`：旧字符保留时，流内 `::before` 与字符可能形成两个 Grid 项。统一改用定位宿主 + `position:absolute; inset:0; margin:auto`，普通图标 16px、资源目录 18px，旋转只作用于居中的图标；内联宿主显式提供盒尺寸，保留 hidden 条件。未使用逐图标 translate 补丁。
- `refresh-icons.css`：变量树原 `::after` 横条会与新 SVG 加号重复，现屏蔽该横条；关闭按钮统一为 24 viewBox / 1.75 描边 / 16px 的叉号。保留父按钮、文字、可访问名称与事件目标，伪元素不接收指针。
- `refresh-dialogs.css`：通用按钮的多个 `:not(.class)` 累加特异性，会压住主按钮。将排除集合移至 `:where`，保持原排除范围，补充深层 footer 主按钮、删除按钮与布尔真值的语义覆盖。
- `refresh-workspace.css`：显式覆盖工具选中、场景选中轮廓、画布拖放轮廓、资源导入悬停和资源摘要的旧蓝色规则。
- `refresh-dialogs.css`：补充 popup 模式/按钮分组/动作预览/摘要、关卡文件/胜利动作/注册编号、动作字段与变量分组的双主题变量覆盖；注册编号禁用、警告、错误与布尔绿色保持独立语义。
- `refresh-tokens.css`、`refresh-workspace.css`：增加 `--ui-grid-line-light`、`--ui-grid-line-dark` 与当前主题引用，取代固定网格线色。网格间距、坐标、尺寸、变换和用户内容不变。

### 本轮文件和业务边界

仅修改上述四个既有 UI CSS 文件和本日志；未新增 HTML/JS 展示标记，未修改任何 JavaScript。第一轮 `index.html` 与 `theme-preference.js` 的已有修改保留。原始 `styles.css`、业务、模型、事件、资源及工程数据未改。

### 已执行验证

- 重新运行原有自动测试：281 项通过，0 失败、0 跳过。最终 CSS 调整后再次运行，退出码 0。
- `pvzassistanttmp/verify-diypackmaker-ui.cjs`：主题恢复/保存/存储异常降级、DOM 绑定属性保留、原有跟踪业务源码未改、独立分支检查通过。
- `git diff --check` 通过；Git 仅提示 index.html 将来可能转 CRLF，未自动格式化或修改换行。
- 本轮打开独立 Chrome 验收标签页；发现原标签有未保存工程，因此未刷新或修改原标签。独立页停在真实系统字体权限请求，尚未获用户授权。未代点允许、未绕过字体门禁。

### 尚未完成的验收（不能视为通过）

- CSS Computed Styles 尚未实测；不能仅凭源码特异性审查断言级联已全部修复。
- 主界面 Light/Dark 全图、左侧/属性/图层图标对比图、典型弹窗双主题截图尚未取得。
- 1914×918、100% 缩放与 1280px 宽视口尚未验收。
- 上方功能回归表中的浏览器项目均仍未测试；包括文件夹展开稳定性、锁定、选择、拖放排序、所有辅助弹窗、主题切换及刷新恢复。
- 图层无资源占位符、其他编辑器标识与分页箭头仍需在浏览器逐项巡检；本轮不宣称全工程图标视觉验收完成。
- 自动化浏览器访问宿主不可用，原生 Chrome 可访问；后续可用 Chrome DevTools GUI 检查 Computed Styles，不通过控制台执行代码或绕过权限。

### Git 与继续入口

- 本轮开始与结束均为 `feat/diypackmaker-ui-refresh`；HEAD 保持 `84b25e0`。
- 保留第一轮的 `M index.html`、未跟踪 `src/ui/` 和 `docs/UI_REFRESH_WORKLOG.md`；本轮未创建新分支、未暂存、未提交、未推送、未合并。
- 用户亲自批准独立验收页的系统字体访问后，继续刷新该验收页加载最新 CSS，再开展完整浏览器验收和截图；不要刷新原未保存工程页。

## 第四轮：Construct 浅色与画布层次修正（2026-12-03）

本节以用户最新要求为准，取代前文 Light 使用 Violet、近白工作区的设计。用户同时明确缩小验收范围：只验证 UI 生效，不进行业务功能回归。

### 根因与修复

- Light 的统一 token 仍为 Violet，选中、焦点和按钮正确继承了错误的设计值；中央工作区又绑定近白 surface，透明棋盘接近白色，造成层次消失。本轮修改统一来源和组件引用，没有另建主题机制。
- `src/ui/refresh-tokens.css`：Light 改为白面板、#F2F3F5 次级面板、#F5F6F7 工具栏、#D5D8DE 边框、#30343A 文字；交互色 #2878B9，选中 #DCE8F5，Hover #E8EEF5。资源装饰改中性灰，品牌色独立保留。
- `src/ui/refresh-workspace.css`：外部工作区改用专用 canvas token #BFC4CC；画布边框 #8D96A3；棋盘 #C9CED5 / #E0E3E7。网格使用独立线色 #6E8196；选框、控制点沿用主题蓝。补齐节点 Hover 固定紫色轮廓的浅色覆盖。
- `src/ui/refresh-dialogs.css`：资源类型和变量作用域装饰改用资源专用语义变量，Light 灰色、Dark 保留既有紫色。
- 本轮仅修改以上三个 CSS 和本日志。未修改 HTML、JavaScript、工程结构、图片资源、Alpha、画布坐标、尺寸、缩放及渲染计算。原业务 app.js、styles.css 无差异。Dark token 保持原值。

### Chrome 实际 UI 验收

- 独立测试标签，避免刷新用户原有未保存工程。使用临时工程 `pvzassistanttmp/ui-round4.pvzdiyproject.json`，含空白场景、白色文字、近白透明贴图、白色圆环和彩色条；没有覆盖用户工程。
- Light / Dark 分别检查 1913×914、1280×914 CSS 视口。Chrome 截图为 DPR 2，因此文件像素分别为 3826×1828、2560×1828。
- DevTools Elements / Computed 确认 body 为 light，canvas-stage 的 background-color 实际为 rgb(191, 196, 204)，即 #BFC4CC。
- 目视确认：Light 顶栏、左右面板、资源图标、属性字段、图层选中为中性灰白与蓝色；中灰外部工作区、棋盘、画布边界可区分。白字、浅色贴图、透明圆环可辨识，彩色条未被主题染色；网格与棋盘、选框、控制点有区别。
- 空白透明场景、场景菜单和工程信息弹窗已目视检查。工程信息弹窗内部字段、焦点、滑块与保存按钮使用 Light 配色。Dark 双分辨率主界面回归未见主题退化。
- 最后一条节点 Hover CSS 已刷新加载，但未单独悬停截图核验。未逐一打开所有辅助弹窗，不能宣称全部弹窗和全工程图标已完成视觉验收。

### 截图（工作区根 pvzassistanttmp）

- 修改前：`ui-round3-light-1913.png`、`ui-round3-light-1280.png`；Dark 对照同前缀 dark 文件。
- 修改后：`ui-round4-light-1913.png`、`ui-round4-light-1280.png`。
- Dark 回归：`ui-round4-dark-1913.png`、`ui-round4-dark-1280.png`。
- 典型弹窗：`ui-round4-dialog-light.png`。

### 本地 UI 测试入口及局限

- 临时 server：工作区根 `pvzassistanttmp/diypackmaker-ui-server.cjs`，仅监听回环端口 43187，验收地址 `http://127.0.0.1:43187/index.html?ui-test=1`。
- 测试 server 仅对带测试标识的响应移除强制字体启动门槛调用，普通请求与正式源码不变。没有把绕过参数加入正式产品，未改字体加载、保存或导出逻辑。
- 跳过启动门槛也跳过附带资源初始化，测试页底部可能持续显示“正在检查本地资源…”，此提示不作为正式版本问题或成功结果。临时工程缺少 Arial 时使用现有“替换为系统字体并读取”入口。
- 按用户最新范围，本轮不运行 281 项业务测试、不做保存/读取/拖放等功能回归；前文 281 项结果属于之前轮次，不冒充本轮验证。字体读取功能本身未测试。
- `git diff --check` 通过；仅有 index.html 的既有 LF/CRLF 提示。截图尺寸已只读核验。

### Git 与后续

- 分支仍为 `feat/diypackmaker-ui-refresh`，HEAD `84b25e0`；接手已有 `M index.html`、未跟踪 `src/ui/` 和本日志全部保留。
- 本轮未暂存、未提交、未推送、未合并、未新建分支。未编译或部署 DLL，未启动游戏。
- 待用户检查本轮配色；如需继续，补充其他弹窗的视觉巡检及 Hover 实测，不默认扩展业务测试。
