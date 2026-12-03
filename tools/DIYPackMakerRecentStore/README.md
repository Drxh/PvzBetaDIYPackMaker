# DIYPackMakerRecentStore

浏览器以 `file://` 打开制作器时，站点存储无法可靠跨重启保存。这个本地桥把最近工程的可恢复 JSON 缓存写入：

```text
%TEMP%\PvzBetaDIYPackMaker\recent-projects.json
```

首次使用直接运行 `RunRecentStore.cmd`；它会在缺少产物时先执行 `build.cmd`，随后启动 `bin\DIYPackMakerRecentStore.exe`。窗口保持打开即可。制作器会自动探测 `http://127.0.0.1:31283/projects`，桥未启动时仍回退至浏览器 IndexedDB，不会影响新建、读取或保存工程。

推荐通过制作器根目录的 `RunDIYPackMaker.cmd` 启动。它调用 `OpenMaker.ps1`，先检查并复用已有缓存桥；未运行时在后台启动，确认接口可用后才打开网页。浏览器关闭不会结束缓存桥，下次启动也会检查。首次构建需要 .NET 8 SDK，运行构建产物需要 .NET 8 Runtime。缓存不会追踪未保存修改，仍须正常保存工程；直接双击 `index.html` 不会自动启动桥。浏览器若另行要求访问本地网络，需允许后才可使用桥。

桥只监听 `127.0.0.1`，只允许最近工程列表的 `GET` / `PUT`，不读取或写入用户工程文件路径。
