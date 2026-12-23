"""Apply to a clean 4c6b928a1516310f998e58520569762117c64063 checkout."""
import sys
from pathlib import Path

root = Path(sys.argv[1]) / 'BetterGenshinImpact'
new = root / 'GameTask/AutoGeniusInvokation/LunarTcgTask.cs'
changes = {}


def edit(name, *pairs):
    path = root / (name+'.cs')
    code = path.read_text(encoding='utf-8')
    for old, replacement in pairs:
        if code.count(old) != 1:
            raise SystemExit(f'不支持这个版本或已经应用过适配：{name}')
        code = code.replace(old, replacement)
    changes[path] = code


edit('Core/Script/Project/ScriptProject',
     ('BuildScriptEngine(PathingPartyConfig? partyConfig)',
      'BuildScriptEngine(PathingPartyConfig? partyConfig, Dispatcher dispatcher)'),
     ('libraryList.ToArray(), partyConfig);', 'libraryList.ToArray(), partyConfig, dispatcher);'),
     ('var engine = BuildScriptEngine(partyConfig);', '''var route = BetterGenshinImpact.GameTask.AutoGeniusInvokation.LunarTcgTask.Prepare(FolderName, ref code);
        var dispatcher = new Dispatcher(partyConfig!) { LunarRoute = route };
        var engine = BuildScriptEngine(partyConfig, dispatcher);'''))
edit('Core/Script/EngineExtend',
     ('object? config = null)', 'object? config = null, Dispatcher? dispatcher = null)'),
     ('"dispatcher", new Dispatcher(config)', '"dispatcher", dispatcher ?? new Dispatcher(config!)'))
edit('Core/Script/Dependence/Dispatcher',
     ('private readonly object _config;', '''private readonly object _config;
    internal LunarTcgTask? LunarRoute { get; init; }'''),
     ('case "AutoGeniusInvokation":', '''case "AutoGeniusInvokation":
                if (LunarRoute != null)
                {
                    await LunarRoute.Start(cancellationToken);
                    return null;
                }'''))
edit('ViewModel/Pages/TaskSettingsPageViewModel',
     ('''if (GetTcgStrategy(out var content))
        {
            return;
        }

        SwitchAutoGeniusInvokationEnabled = true;
        await new TaskRunner()
            .RunSoloTaskAsync(new AutoGeniusInvokationTask(new GeniusInvokationTaskParam(content)));
        SwitchAutoGeniusInvokationEnabled = false;''', '''ISoloTask? task;
        try { task = LunarTcgTask.Read(); }
        catch (System.Exception e) { Toast.Error("读取打牌设置失败：" + e.Message); return; }
        if (task == null)
        {
            if (GetTcgStrategy(out var content)) return;
            task = new AutoGeniusInvokationTask(new GeniusInvokationTaskParam(content));
        }
        SwitchAutoGeniusInvokationEnabled = true;
        try { await new TaskRunner().RunSoloTaskAsync(task); }
        finally { SwitchAutoGeniusInvokationEnabled = false; }'''))
if new.exists():
    raise SystemExit('LunarTcgTask.cs already exists')
changes[new] = Path(__file__).with_name(new.name).read_text(encoding='utf-8')
for file, text in changes.items():
    file.write_text(text, encoding='utf-8')
