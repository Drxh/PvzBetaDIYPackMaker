using System.Windows.Forms;

namespace DIYPackMakerUpdater;

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new UpdaterForm());
    }
}
