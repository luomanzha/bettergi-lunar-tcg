using BetterGenshinImpact.Core.Config;
using BetterGenshinImpact.Core.Script.Project;
using BetterGenshinImpact.GameTask.AutoGeniusInvokation;
using System.Text.Json;

static void Check(bool value) { if (!value) throw new InvalidOperationException(); }
static string Group(object flag) => JsonSerializer.Serialize(new { projects = new[] {
    new {type="Javascript", folderName="LunarTCG", status="Disabled", jsScriptSettingsObject=new {replaceBuiltin=flag, protect=true}}
}});
var file = Global.Config = Path.GetTempFileName();
try
{
    var weekly = File.ReadAllText(args[0]);
    var invite = File.ReadAllText(args[1]);
    var code = weekly;
    File.WriteAllText(file,Group(false));
    Check(LunarTcgTask.Prepare("七圣召唤七日历练全自动",ref code)==null && code==weekly);
    Check(LunarTcgTask.Prepare("七圣召唤角色邀约全自动",ref code)==null && LunarTcgTask.Read()==null);
    Check(LunarTcgTask.Parse(Group("false"))==null);
    File.WriteAllText(file,Group(true));
    Check(LunarTcgTask.Prepare("LunarTCG",ref code)==null && LunarTcgTask.Prepare("other",ref code)==null);
    var task = LunarTcgTask.Prepare("七圣召唤七日历练全自动",ref code)!;
    Check(!code.Contains("await switchCardTeam(") && !code.Contains("await reportEfficiencyIfEnabled(") && code.Contains("await checkChallengeResults()"));
    File.WriteAllText(args[2],code);
    await task.Start(default);
    try { LunarTcgTask.PrepareWeekly(weekly+" "); throw new Exception(); } catch(InvalidDataException) {}
    code=invite;
    await LunarTcgTask.Prepare("七圣召唤角色邀约全自动",ref code)!.Start(default);
    Check(code==invite);
    var solo=LunarTcgTask.Read()!;
    Check(solo.Name=="自动七圣召唤");
    await solo.Start(default);
    try { await solo.Start(new CancellationToken(true)); throw new Exception(); } catch(OperationCanceledException) {}
    Check(ScriptProject.Count==3);
    ScriptProject.Version="0.16.0";
    try { await solo.Start(default); throw new Exception(); } catch(InvalidDataException) {}
    Console.WriteLine("PASS three routes, off, isolation, version guards, cancellation");
}
finally { File.Delete(file); }
namespace BetterGenshinImpact.Core.Config { static class Global { public static string Config=""; public static string Absolute(string _) => Config; } }
namespace BetterGenshinImpact.GameTask { interface ISoloTask { string Name{get;} Task Start(CancellationToken ct); } }
namespace BetterGenshinImpact.GameTask.Common { static class TaskControl { public static class Logger { public static void LogInformation(string _){} } } }
namespace Microsoft.Extensions.Logging { }
namespace BetterGenshinImpact.Core.Script.Project {
    class ScriptProject(string folder) {
        public static string Version="0.17.0";
        public static int Count;
        public (string Main,string Version) Manifest => ("main.js", Version);
        public Task ExecuteAsync(dynamic opts) {
            if(folder!="LunarTCG" || !opts.lunarSingleDuel || !opts.protect || opts.parentToken.IsCancellationRequested) throw new Exception();
            Count++;
            return Task.CompletedTask;
        }
    }
}
