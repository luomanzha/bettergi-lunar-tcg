"""Build the native JS package and optional tea-edition scheduler bundle."""
import argparse, hashlib, json, shutil, subprocess, tempfile, zipfile
from pathlib import Path
src=Path(__file__).resolve().parent
version='0.16.0'
project='LunarDeck16'
host='LunarDeckHost16'

def write(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

def archive(path,folder,base):
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
        for f in sorted(folder.rglob('*')):
            if f.is_file(): z.write(f,f.relative_to(base))

def scheduler(user,idx,label,command=None,opts=None):
    name='七圣AI·'+label
    task=dict(index=1,type='Shell' if command else 'Javascript',status='Enabled',schedule='Daily',runNum=1,
              name=command or project,folderName='' if command else project,jsScriptSettingsObject=opts or {},allowJsNotification=False)
    cfg={'pathingConfig':{'enabled':False},'enableShellConfig':bool(command)}
    if command:cfg['shellConfig']=dict(disable=False,timeout=2100,noWindow=True,output=True)
    write(user/'ScriptGroup'/(name+'.json'),dict(index=idx,name=name,config=cfg,projects=[task]))

def build(o,tmp):
    user=tmp/'User';js=user/'JsScript'/project;js.mkdir(parents=True)
    parts=[(src/f).read_text(encoding='utf-8') for f in ('core.js','start.js','challenge.js','tavern.js','entry.js')]
    bundle='(async function(){\n'+'\n'.join(parts)+'\n})()'
    assert not any(x in bundle for x in ('import ','export ','focus.json','challenge.json','foreground()'))
    assert (src/'牌组.txt').read_text(encoding='utf-8-sig').splitlines()[0] in parts[0]
    (js/'main.js').write_text(bundle,encoding='utf-8')
    for path in [*sorted((src/'assets').glob('*.png')),src/'README.md',src/'牌组.txt',src/'settings.json']:
        shutil.copyfile(path,js/path.name)
    write(js/'manifest.json',dict(manifest_version=1,name='七圣召唤 AI · 单局助手',version=version,authors=[dict(name='龙娘')],main='main.js',settings_ui='settings.json',description='手动进局后接管初始手牌，或由酒馆自动挑战。茶包版局内启动请用调度器「七圣AI·起手接管」。简中键鼠 1920×1080，F8 停止。'))
    archive(o.out/'LunarDeck16-JS.zip',js,js.parent)
    if o.lib:
        app=user/host;work=tmp/'compile';shutil.copytree(src/'host',work,ignore=shutil.ignore_patterns('obj','bin','lib'))
        (work/'lib').mkdir()
        for dll in ['ClearScript.Core','ClearScript.V8','ClearScript.V8.ICUData','Microsoft.Windows.SDK.NET','WinRT.Runtime','OpenCvSharp','Newtonsoft.Json']:
            shutil.copy(o.lib/(dll+'.dll'),work/'lib')
        subprocess.run([o.dotnet,'build',str(work/'Duel.csproj'),'-c','Release','-o',str(app),'--nologo'],check=True)
        (app/'Duel.pdb').unlink(missing_ok=True)
        (user/'ScriptGroup').mkdir()
        cmd=r'"%ProgramFiles%\dotnet\dotnet.exe" "User\LunarDeckHost16\Duel.dll" --group'
        scheduler(user,18,'起手接管',cmd)
        scheduler(user,19,'只读检查',cmd+' --check')
        scheduler(user,20,'等待开局',opts=dict(mode='等待开局'))
        scheduler(user,21,'酒馆挑战',opts=dict(mode='酒馆挑战',opponent='深渊咏者',difficulty='友好对局',protect=False,travel=False,checkOnly=False))
        for label,extra in [('开始自动打牌',''),('仅检查起手',' --check')]:
            (app/(label+'.cmd')).write_bytes(('@echo off\r\n"%ProgramFiles%\\dotnet\\dotnet.exe" "%~dp0Duel.dll"'+extra+'\r\nif errorlevel 1 pause\r\n').encode('ascii'))
    out=o.out/'BetterGI-LunarDeck16';out.mkdir(exist_ok=True)
    # Only generated artifacts belong in the release folder. Never include logs or user settings.
    if (out/'User').exists():
        if not (out/'SHA256SUMS').exists():raise RuntimeError('请选择新的构建目录')
        for f in (out/'User').rglob('*'):
            if f.is_file() and not (tmp/f.relative_to(out)).is_file():raise RuntimeError('请保留旧目录，选择新的构建目录')
    shutil.copytree(user,out/'User',dirs_exist_ok=True)
    shutil.copyfile(src/'README.md',out/'README.md')
    paths=sorted(p for p in out.rglob('*') if p.is_file() and p.name!='SHA256SUMS')
    (out/'SHA256SUMS').write_text(''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.relative_to(out).as_posix()+'\n' for p in paths),encoding='utf-8')
    if o.lib:archive(o.out/'BetterGI-LunarDeck16.zip',out,out.parent)
    (o.out/'replay.js').write_text(bundle[:bundle.index('try{await run()}')]+(src/'replay.js').read_text(encoding='utf-8')+'\n})()',encoding='utf-8')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--out',type=Path,default=src/'dist');parser.add_argument('--lib',type=Path)
    parser.add_argument('--dotnet',default='dotnet');o=parser.parse_args();o.out.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory() as t:build(o,Path(t))
