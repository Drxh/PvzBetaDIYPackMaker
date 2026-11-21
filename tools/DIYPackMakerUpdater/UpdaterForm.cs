using System.Diagnostics;

namespace DIYPackMakerUpdater;

/// <summary>常驻显示更新流程；只有符合规则且文件稳定的更新包才会交给更新引擎。</summary>
internal sealed class UpdaterForm : Form
{
    private readonly Label _status = new();
    private readonly TextBox _log = new();
    private readonly Button _scanButton = new();
    private readonly System.Windows.Forms.Timer _scanTimer = new() { Interval = 1500 };
    private readonly Dictionary<string, string> _failedPackages = new(StringComparer.OrdinalIgnoreCase);
    private FileSystemWatcher? _watcher;
    private string? _projectRoot;
    private bool _isProcessing;

    public UpdaterForm()
    {
        Text = "DIYPackMaker 一键更新";
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(660, 430);
        Size = new Size(760, 520);
        BackColor = Color.FromArgb(22, 25, 34);
        ForeColor = Color.FromArgb(234, 238, 248);
        Font = new Font("Microsoft YaHei UI", 9F);

        var heading = new Label
        {
            Dock = DockStyle.Top,
            Height = 55,
            Padding = new Padding(18, 13, 18, 0),
            Text = "DIYPackMaker 更新器\r\n正在持续监听 updatetmpfile…",
            Font = new Font("Microsoft YaHei UI", 11F, FontStyle.Bold),
        };
        _status.Dock = DockStyle.Top;
        _status.Height = 31;
        _status.Padding = new Padding(18, 6, 18, 0);
        _status.ForeColor = Color.FromArgb(155, 214, 255);
        _log.Dock = DockStyle.Fill;
        _log.ReadOnly = true;
        _log.Multiline = true;
        _log.ScrollBars = ScrollBars.Vertical;
        _log.BorderStyle = BorderStyle.FixedSingle;
        _log.BackColor = Color.FromArgb(15, 18, 26);
        _log.ForeColor = Color.FromArgb(220, 225, 238);
        _log.Font = new Font("Consolas", 9F);
        _log.Margin = new Padding(16, 4, 16, 8);

        _scanButton.Text = "立即扫描";
        _scanButton.AutoSize = true;
        _scanButton.Click += async (_, _) => await ScanInboxAsync(force: true);
        var openInboxButton = new Button { Text = "打开更新目录", AutoSize = true };
        openInboxButton.Click += (_, _) => OpenFolder("updatetmpfile");
        var openPromptButton = new Button { Text = "打开 AI 提示词", AutoSize = true };
        openPromptButton.Click += (_, _) => OpenFile("给AI的更新包任务提示词.md");
        var footer = new FlowLayoutPanel
        {
            Dock = DockStyle.Bottom,
            Height = 48,
            FlowDirection = FlowDirection.RightToLeft,
            Padding = new Padding(12, 8, 12, 8),
            BackColor = Color.FromArgb(29, 33, 44),
        };
        footer.Controls.AddRange([_scanButton, openInboxButton, openPromptButton]);
        Controls.Add(_log);
        Controls.Add(_status);
        Controls.Add(heading);
        Controls.Add(footer);

        Shown += async (_, _) => await StartWatchingAsync();
        FormClosed += (_, _) => _watcher?.Dispose();
        _scanTimer.Tick += async (_, _) => await ScanInboxAsync();
    }

    private async Task StartWatchingAsync()
    {
        _projectRoot = UpdateEngine.FindProjectRoot();
        if (_projectRoot is null)
        {
            SetStatus("无法定位 DIYPackMaker 根目录。", isError: true);
            WriteLog("请保持更新器位于 tools\\DIYPackMakerUpdater 中。");
            return;
        }
        var inbox = Path.Combine(_projectRoot, "updatetmpfile");
        Directory.CreateDirectory(inbox);
        _watcher = new FileSystemWatcher(inbox, "*.zip")
        {
            IncludeSubdirectories = false,
            NotifyFilter = NotifyFilters.FileName | NotifyFilters.Size | NotifyFilters.LastWrite,
            EnableRaisingEvents = true,
        };
        _watcher.Created += (_, _) => BeginInvoke(ScanInboxSoon);
        _watcher.Changed += (_, _) => BeginInvoke(ScanInboxSoon);
        _watcher.Renamed += (_, _) => BeginInvoke(ScanInboxSoon);
        WriteLog($"已监听：{inbox}");
        WriteLog("等待符合命名规则的更新包：DIYPackMaker_Update_v版本_YYYYMMDD-HHMMSS.zip");
        _scanTimer.Start();
        await ScanInboxAsync(force: true);
    }

    private void ScanInboxSoon() => _ = ScanInboxAsync();

    private async Task ScanInboxAsync(bool force = false)
    {
        if (_isProcessing || _projectRoot is null) return;
        var inbox = Path.Combine(_projectRoot, "updatetmpfile");
        var packages = Directory.EnumerateFiles(inbox, "*.zip", SearchOption.TopDirectoryOnly)
            .Where(path => UpdateEngine.IsSupportedPackageName(Path.GetFileName(path)))
            .ToArray();
        if (packages.Length == 0)
        {
            SetStatus("等待更新包…");
            return;
        }
        if (packages.Length > 1)
        {
            SetStatus("检测到多个合规更新包；请只保留一个。", isError: true);
            return;
        }
        var packageFile = packages[0];
        var signature = GetPackageSignature(packageFile);
        if (!force && _failedPackages.TryGetValue(packageFile, out var failedSignature) && failedSignature == signature) return;
        if (!await IsPackageReadyAsync(packageFile))
        {
            SetStatus("检测到更新包，等待文件写入完成…");
            return;
        }

        _isProcessing = true;
        _scanButton.Enabled = false;
        SetStatus($"正在处理：{Path.GetFileName(packageFile)}");
        WriteLog($"检测到更新包：{Path.GetFileName(packageFile)}");
        var result = await Task.Run(() => UpdateEngine.Apply(_projectRoot, packageFile, WriteLog));
        _isProcessing = false;
        _scanButton.Enabled = true;
        if (result.Success)
        {
            _failedPackages.Remove(packageFile);
            SetStatus("更新完成，继续等待下一个更新包。");
            WriteLog("更新完成，已继续监听更新目录。");
        }
        else
        {
            _failedPackages[packageFile] = signature;
            SetStatus($"更新失败：{result.Message}", isError: true);
            WriteLog("更新包已保留；修正或替换该文件后，工具会自动重新读取。");
        }
    }

    private static async Task<bool> IsPackageReadyAsync(string packageFile)
    {
        try
        {
            var first = GetPackageSignature(packageFile);
            await Task.Delay(700);
            var second = GetPackageSignature(packageFile);
            using var stream = new FileStream(packageFile, FileMode.Open, FileAccess.Read, FileShare.None);
            return first == second && stream.Length > 0;
        }
        catch (IOException) { return false; }
        catch (UnauthorizedAccessException) { return false; }
    }

    private static string GetPackageSignature(string packageFile)
    {
        var info = new FileInfo(packageFile);
        return $"{info.Length}:{info.LastWriteTimeUtc.Ticks}";
    }

    private void OpenFolder(string relativePath)
    {
        if (_projectRoot is null) return;
        Process.Start(new ProcessStartInfo { FileName = Path.Combine(_projectRoot, relativePath), UseShellExecute = true });
    }

    private static void OpenFile(string fileName) => Process.Start(new ProcessStartInfo { FileName = Path.Combine(AppContext.BaseDirectory, fileName), UseShellExecute = true });

    private void SetStatus(string text, bool isError = false)
    {
        _status.Text = text;
        _status.ForeColor = isError ? Color.FromArgb(255, 166, 166) : Color.FromArgb(155, 214, 255);
    }

    private void WriteLog(string message)
    {
        if (InvokeRequired)
        {
            BeginInvoke(() => WriteLog(message));
            return;
        }
        _log.AppendText($"[{DateTime.Now:HH:mm:ss}] {message}{Environment.NewLine}");
        _log.SelectionStart = _log.TextLength;
        _log.ScrollToCaret();
    }
}
