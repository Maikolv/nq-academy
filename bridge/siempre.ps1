# Mantiene abierto el puente local con grabación: si se cierra, lo vuelve a abrir a los 10 segundos.
# Lo arranca la tarea programada «NQ Academy - Puente» al iniciar sesión en Windows (ver docs/PLAN_POR_FASES.md). Solo lectura.
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path $PSScriptRoot -Parent)
while ($true) {
  node bridge\puente.mjs --grabar C:\datos-locales\eventos 2>> C:\datos-locales\puente.log | Out-Null # con el puerto ocupado (ya hay un puente) sale al instante y se reintenta
  Start-Sleep -Seconds 10
}
