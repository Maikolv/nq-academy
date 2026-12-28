# Crea o actualiza «NQ Academy - Abrir sesion»: abre academia, Tradesea y ATAS antes de Asia, Londres y Nueva York. No toca las demás tareas.
# Hay dos horas por sesión (invierno y verano de EE. UU.): abrir-sesion.mjs decide con el calendario si toca. Quitar: Unregister-ScheduledTask -TaskName 'NQ Academy - Abrir sesion'
[CmdletBinding(SupportsShouldProcess=$true)]param()
$ErrorActionPreference='Stop'
$guion=Join-Path $PSScriptRoot 'abrir-sesion.mjs'
if(-not(Test-Path -LiteralPath $guion)){throw 'Falta abrir-sesion.mjs'}
$node=(Get-Command node.exe -ErrorAction Stop).Source
$yo=[System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$accion=New-ScheduledTaskAction -Execute (Join-Path $env:WINDIR 'System32\conhost.exe') -Argument ('--headless "'+$node+'" "'+$guion+'"') -WorkingDirectory (Split-Path $PSScriptRoot)
$horas=@('00:40','01:40','07:10','08:10','15:40','16:40' | ForEach-Object { New-ScheduledTaskTrigger -Daily -At $_ })+(New-ScheduledTaskTrigger -AtLogOn -User $yo)
$ajustes=New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
$ajustes.Priority=4
$principal=New-ScheduledTaskPrincipal -UserId $yo -LogonType Interactive -RunLevel Limited
if($PSCmdlet.ShouldProcess('NQ Academy - Abrir sesion','Registrar la apertura automática')){
 Register-ScheduledTask -TaskName 'NQ Academy - Abrir sesion' -Action $accion -Trigger $horas -Settings $ajustes -Principal $principal -Force | Out-Null
}
