# NewDIYDLL

供 DIYPackMaker 后续生成关卡包 DLL 的最小模板。

- 运行时通过 `PvzBetaHook` 的游戏主线程回调注册，不在 `DllMain` 调用 ExtraDIYList。
- 默认向 ExtraDIYList 注册一项：**未命名关卡包 / 未知作者 / v0.0.1 / 未知简介**。
- 默认 JSON 包含 `Page01`，只有 `IMAGE_CHALLENGE_BACKGROUND`（`0x006A780C`）背景贴图。
- 缩略图暂为空，ExtraDIYList 显示其默认图标。
- `LeveL` 默认为空；后续打包器替换 JSON 后再写入实际关卡 Feature、场景资源和图标。
- 浏览器导出时，文字、形状、自定义贴图和按钮复合层会被写入 `DIY_PACKAGE_IMAGES`；运行时的 `Image(ID)` 先从该 DLL 资源包懒加载 PNG、解码并缓存。游戏原生 DDImage 始终只使用其地址引用，不会被重复嵌入。

运行 [build.ps1](build.ps1) 可生成 `bin/NewDIYDLL.dll`，需要 `C:\MinGW\bin` 中的 32 位 g++ 与 windres。构建不会部署到游戏目录。

本目录是 DIYPackMaker 内置 DLL 模板的源码入口。`include/` 收录构建所需的公开接口快照，分别来自 ExtraDIYList 的同名公开头文件及 `PVZbeta_Mod/include/PvzModHost.h`；接口变化时应从原项目同步，不在这里另行修改协议。单独克隆 DIYPackMaker 即可构建，无需相邻源码仓库。

构建中间文件与 DLL 默认位于忽略的 `bin/`。AI 静态验证应通过 `-BuildDirectory` 和 `-OutputDirectory` 指向工作区的 `pvzassistanttmp/`。`resources/new_diy_dll.rc` 已内联最小占位资源，旧的 `package_json.bin` 和 `package_images.bin` 不再参与构建。

网页使用 `../src/editor/new-diy-dll-template.js` 中的 gzip/Base64 模板，不会自动读取本地构建产物。更新运行时代码后需同步生成该内嵌模板，并执行 DLL 资源替换静态测试；普通测试直接解压内嵌模板，不依赖未提交的 `bin/` 文件。
