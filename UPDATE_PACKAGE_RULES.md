# DIYPackMaker 安全更新包规则

双击 `tools\DIYPackMakerUpdater\DIYPackMakerUpdater.exe` 后保持窗口开启。它会持续监听 `updatetmpfile`，在窗口日志中显示“检测到压缩包 → 校验清单与哈希 → 解压 → 备份 → 替换 → 归档”的过程。工具只识别符合下列命名规则的包；其他 `.zip` 会被忽略。一次只能放一个符合规则的包；成功后更新包会移动到 `updatetmpfile\applied`，被替换的旧文件会保留在 `updatetmpfile\backup`。更新失败时 zip 会保留，修正后自动重新读取。

## 更新包名称（必须遵守）

```text
DIYPackMaker_Update_v版本_YYYYMMDD-HHMMSS.zip
```

示例：

```text
DIYPackMaker_Update_v1.4.0_20261121-153000.zip
```

- `版本` 只可使用英文、数字、`.`、`_`、`-`，且必须以英文或数字开头。
- 日期时间使用生成压缩包时的本地时间，格式为 8 位日期、连字符、6 位时间。
- 禁止用 `最新.zip`、`更新.zip`、`DIYPackMaker.zip` 等泛名称，避免不同更新包互相覆盖或误执行。

## 压缩包结构

压缩包根目录只能包含：

```text
update-manifest.json
payload/
  index.html
  app.js
  src/editor/example.js
```

`payload` 中只放需要替换或新增的文件。更新器不会根据压缩包删除旧文件。

## 清单格式

`update-manifest.json` 必须为 UTF-8 JSON：

```json
{
  "format": "DIYPackMaker.UpdatePackage",
  "formatVersion": 1,
  "target": "DIYPackMaker",
  "packageName": "DIYPackMaker_Update_v1.4.0_20261121-153000.zip",
  "files": [
    {
      "path": "app.js",
      "size": 12345,
      "sha256": "文件内容的 64 位十六进制 SHA-256"
    }
  ]
}
```

- `path` 使用相对路径与 `/` 分隔，不得出现绝对路径、`..` 或空路径段。
- 每个 `payload/<path>` 必须在 `files` 中逐项声明，`size` 和 `sha256` 必须与内容完全一致。
- 包内不得出现清单以外的普通文件。
- 清单文件数最多 5000，单文件最多 32 MiB，解压总量最多 128 MiB。

## 禁止更新的路径

更新包不得包含以下路径：

- `.git/`
- `local-resources/`
- `updatetmpfile/`
- `tools/DIYPackMakerUpdater/`

最后一项确保运行中的更新器不会被覆盖；若需要升级更新器本身，应由维护者手动替换该目录。

## 给后续 AI 的交付要求

1. 只将本次确实改动的 DIYPackMaker 文件放入 `payload`。
2. 先计算每个文件的字节数和 SHA-256，再生成清单和 zip。
3. 不要把构建缓存、`.git`、本地资源、更新包或任何删除指令打进压缩包。
4. 打包完成后，核对 zip 根目录没有额外文件，再交付到 `updatetmpfile`。
