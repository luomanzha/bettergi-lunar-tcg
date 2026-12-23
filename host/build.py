"""Publish only the client into a separate directory. Use a disposable source checkout."""
import re
import subprocess
import sys
from pathlib import Path

source = Path(sys.argv[1]).resolve()
output = Path(sys.argv[2]).resolve()
project = source / 'BetterGenshinImpact/BetterGenshinImpact.csproj'
# This helper is a separately installed executable, not a linked dependency.
# Building it with the client's single-file settings causes NETSDK1151.
text, count = re.subn(r'<ProjectReference Include="\.\.\\MultiplayerHoeingAssistant\\MultiplayerHoeingAssistant\.csproj"[^>]+/>', '', project.read_text(encoding='utf-8'))
if count != 1 or output.exists():
    raise SystemExit('请使用匹配版本的全新源码和未占用的输出目录')
subprocess.run([sys.executable, Path(__file__).with_name('apply.py'), source], check=True)
project.write_text(text, encoding='utf-8')
subprocess.run(['dotnet', 'publish', project, '-c', 'Release', '-r', 'win-x64', '--self-contained', 'false',
                '-p:EnableWindowsTargeting=true', '-p:Platform=x64', '-p:DeployToBgiTools=false',
                '-p:PublishSingleFile=true', '-p:DebugType=None', '-p:DebugSymbols=false',
                '-p:Version=0.68.0', '-p:InformationalVersion=0.68.0+lcb.23.3-NexusBGI-fix6-test.Lunar17',
                '-o', output], check=True)
(output / 'BetterGI.exe').rename(output / 'BetterGI.Lunar.exe')
