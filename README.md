# BetterGI 七圣召唤单局助手

0.17.0 测试版，适用于简体中文、键鼠、1920×1080 的标准单人 NPC 对局。使用[指定牌组](league13/bettergi/牌组.txt)。优菈施放元素爆发时可能无法确认预览，此时会停止，需手动继续。暂未验证稳定打完整局。

## 使用

- [客户端适配](host/README.md)让「打牌」组的两个脚本和独立任务共用一个开关。仅安装仓库 JS 无法改变内置入口。
- [BetterGI 脚本仓库测试分支](https://github.com/luomanzha/bettergi-scripts-list/tree/feat/lunar-tcg/repo/js/LunarTCG) 提供纯 JS 版本。安装 LunarTCG 后，从大世界启动，五分钟内手动进入初始手牌。详见[脚本说明](SCRIPT.md)。
- 希望进局后再运行的茶包版用户，可以构建带 .NET 辅助程序的[完整版](league13/bettergi/README.md)，在调度器选择「七圣AI·起手接管」。该入口通过 Shell 任务执行本机程序，和仓库纯 JS 版分开安装。不要同时运行两个入口。

## 构建和验证

使用 Python 3.10+ 和 Node.js 22，从当前目录运行。将下方的 scripts 替换为本地 bettergi-scripts-list 仓库目录，首次导出请选择尚未包含 LunarTCG 的工作树。

~~~sh
python repository.py scripts
cd scripts
python build/validate.py repo/js/LunarTCG --js
node build/dev_deploy.js LunarTCG ../test
cd ..
node test-repository.mjs test/User/JsScript/LunarTCG
~~~

校验工具依赖 chardet、packaging、semver。提交的模块使用 Prettier 3.5.3 格式化，行宽 110，保留 data.js 的原始采样数据格式。测试使用模拟输入，不操作游戏。可选的第二个参数为本地决策样本路径。

完整版构建见[开发说明](league13/bettergi/DEVELOPMENT.md)。第三方运行库、私人截图、日志和训练环境不随源码发布。请自行准备相同版本的依赖。禁止将对战日志和账号信息提交至公开仓库。

## 来源与许可

项目代码采用 AGPL-3.0-or-later，见 [LICENSE](LICENSE)。实验使用 [retaim-invokation](https://github.com/piovium/retaim-invokation) 模拟器、[BetterGI](https://github.com/babalae/better-genshin-impact) 与茶包版。酒馆定位参考「打牌一条龙」3.0.1。游戏画面局部模板仅用于界面识别，游戏素材权利归原权利人所有。
