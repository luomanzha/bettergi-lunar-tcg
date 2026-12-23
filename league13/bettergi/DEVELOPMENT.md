# 七圣召唤 AI 0.16.0 开发说明

用户操作见 README.md。获取源码后在根目录运行以下命令，使用 Python 3、Node.js 22 和 .NET 8 SDK。

~~~sh
python league13/bettergi/build.py --out dist --lib lib
node --check dist/BetterGI-LunarDeck16/User/JsScript/LunarDeck16/main.js
node league13/bettergi/test.cjs dist/BetterGI-LunarDeck16
~~~

仅构建纯 JS 包时省略 --lib lib，使用新的输出目录。完整构建需自行把 ClearScript.Core、ClearScript.V8、ClearScript.V8.ICUData、Microsoft.Windows.SDK.NET、WinRT.Runtime、OpenCvSharp、Newtonsoft.Json 七个托管 DLL 放在 lib 目录，版本应与目标 BetterGI 兼容。运行时需从茶包版 BetterGI 根目录读取两个 Windows 原生库。安装时仅合并完整版内的 User 目录。install.ps1 与完整版 ZIP 放在同一目录，传入 -Root 指向 BetterGI 根目录时会先检查冲突，再复制并校验文件。

## 代码结构

- core.js 包含 AI11 权重、卡牌识别、局面评估、动作选择和对局循环。start.js 验证起手画面。
- challenge.js 和 tavern.js 负责酒馆交互。entry.js 选择入口、检查停止信号并释放图像资源。settings.json 定义 JS 设置。
- host/Program.cs 提供局内加载、截图、OCR 和键鼠接口。--check 阻止输入。--group 用于调度器重定向输入的环境。--replay 只读本地样本，禁止操作游戏。
- build.py 拼接 JS，生成清单、配置组和校验文件。不要直接修改生成的 main.js。
- test.cjs 校验文件、模拟入口并调用 league13/test.js 的对局测试。第二个位置参数可传入私有 frames.json 做策略回归。未提供该文件时跳过这一项。
- Windows 回放需要将构建生成的 replay.js 放入临时项目的 JS 目录，同目录放置 replay.js 中列出的六张私有画面，再从该副本运行 dotnet User/LunarDeckHost16/Duel.dll --replay。截图与策略测试数据不随源码分发。
