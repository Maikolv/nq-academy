# Solo crea/actualiza esta tarea independiente. No toca NQ Academy - Puente.
[CmdletBinding(SupportsShouldProcess=$true)]param()
$ErrorActionPreference='Stop'
$scriptPost=Join-Path $PSScriptRoot 'postcierre.mjs'
$nodePost=(Get-Command node.exe -ErrorAction Stop).Source
$conhostPost=Join-Path $env:WINDIR 'System32\conhost.exe'
if(-not(Test-Path -LiteralPath $scriptPost)){throw 'Falta postcierre.mjs'}
$actionPost=New-ScheduledTaskAction -Execute $conhostPost -Argument ('--headless "'+$nodePost+'" "'+$scriptPost+'"') -WorkingDirectory (Split-Path $PSScriptRoot)
$triggerPost=@((New-ScheduledTaskTrigger -Daily -At '15:05'),(New-ScheduledTaskTrigger -AtLogOn -User ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name)))
$settingsPost=New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2)
$settingsPost.Priority=4
$principalPost=New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
if($PSCmdlet.ShouldProcess('NQ Academy - Postcierre','Registrar revisión silenciosa 15:05 e inicio de sesión')){
 Register-ScheduledTask -TaskName 'NQ Academy - Postcierre' -Action $actionPost -Trigger $triggerPost -Settings $settingsPost -Principal $principalPost -Force | Out-Null
}
