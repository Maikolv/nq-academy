# Crea o actualiza «NQ Academy - Avisos Telegram»: posibles entradas, noticias y cortes durante Asia, Londres y Nueva York. Solo lee el puente; nunca envía órdenes.
# Dos horas por sesión (invierno y verano de EE. UU.): avisos-telegram.mjs espera a que toque y encadena las tres sesiones. Quitar: Unregister-ScheduledTask -TaskName 'NQ Academy - Avisos Telegram'
[CmdletBinding(SupportsShouldProcess=$true)]param()
$ErrorActionPreference='Stop'
$guion=Join-Path $PSScriptRoot 'avisos-telegram.mjs'
if(-not(Test-Path -LiteralPath $guion)){throw 'Falta avisos-telegram.mjs'}
$node=(Get-Command node.exe -ErrorAction Stop).Source
$yo=[System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$accion=New-ScheduledTaskAction -Execute (Join-Path $env:WINDIR 'System32\conhost.exe') -Argument ('--headless "'+$node+'" "'+$guion+'"') -WorkingDirectory (Split-Path $PSScriptRoot)
$horas=@('00:45','01:45','06:55','07:55','15:45','16:45' | ForEach-Object { New-ScheduledTaskTrigger -Daily -At $_ })+(New-ScheduledTaskTrigger -AtLogOn -User $yo)
$ajustes=New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -Priority 4 -ExecutionTimeLimit (New-TimeSpan -Hours 23) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$ajustes.Priority=7
$principal=New-ScheduledTaskPrincipal -UserId $yo -LogonType Interactive -RunLevel Limited
if($PSCmdlet.ShouldProcess('NQ Academy - Avisos Telegram','Registrar los avisos por Telegram')){
 Register-ScheduledTask -TaskName 'NQ Academy - Avisos Telegram' -Action $accion -Trigger $horas -Settings $ajustes -Principal $principal -Force | Out-Null
}
