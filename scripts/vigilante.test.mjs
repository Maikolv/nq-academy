import test from 'node:test';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
test('Vigilante: backoff real 10–300 s sin ejecutar el vigilante ni tocar tarea/puerto', {skip:process.platform!=='win32'},()=>{
 const f=fileURLToPath(new URL('../bridge/siempre.ps1',import.meta.url)).replace(/'/g,"''");
 const driver=`$t=$null;$e=$null;$a=[System.Management.Automation.Language.Parser]::ParseFile('${f}',[ref]$t,[ref]$e);if($e.Count){exit 1};$fn=$a.Find({param($n)$n -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq 'Get-ReintentoPuente'},$true);Invoke-Expression $fn.Extent.Text;((0..8|ForEach-Object{Get-ReintentoPuente $_})-join ',')`;
 const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',driver],{encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),'10,20,40,80,160,300,300,300,300');
});
