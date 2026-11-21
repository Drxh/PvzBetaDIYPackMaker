using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

Console.OutputEncoding = Encoding.UTF8;

const string ManifestName = "update-manifest.json";
const string PayloadPrefix = "payload/";
const string PackageFormat = "DIYPackMaker.UpdatePackage";
const int PackageFormatVersion = 1;
const long MaxPackageBytes = 128L * 1024 * 1024;
const long MaxFileBytes = 32L * 1024 * 1024;
const int MaxFileCount = 5000;
var packageNamePattern = new Regex(@"^DIYPackMaker_Update_v[A-Za-z0-9][A-Za-z0-9._-]*_[0-9]{8}-[0-9]{6}\.zip$", RegexOptions.CultureInvariant);

var projectRoot = FindProjectRoot();
if (projectRoot is null)
{
    Fail("无法定位 DIYPackMaker 根目录。请保持更新器位于 tools\\DIYPackMakerUpdater 中。");
    return 1;
}

var inbox = Path.Combine(projectRoot, "updatetmpfile");
Directory.CreateDirectory(inbox);
var packages = Directory.EnumerateFiles(inbox, "*.zip", SearchOption.TopDirectoryOnly)
    .Where(path => packageNamePattern.IsMatch(Path.GetFileName(path)))
    .ToArray();
if (packages.Length == 0)
{
    Fail("未找到符合命名规则的更新包。名称必须为 DIYPackMaker_Update_v版本_YYYYMMDD-HHMMSS.zip。");
    return 1;
}
if (packages.Length != 1)
{
    Fail("检测到多个更新包。为避免误更新，请只在 updatetmpfile 根目录保留一个 .zip 文件。");
    return 1;
}

var packageFile = packages[0];
var stage = Path.Combine(inbox, $".staging-{Guid.NewGuid():N}");
try
{
    Console.WriteLine($"正在校验：{Path.GetFileName(packageFile)}");
    Dictionary<string, UpdateFile> files;
    using (var archive = ZipFile.OpenRead(packageFile))
    {
        var manifestEntry = archive.GetEntry(ManifestName) ?? throw new InvalidDataException("更新包缺少 update-manifest.json。");
        var manifest = ReadManifest(manifestEntry);
        ValidateManifest(manifest, Path.GetFileName(packageFile));
        files = BuildFileMap(manifest);
        ValidateArchiveEntries(archive, files);

        Directory.CreateDirectory(stage);
        foreach (var file in files.Values)
        {
            var path = file.Path!;
            var entry = archive.GetEntry(PayloadPrefix + path) ?? throw new InvalidDataException($"更新包缺少文件：{path}");
            if (entry.Length != file.Size || entry.Length > MaxFileBytes)
                throw new InvalidDataException($"文件大小校验失败：{path}");

            var stageFile = ResolvePath(stage, path);
            Directory.CreateDirectory(Path.GetDirectoryName(stageFile)!);
            entry.ExtractToFile(stageFile, overwrite: false);
            if (!string.Equals(GetSha256(stageFile), file.Sha256, StringComparison.OrdinalIgnoreCase))
                throw new InvalidDataException($"SHA-256 校验失败：{path}");
        }
    }

    var backupRoot = Path.Combine(inbox, "backup", DateTime.Now.ToString("yyyyMMdd-HHmmss"));
    var applied = new List<AppliedFile>();
    try
    {
        Console.WriteLine($"校验通过，正在替换 {files.Count} 个文件…");
        foreach (var file in files.Values)
        {
            var path = file.Path!;
            EnsureAllowedTarget(path);
            var source = ResolvePath(stage, path);
            var destination = ResolvePath(projectRoot, path);
            var backup = ResolvePath(backupRoot, path);
            var existed = File.Exists(destination);
            if (existed)
            {
                Directory.CreateDirectory(Path.GetDirectoryName(backup)!);
                File.Copy(destination, backup, overwrite: false);
            }
            Directory.CreateDirectory(Path.GetDirectoryName(destination)!);
            File.Copy(source, destination, overwrite: true);
            applied.Add(new AppliedFile(destination, backup, existed));
        }
    }
    catch
    {
        RollBack(applied);
        throw;
    }

    var appliedDirectory = Path.Combine(inbox, "applied");
    Directory.CreateDirectory(appliedDirectory);
    var appliedPackage = Path.Combine(appliedDirectory, $"{DateTime.Now:yyyyMMdd-HHmmss}-{Path.GetFileName(packageFile)}");
    File.Move(packageFile, appliedPackage, overwrite: false);
    Console.WriteLine("更新完成。原文件已备份，更新包已移入 updatetmpfile\\applied。");
    return 0;
}
catch (Exception error)
{
    Fail($"更新已取消：{error.Message}");
    return 1;
}
finally
{
    if (Directory.Exists(stage)) Directory.Delete(stage, recursive: true);
}

static UpdateManifest ReadManifest(ZipArchiveEntry entry)
{
    using var stream = entry.Open();
    return JsonSerializer.Deserialize<UpdateManifest>(stream, new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
        ?? throw new InvalidDataException("更新清单格式无效。");
}

static void ValidateManifest(UpdateManifest manifest, string packageFileName)
{
    if (manifest.Format != PackageFormat || manifest.FormatVersion != PackageFormatVersion || manifest.Target != "DIYPackMaker")
        throw new InvalidDataException("更新包不是当前 DIYPackMaker 更新器支持的格式。");
    if (string.IsNullOrWhiteSpace(manifest.PackageName) || !string.Equals(manifest.PackageName, packageFileName, StringComparison.Ordinal))
        throw new InvalidDataException("更新清单中的 packageName 必须与更新包文件名完全一致。");
    if (manifest.Files is not { Count: > 0 } || manifest.Files.Count > MaxFileCount)
        throw new InvalidDataException("更新清单的文件数量无效。");
}

static Dictionary<string, UpdateFile> BuildFileMap(UpdateManifest manifest)
{
    var files = new Dictionary<string, UpdateFile>(StringComparer.Ordinal);
    long total = 0;
    foreach (var file in manifest.Files!)
    {
        if (file.Size is < 0 or > MaxFileBytes || string.IsNullOrWhiteSpace(file.Sha256) || file.Sha256.Length != 64 || !file.Sha256.All(Uri.IsHexDigit))
            throw new InvalidDataException("更新清单包含无效文件信息。");
        var path = NormalizeRelativePath(file.Path);
        file.Path = path;
        EnsureAllowedTarget(path);
        if (!files.TryAdd(path, file)) throw new InvalidDataException($"更新清单包含重复文件：{path}");
        total += file.Size;
        if (total > MaxPackageBytes) throw new InvalidDataException("更新包解压后的总大小超出安全限制。");
    }
    return files;
}

static void ValidateArchiveEntries(ZipArchive archive, IReadOnlyDictionary<string, UpdateFile> files)
{
    foreach (var entry in archive.Entries.Where(entry => !entry.FullName.EndsWith('/')))
    {
        if (entry.FullName == ManifestName) continue;
        if (!entry.FullName.StartsWith(PayloadPrefix, StringComparison.Ordinal))
            throw new InvalidDataException($"更新包包含不允许的额外文件：{entry.FullName}");
        var path = NormalizeRelativePath(entry.FullName[PayloadPrefix.Length..]);
        if (!files.ContainsKey(path)) throw new InvalidDataException($"更新包包含未在清单声明的文件：{path}");
    }
}

static string NormalizeRelativePath(string? path)
{
    var value = (path ?? string.Empty).Replace('\\', '/').Trim('/');
    if (string.IsNullOrWhiteSpace(value) || value.Split('/').Any(part => part is "" or "." or "..") || Path.IsPathRooted(value))
        throw new InvalidDataException("更新包包含不安全的路径。");
    return value;
}

static string ResolvePath(string root, string relativePath)
{
    var fullRoot = Path.GetFullPath(root).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
    var resolved = Path.GetFullPath(Path.Combine(fullRoot, relativePath.Replace('/', Path.DirectorySeparatorChar)));
    if (!resolved.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("更新包路径越出目标目录。");
    return resolved;
}

static void EnsureAllowedTarget(string relativePath)
{
    var root = relativePath.Split('/')[0];
    if (root.Equals(".git", StringComparison.OrdinalIgnoreCase)
        || root.Equals("local-resources", StringComparison.OrdinalIgnoreCase)
        || root.Equals("updatetmpfile", StringComparison.OrdinalIgnoreCase)
        || relativePath.StartsWith("tools/DIYPackMakerUpdater/", StringComparison.OrdinalIgnoreCase))
        throw new InvalidDataException($"更新包禁止覆盖受保护路径：{relativePath}");
}

static string GetSha256(string file)
{
    using var stream = File.OpenRead(file);
    return Convert.ToHexString(SHA256.HashData(stream));
}

static void RollBack(IEnumerable<AppliedFile> files)
{
    foreach (var file in files.Reverse())
    {
        if (file.Existed) File.Copy(file.Backup, file.Destination, overwrite: true);
        else if (File.Exists(file.Destination)) File.Delete(file.Destination);
    }
}

static void Fail(string message) => Console.Error.WriteLine(message);

static string? FindProjectRoot()
{
    for (var directory = new DirectoryInfo(AppContext.BaseDirectory); directory is not null; directory = directory.Parent)
    {
        if (File.Exists(Path.Combine(directory.FullName, "index.html"))
            && Directory.Exists(Path.Combine(directory.FullName, "tools", "DIYPackMakerUpdater")))
            return directory.FullName;
    }
    return null;
}

sealed class UpdateManifest
{
    public string? Format { get; set; }
    public int FormatVersion { get; set; }
    public string? Target { get; set; }
    public string? PackageName { get; set; }
    public List<UpdateFile>? Files { get; set; }
}

sealed class UpdateFile
{
    public string? Path { get; set; }
    public long Size { get; set; }
    public string? Sha256 { get; set; }
}

sealed record AppliedFile(string Destination, string Backup, bool Existed);
