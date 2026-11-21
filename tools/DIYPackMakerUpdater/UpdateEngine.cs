using System.IO.Compression;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace DIYPackMakerUpdater;

/// <summary>只负责更新包校验、备份、替换与回滚；界面层不直接操作项目文件。</summary>
internal static class UpdateEngine
{
    private const string ManifestName = "update-manifest.json";
    private const string PayloadPrefix = "payload/";
    private const string PackageFormat = "DIYPackMaker.UpdatePackage";
    private const int PackageFormatVersion = 1;
    private const long MaxPackageBytes = 128L * 1024 * 1024;
    private const long MaxFileBytes = 32L * 1024 * 1024;
    private const int MaxFileCount = 5000;
    private static readonly Regex PackageNamePattern = new(@"^DIYPackMaker_Update_v[A-Za-z0-9][A-Za-z0-9._-]*_[0-9]{8}-[0-9]{6}\.zip$", RegexOptions.CultureInvariant);

    public static bool IsSupportedPackageName(string? packageName) => PackageNamePattern.IsMatch(packageName ?? string.Empty);

    public static string? FindProjectRoot()
    {
        for (var directory = new DirectoryInfo(AppContext.BaseDirectory); directory is not null; directory = directory.Parent)
        {
            if (File.Exists(Path.Combine(directory.FullName, "index.html"))
                && Directory.Exists(Path.Combine(directory.FullName, "tools", "DIYPackMakerUpdater")))
                return directory.FullName;
        }
        return null;
    }

    public static UpdateResult Apply(string projectRoot, string packageFile, Action<string> log)
    {
        var inbox = Path.Combine(projectRoot, "updatetmpfile");
        var stage = Path.Combine(inbox, $".staging-{Guid.NewGuid():N}");
        try
        {
            log("读取压缩包…");
            Dictionary<string, UpdateFile> files;
            using (var archive = ZipFile.OpenRead(packageFile))
            {
                log("读取并校验更新清单…");
                var manifestEntry = archive.GetEntry(ManifestName) ?? throw new InvalidDataException("更新包缺少 update-manifest.json。");
                var manifest = ReadManifest(manifestEntry);
                ValidateManifest(manifest, Path.GetFileName(packageFile));
                files = BuildFileMap(manifest);
                ValidateArchiveEntries(archive, files);

                Directory.CreateDirectory(stage);
                log($"解压并校验 {files.Count} 个文件的 SHA-256…");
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
                log("校验通过，正在备份并替换项目文件…");
                foreach (var file in files.Values)
                {
                    var path = file.Path!;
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
                log("替换未完成，正在自动还原已处理文件…");
                RollBack(applied);
                throw;
            }

            var appliedDirectory = Path.Combine(inbox, "applied");
            Directory.CreateDirectory(appliedDirectory);
            var appliedPackage = Path.Combine(appliedDirectory, $"{DateTime.Now:yyyyMMdd-HHmmss}-{Path.GetFileName(packageFile)}");
            File.Move(packageFile, appliedPackage, overwrite: false);
            log("替换完成，更新包已归档，原文件备份已保留。");
            return UpdateResult.Successful;
        }
        catch (Exception error)
        {
            log($"更新已取消：{error.Message}");
            return new UpdateResult(false, error.Message);
        }
        finally
        {
            if (Directory.Exists(stage)) Directory.Delete(stage, recursive: true);
        }
    }

    private static UpdateManifest ReadManifest(ZipArchiveEntry entry)
    {
        using var stream = entry.Open();
        return JsonSerializer.Deserialize<UpdateManifest>(stream, new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
            ?? throw new InvalidDataException("更新清单格式无效。");
    }

    private static void ValidateManifest(UpdateManifest manifest, string packageFileName)
    {
        if (manifest.Format != PackageFormat || manifest.FormatVersion != PackageFormatVersion || manifest.Target != "DIYPackMaker")
            throw new InvalidDataException("更新包不是当前 DIYPackMaker 更新器支持的格式。");
        if (string.IsNullOrWhiteSpace(manifest.PackageName) || !string.Equals(manifest.PackageName, packageFileName, StringComparison.Ordinal))
            throw new InvalidDataException("更新清单中的 packageName 必须与更新包文件名完全一致。");
        if (manifest.Files is not { Count: > 0 } || manifest.Files.Count > MaxFileCount)
            throw new InvalidDataException("更新清单的文件数量无效。");
    }

    private static Dictionary<string, UpdateFile> BuildFileMap(UpdateManifest manifest)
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

    private static void ValidateArchiveEntries(ZipArchive archive, IReadOnlyDictionary<string, UpdateFile> files)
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

    private static string NormalizeRelativePath(string? path)
    {
        var value = (path ?? string.Empty).Replace('\\', '/').Trim('/');
        if (string.IsNullOrWhiteSpace(value) || value.Split('/').Any(part => part is "" or "." or "..") || Path.IsPathRooted(value))
            throw new InvalidDataException("更新包包含不安全的路径。");
        return value;
    }

    private static string ResolvePath(string root, string relativePath)
    {
        var fullRoot = Path.GetFullPath(root).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        var resolved = Path.GetFullPath(Path.Combine(fullRoot, relativePath.Replace('/', Path.DirectorySeparatorChar)));
        if (!resolved.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("更新包路径越出目标目录。");
        return resolved;
    }

    private static void EnsureAllowedTarget(string relativePath)
    {
        var root = relativePath.Split('/')[0];
        if (root.Equals(".git", StringComparison.OrdinalIgnoreCase)
            || root.Equals("local-resources", StringComparison.OrdinalIgnoreCase)
            || root.Equals("updatetmpfile", StringComparison.OrdinalIgnoreCase)
            || relativePath.StartsWith("tools/DIYPackMakerUpdater/", StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException($"更新包禁止覆盖受保护路径：{relativePath}");
    }

    private static string GetSha256(string file)
    {
        using var stream = File.OpenRead(file);
        return Convert.ToHexString(SHA256.HashData(stream));
    }

    private static void RollBack(IEnumerable<AppliedFile> files)
    {
        foreach (var file in files.Reverse())
        {
            if (file.Existed) File.Copy(file.BackupPath, file.DestinationPath, overwrite: true);
            else if (File.Exists(file.DestinationPath)) File.Delete(file.DestinationPath);
        }
    }
}

internal sealed class UpdateManifest
{
    public string? Format { get; set; }
    public int FormatVersion { get; set; }
    public string? Target { get; set; }
    public string? PackageName { get; set; }
    public List<UpdateFile>? Files { get; set; }
}

internal sealed class UpdateFile
{
    public string? Path { get; set; }
    public long Size { get; set; }
    public string? Sha256 { get; set; }
}

internal sealed record AppliedFile(string DestinationPath, string BackupPath, bool Existed);
internal sealed record UpdateResult(bool Success, string Message)
{
    public static readonly UpdateResult Successful = new(true, "完成");
}
