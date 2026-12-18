# Mantiene abierto el puente local con grabación: si se cierra, lo vuelve a abrir a los 10 segundos.
# Lo arranca la tarea programada «NQ Academy - Puente» al iniciar sesión en Windows (ver docs/PLAN_POR_FASES.md). Solo lectura.
# La tarea lo lanza con «conhost.exe --headless»: sin eso Windows abría una ventana de Terminal vacía y, al cerrarla, se cerraba el puente (0xC000013A, 17 y 18-dic).
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path $PSScriptRoot -Parent)
$registro = 'C:\datos-locales\puente-registro.log'
function Anotar($t) { Add-Content -Path $registro -Encoding utf8 -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $t) }
Anotar 'vigilante arrancado'
while ($true) {
  $ocupado = [bool](Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue)
  if (-not $ocupado) {
    Anotar 'puente arrancado'
    # cmd guarda los mensajes de node tal cual; PowerShell 5.1 los envolvía como errores ilegibles
    cmd /c "node bridge\puente.mjs --grabar C:\datos-locales\eventos 2>> C:\datos-locales\puente.log"
    Anotar "puente cerrado (codigo $LASTEXITCODE)"
  }
  Start-Sleep -Seconds 10
}
