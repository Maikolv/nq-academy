# Repite un día grabado en el puerto 8766 (el puente en vivo de 8765 sigue funcionando) y abre la página de práctica.
#   .\bridge\repetir.ps1                      el último día grabado
#   .\bridge\repetir.ps1 -Dia 2026-12-16 -Desde 09:30
# Solo lee archivos de tu equipo. No hay órdenes ni cuentas: pausa y velocidad se controlan desde la página.
# Nombre: las nuevas grabaciones usan dia LOCAL (UTC-6 en este equipo). Las del 16 y 17-dic
# conservan su nombre de dia UTC; no se renombran. -Dia selecciona el nombre literal del archivo.
# -Desde sigue en hora de Nueva York, no en la hora del nombre del archivo.
param([string]$Dia = '', [string]$Desde = '', [string]$Carpeta = 'C:\datos-locales\eventos', [switch]$SinNavegador)
$archivos = Get-ChildItem $Carpeta -Filter 'eventos-*.jsonl' -ErrorAction SilentlyContinue | Sort-Object Name
if ($Dia) { $archivos = $archivos | Where-Object { $_.Name -eq "eventos-$Dia.jsonl" } }
$f = $archivos | Select-Object -Last 1
if (-not $f) { Write-Host "No hay días grabados en $Carpeta$(if ($Dia) { " para $Dia" })."; exit 1 }
$puente = Join-Path $PSScriptRoot 'puente.mjs'
$a = @("`"$puente`"", '--port', '8766', '--repetir', "`"$($f.FullName)`"")
if ($Desde) { $a += @('--desde', $Desde) }
Start-Process node -ArgumentList $a -WindowStyle Hidden
Start-Sleep 2
if (-not $SinNavegador) { Start-Process 'http://127.0.0.1:8766/#sim' }
Write-Host "Repitiendo $($f.Name) sin ventana. En la página elige «En vivo · tiempo real». Para terminar, detén solo el PID de node que escucha en 8766."

