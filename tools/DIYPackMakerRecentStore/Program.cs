// [DIY工程主页-最近工程桥] 仅向 127.0.0.1 提供最近工程 JSON 的整表读写。
// file:// 浏览器页无法可靠地把数据写入本地目录，因此由这个小型本机进程写入 %TEMP%。
using System.Net;
using System.Text;
using System.Text.Json;

const int Port = 31283;
const int MaxDocumentBytes = 64 * 1024 * 1024;
var cacheDirectory = Path.Combine(Path.GetTempPath(), "PvzBetaDIYPackMaker");
var cachePath = Path.Combine(cacheDirectory, "recent-projects.json");
var listener = new HttpListener();
listener.Prefixes.Add($"http://127.0.0.1:{Port}/");
Directory.CreateDirectory(cacheDirectory);

Console.OutputEncoding = Encoding.UTF8;
Console.WriteLine($"DIY Pack Maker 最近工程缓存已启动：{cachePath}");
Console.WriteLine($"本机接口：http://127.0.0.1:{Port}/projects");

try {
    listener.Start();
    while (true) {
        var context = await listener.GetContextAsync();
        _ = Task.Run(() => HandleRequestAsync(context, cachePath));
    }
} catch (HttpListenerException exception) {
    Console.Error.WriteLine($"无法启动最近工程缓存：{exception.Message}");
    Environment.ExitCode = 1;
} finally {
    listener.Close();
}

static async Task HandleRequestAsync(HttpListenerContext context, string cachePath) {
    var request = context.Request;
    var response = context.Response;
    response.Headers["Access-Control-Allow-Origin"] = "*";
    response.Headers["Access-Control-Allow-Methods"] = "GET, PUT, OPTIONS";
    response.Headers["Access-Control-Allow-Headers"] = "Content-Type";
    response.ContentType = "application/json; charset=utf-8";

    try {
        if (request.HttpMethod == "OPTIONS") {
            response.StatusCode = (int)HttpStatusCode.NoContent;
            return;
        }
        if (request.Url?.AbsolutePath != "/projects") {
            await WriteJsonAsync(response, HttpStatusCode.NotFound, "{\"error\":\"not_found\"}");
            return;
        }
        if (request.HttpMethod == "GET") {
            var cachedPayload = File.Exists(cachePath)
                ? await File.ReadAllTextAsync(cachePath, Encoding.UTF8)
                : "{\"version\":1,\"entries\":[]}";
            await WriteJsonAsync(response, HttpStatusCode.OK, cachedPayload);
            return;
        }
        if (request.HttpMethod != "PUT") {
            await WriteJsonAsync(response, HttpStatusCode.MethodNotAllowed, "{\"error\":\"method_not_allowed\"}");
            return;
        }
        if (request.ContentLength64 is > MaxDocumentBytes) {
            await WriteJsonAsync(response, HttpStatusCode.RequestEntityTooLarge, "{\"error\":\"document_too_large\"}");
            return;
        }

        using var reader = new StreamReader(request.InputStream, request.ContentEncoding ?? Encoding.UTF8, detectEncodingFromByteOrderMarks: true);
        var payload = await reader.ReadToEndAsync();
        if (Encoding.UTF8.GetByteCount(payload) > MaxDocumentBytes || !IsRecentProjectsDocument(payload)) {
            await WriteJsonAsync(response, HttpStatusCode.BadRequest, "{\"error\":\"invalid_document\"}");
            return;
        }

        // [DIY工程主页-原子写入] 永远先写临时文件再替换，浏览器或进程中断不会毁掉旧缓存。
        var temporaryPath = cachePath + ".tmp";
        await File.WriteAllTextAsync(temporaryPath, payload, new UTF8Encoding(encoderShouldEmitUTF8Identifier: false));
        File.Move(temporaryPath, cachePath, overwrite: true);
        await WriteJsonAsync(response, HttpStatusCode.OK, "{\"ok\":true}");
    } catch (Exception exception) {
        Console.Error.WriteLine($"最近工程缓存请求失败：{exception.Message}");
        if (!response.OutputStream.CanWrite) return;
        await WriteJsonAsync(response, HttpStatusCode.InternalServerError, "{\"error\":\"write_failed\"}");
    } finally {
        response.Close();
    }
}

static bool IsRecentProjectsDocument(string payload) {
    try {
        using var document = JsonDocument.Parse(payload);
        return document.RootElement.ValueKind == JsonValueKind.Object
            && document.RootElement.TryGetProperty("entries", out var entries)
            && entries.ValueKind == JsonValueKind.Array;
    } catch (JsonException) {
        return false;
    }
}

static async Task WriteJsonAsync(HttpListenerResponse response, HttpStatusCode status, string payload) {
    response.StatusCode = (int)status;
    var bytes = Encoding.UTF8.GetBytes(payload);
    response.ContentLength64 = bytes.Length;
    await response.OutputStream.WriteAsync(bytes);
}
