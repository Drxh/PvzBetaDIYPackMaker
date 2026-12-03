# DIYPackMakerRecentStore

浏览器以 `file://` 打开制作器时，站点存储无法可靠跨重启保存。这个本地桥把最近工程的可恢复 JSON 缓存写入：

```text
%TEMP%\PvzBetaDIYPackMaker\recent-projects.json
```

首次使用直接运行 `RunRecentStore.cmd`；它会在缺少产物时先执行 `build.cmd`，随后启动 `bin\DIYPackMakerRecentStore.exe`。窗口保持打开即可。制作器会自动探测 `http://127.0.0.1:31283/projects`，桥未启动时仍回退至浏览器 IndexedDB，不会影响新建、读取或保存工程。

桥只监听 `127.0.0.1`，只允许最近工程列表的 `GET` / `PUT`，不读取或写入用户工程文件路径。
