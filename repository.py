"""Export the standalone JS edition to an empty BetterGI repository package."""
import json
import shutil
import sys
from pathlib import Path

src = Path(__file__).resolve().parent / 'league13/bettergi'
out = Path(sys.argv[1]) / 'repo/js/LunarTCG'
modules = out / 'src'
modules.mkdir(parents=True, exist_ok=True)
shutil.copytree(src/'assets', out/'Assets/RecognitionObject', dirs_exist_ok=True)
shutil.copyfile(src/'牌组.txt', out/'牌组.txt')
shutil.copyfile(src.parent.parent/'SCRIPT.md', out/'README.md')

def read(name):
    return (src/(name+'.js')).read_text(encoding='utf-8')

def write(name, obj):
    (out/name).write_text(json.dumps(obj, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')

write('manifest.json', dict(manifest_version=1, name='七圣召唤单局助手', version='0.17.0',
      bgi_version='0.68.0', authors=[dict(name='luomanzha', links='https://github.com/luomanzha')],
      description='单人 NPC 对局，限优菈、丘丘岩盔王、黑蛇骑士。默认等待手动进入初始手牌。简中键鼠 1920×1080，F8 停止。',
      main='main.js', settings_ui='settings.json'))
settings = json.loads((src/'settings.json').read_text(encoding='utf-8'))
settings[0]['default'] = '等待开局'
settings.insert(1,dict(name='replaceBuiltin',type='checkbox',label='替换内置七圣召唤（需适配版客户端，仅读取「打牌」组的此项，先选 AI11 牌组）',default=False))
write('settings.json',settings)

def module(name, text, exports):
    content = '// SPDX-License-Identifier: AGPL-3.0-or-later\n'+text.strip()+'\nexport { '+exports+' };\n'
    (modules/(name+'.js')).write_text(content, encoding='utf-8')

core = read('core')
data = core[core.index('const templates='):core.index('const unpack=')]
module('data', '// 识别模板、牌组与策略权重。字符串是图像采样数据。\n'+data, 'templates,model')
core = core.replace(data,'')
a,b = core.index('function choose('),core.index('const fullArt=')
module('policy', 'import {model} from "./data.js";\n'+core[a:b], 'centers,els,maxHp,same,matchCount,startState,plan,commit,choose')
core = core[:a]+core[b:]
vision, pilot = core.split('function actionLabel(')
near = next(line for line in pilot.splitlines() if line.startswith('function near('))
vision = vision.replace("name+'.png'", "'Assets/RecognitionObject/'+name+'.png'")
vision = '\n'.join(line for line in vision.splitlines() if not line.startswith('// SPDX-'))
module('vision','''import {templates,model} from "./data.js";
import {centers,els,maxHp} from "./policy.js";
import {trace14} from "./trace.js";
'''+vision+'\n'+near+'\n'+read('start'), 'resources,hits,near,observe,isOpening,dist,library,board,cardDialog,orderedDice,switchPanel')
module('pilot','''import {centers,same,matchCount,startState,plan,commit} from "./policy.js";
import {near,dist,library} from "./vision.js";
function actionLabel('''+pilot.replace(near,''), 'pilot,fingerprint')
entry = read('entry')
trace = next(line for line in entry.splitlines() if line.startswith('function trace14('))
module('trace',trace,'trace14')
entry = entry[entry.index('let hook='):].replace(trace,'').replace(' if(direct)duelBridge.Guard();','').replace('direct?{checkOnly:duelBridge.CheckOnly}:','').replace('if(!direct){','{').replace("opts.mode??'起手接管'", "opts.mode??'等待开局'")
module('session','''import {isOpening,resources,observe,hits,near} from "./vision.js";
import {pilot,fingerprint} from "./pilot.js";
import {trace14} from "./trace.js";
'''+read('challenge')+'\n'+read('tavern')+'\n'+entry.replace('try{await run()}', 'async function start(){\ntry{await run()}')+'\n}', 'start')
(out/'main.js').write_text('import { start } from "./src/session.js";\nstart();\n',encoding='utf-8')
