# DIYPackMaker 更新包交付任务

请为 `C:\Users\16035\Documents\植物大战僵尸β版改版Bot\PvzBetaPlugin\DIYPackMaker` 制作**安全增量更新包**，不要直接覆盖现有项目文件。

先完整阅读项目根目录的 `UPDATE_PACKAGE_RULES.md`，并严格按其中的目录、清单、SHA-256 和受保护路径规则执行。

你的最终交付物只能是一个 zip，放到：

```text
C:\Users\16035\Documents\植物大战僵尸β版改版Bot\PvzBetaPlugin\DIYPackMaker\updatetmpfile
```

更新包名称必须严格使用：

```text
DIYPackMaker_Update_v版本_YYYYMMDD-HHMMSS.zip
```

例如：

```text
DIYPackMaker_Update_v1.4.0_20261121-153000.zip
```

要求：

1. zip 根目录只能有 `update-manifest.json` 和 `payload/`。
2. `update-manifest.json` 的 `packageName` 必须与 zip 文件名完全一致。
3. 只放本次实际修改的项目文件；不要打包 `.git`、`local-resources`、`updatetmpfile`、`tools/DIYPackMakerUpdater`、构建缓存或删除指令。
4. 为每个 payload 文件写入真实的字节数和 SHA-256。
5. 打包完成后自行检查 zip 内容和清单一致性，再交付。

交付完成后无需手动解压。保持 `DIYPackMakerUpdater.exe` 窗口开启，它会自动检测、校验、解压、备份、替换并在窗口日志中显示整个过程。
