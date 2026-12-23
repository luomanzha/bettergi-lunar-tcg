param([string]$Root='D:\LCBGI\BetterGI',[switch]$Replay,[string]$ExpectedHash)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new()
$archive=Join-Path $PSScriptRoot 'BetterGI-LunarDeck16.zip'
if($ExpectedHash -and (Get-FileHash $archive).Hash -ne $ExpectedHash){throw 'Unexpected ZIP hash'}
$work=Join-Path $env:TEMP ('LunarDeck16-'+[guid]::NewGuid())
$pkg=Join-Path $work 'BetterGI-LunarDeck16'
foreach($item in 'User\JsScript','User\ScriptGroup','OpenCvSharpExtern.dll','ClearScriptV8.win-x64.dll'){
 if(!(Test-Path (Join-Path $Root $item))){throw "Missing $item"}
}
if(!(& "$env:ProgramFiles\dotnet\dotnet.exe" --list-runtimes | Select-String '^Microsoft.NETCore.App 8\.')){throw 'Requires .NET 8 x64'}
function Test-PackageFiles($base){
 $count=0
 foreach($line in Get-Content "$pkg\SHA256SUMS" -Encoding UTF8){
  $hash,$name=$line -split '  ',2
  if($base -ne $pkg -and !$name.StartsWith('User/')){continue}
  if((Get-FileHash -LiteralPath (Join-Path $base $name)).Hash -ne $hash){throw "Mismatch: $name"}
  $count++
 }
 Write-Output "Verified $count files"
}
New-Item -Type Directory $work | Out-Null
try{
 Expand-Archive -LiteralPath $archive -DestinationPath $work
 Test-PackageFiles $pkg
 if($Replay){
  $frames=Join-Path $PSScriptRoot 'LunarDeck16-frames-2212.zip'
  $script=Join-Path $PSScriptRoot 'LunarDeck16-replay-2212.js'
  $js="$pkg\User\JsScript\LunarDeck16"
  Expand-Archive $frames $js
  Copy-Item $script "$js\replay.js"
  foreach($dll in 'OpenCvSharpExtern.dll','ClearScriptV8.win-x64.dll'){Copy-Item "$Root\$dll" $pkg}
  $command=Get-ChildItem "$pkg\User\ScriptGroup\*.json" | ForEach-Object {Get-Content $_.FullName -Raw -Encoding UTF8 | ConvertFrom-Json} | Where-Object index -eq 18
  $cmd=$command.projects[0].name
  if(!$cmd.EndsWith(' --group')){throw 'Invalid group'}
  $p=New-Object System.Diagnostics.Process
  $p.StartInfo.FileName='cmd.exe'
  $p.StartInfo.Arguments='/c @echo off & '+$cmd+' --replay'
  $p.StartInfo.WorkingDirectory=$pkg
  $p.StartInfo.UseShellExecute=$false
  $p.StartInfo.RedirectStandardInput=$true
  $p.StartInfo.RedirectStandardOutput=$true
  $p.StartInfo.CreateNoWindow=$true
  [void]$p.Start()
  $p.WaitForExit()
  $output=$p.StandardOutput.ReadToEnd()
  $output
  if($p.ExitCode -ne 0 -or $output -notmatch 'end endDialog endDialog'){throw 'Replay failed'}
  $p.Dispose()
  return
 }
 $paths=@('User\JsScript\LunarDeck16','User\LunarDeckHost16')
 $paths+=@(Get-ChildItem "$pkg\User\ScriptGroup\*.json" | ForEach-Object {'User\ScriptGroup\'+$_.Name})
 if($paths.Count -ne 6){throw 'Missing groups'}
 foreach($path in $paths){if(Test-Path -LiteralPath "$Root\$path"){throw "Already exists: $path"}}
 $added=@()
 try{
  foreach($path in $paths){Copy-Item -LiteralPath "$pkg\$path" -Destination "$Root\$path" -Recurse;$added+=$path}
  Test-PackageFiles $Root
 }catch{
  foreach($path in $added){Remove-Item -LiteralPath "$Root\$path" -Recurse -Force}
  throw
 }
 Write-Output "Installed in $Root"
}finally{Remove-Item -LiteralPath $work -Recurse -Force}
