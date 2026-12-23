// SPDX-License-Identifier: AGPL-3.0-or-later
using System;
using System.Dynamic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using BetterGenshinImpact.Core.Config;
using BetterGenshinImpact.Core.Script.Project;
using BetterGenshinImpact.GameTask.Common;
using Microsoft.Extensions.Logging;

namespace BetterGenshinImpact.GameTask.AutoGeniusInvokation;

internal sealed class LunarTcgTask(bool protect) : ISoloTask
{
    // TaskRunner uses this name to permit starting inside a duel.
    public string Name => "自动七圣召唤";
    private const string Weekly = "七圣召唤七日历练全自动";
    private const string Invite = "七圣召唤角色邀约全自动";

    internal static LunarTcgTask? Read()
    {
        var path = Global.Absolute(@"User\ScriptGroup\打牌.json");
        if (!File.Exists(path)) return null;
        return Parse(File.ReadAllText(path));
    }

    internal static LunarTcgTask? Parse(string json)
    {
        using var doc = JsonDocument.Parse(json, new JsonDocumentOptions { AllowTrailingCommas = true, CommentHandling = JsonCommentHandling.Skip });
        LunarTcgTask? route = null;
        bool seen = false;
        foreach (var row in doc.RootElement.GetProperty("projects").EnumerateArray())
        {
            if (row.GetProperty("type").GetString() != "Javascript" || row.GetProperty("folderName").GetString() != "LunarTCG") continue;
            if (seen) throw new InvalidDataException("打牌组只保留一个 LunarTCG 设置项");
            seen = true;
            if (row.TryGetProperty("jsScriptSettingsObject", out var opts) && opts.ValueKind == JsonValueKind.Object && Flag(opts, "replaceBuiltin"))
                route = new LunarTcgTask(Flag(opts, "protect"));
        }
        return route;
    }

    private static bool Flag(JsonElement opts, string key) => opts.TryGetProperty(key, out var v) &&
        (v.ValueKind == JsonValueKind.True || v.ValueKind == JsonValueKind.String && v.GetString() == "true");

    private static ScriptProject Project()
    {
        var project = new ScriptProject("LunarTCG");
        if (project.Manifest.Version != "0.17.0" || project.Manifest.Main != "main.js")
            throw new InvalidDataException("请安装匹配的 LunarTCG 0.17.0 后再接管");
        return project;
    }

    internal static LunarTcgTask? Prepare(string folder, ref string code)
    {
        if (folder is not (Weekly or Invite)) return null;
        var route = Read();
        if (route == null) return null;
        Project(); // Check before the parent navigates or starts a challenge.
        if (folder == Weekly) code = PrepareWeekly(code);
        return route;
    }

    // Only adapt the reviewed version in memory. Preserve the caller's navigation,
    // result detection and retry accounting without importing or rating other decks.
    internal static string PrepareWeekly(string code)
    {
        code = code.ReplaceLineEndings("\n");
        if (Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(code))) !=
            "C0431281B33B9F8575D107DF449F982F67B1DDCDD325DEECF419A7A9C177CF1B")
            throw new InvalidDataException("七日历练脚本版本已变，请关闭接管或更新适配后再试");
        var begin = code.IndexOf("// 尝试角色专用策略", StringComparison.Ordinal);
        var end = code.IndexOf("// 只有获胜才移除牌手", begin, StringComparison.Ordinal);
        return (code[..begin] + "[success, duration] = await Playcards({}, null, charOcrPos);\n    " + code[end..])
            .Replace("const success = await switchCardTeam(teamName, strategy.shareCode);", "const success = true;")
            .Replace("new SoloTask(\"AutoGeniusInvokation\", { strategy: strategy.content })", "new SoloTask(\"AutoGeniusInvokation\")")
            .Replace("if (!settings.defaultPartyName || !settings.overwritePartyName || settings.defaultPartyName == settings.overwritePartyName)", "if (false)")
            .Replace("allStrategy = scanCardStrategy();", "allStrategy = {};");
    }

    public async Task Start(CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        dynamic opts = new ExpandoObject();
        opts.lunarSingleDuel = true;
        opts.parentToken = ct;
        opts.protect = protect;
        TaskControl.Logger.LogInformation("LunarTCG 接管单局，请确认当前出战牌组为 AI11");
        await Project().ExecuteAsync((object)opts);
        ct.ThrowIfCancellationRequested();
    }
}
