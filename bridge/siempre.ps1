# Mantiene el puente local: reintentos 10/20/40/80/160/300 s; tras 60 s estable vuelve a 10 s.
# Lo arranca la tarea programada «NQ Academy - Puente» al iniciar sesión en Windows (ver docs/PLAN_POR_FASES.md). Solo lectura.
# La tarea lo lanza con «conhost.exe --headless»: sin eso Windows abría una ventana de Terminal vacía y, al cerrarla, se cerraba el puente (0xC000013A, 17 y 18-dic).
# PARADA REAL (mantenimiento fuera de mercado; no se ejecuta desde este archivo):
# 1. Deshabilitar temporalmente «NQ Academy - Puente» para evitar otro inicio de sesión.
# 2. Identificar y guardar los PID del PowerShell que ejecuta ESTE siempre.ps1 y de sus hijos cmd/node/testigo.
# 3. Detener primero ese PowerShell vigilante (Stop-Process -Id <PIDvigilante>).
# 4. Detener después su cmd, su node del puente en 8765 y el testigo, usando los PID guardados; nunca todos los node.
# 5. Parar la tarea para retirar el conhost residual. Rehabilitarla cuando corresponda.
# Stop-ScheduledTask por sí solo puede matar conhost y dejar vivos PowerShell/node.
# El mutex se libera al salir o al morir su dueño; el siguiente vigilante recupera un mutex abandonado.
$ErrorActionPreference = 'Continue'
function Get-ReintentoPuente {
  param([int]$Fallos)
  return [int][Math]::Min(300, 10 * [Math]::Pow(2, [Math]::Min(5, [Math]::Max(0, $Fallos))))
}
function Invoke-VigilanteUnico {
  param([string]$Nombre, [scriptblock]$Accion)
  $candado = [System.Threading.Mutex]::new($false, $Nombre)
  $tomado = $false
  try {
    try { $tomado = $candado.WaitOne(0) }
    catch [System.Threading.AbandonedMutexException] { $tomado = $true }
    if (-not $tomado) { return } # otro vigilante sigue vivo, aunque Windows crea que la tarea está parada
    & $Accion
  }
  finally {
    if ($tomado) { $candado.ReleaseMutex() }
    $candado.Dispose()
  }
}

Invoke-VigilanteUnico -Nombre 'Global\NqAcademy-Puente-Vigilante' -Accion {
  Set-Location (Split-Path $PSScriptRoot -Parent)
  $registro = 'C:\datos-locales\puente-registro.log'
  function Anotar($t) { Add-Content -Path $registro -Encoding utf8 -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $t) }
  Anotar "vigilante arrancado (PID $PID; mutex adquirido)"
  $testigo = Start-Process powershell.exe -ArgumentList @('-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $PSScriptRoot 'aviso-bandeja.ps1')) -WindowStyle Hidden -PassThru
  Anotar "testigo visual arrancado (PID $($testigo.Id); sin ventanas)"
  $fallosInicio = 0
  while ($true) {
    $esperaReintento = 10
    $ocupado = [bool](Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue)
    if (-not $ocupado) {
      Anotar 'puente arrancado'
      $duracionPuente = [System.Diagnostics.Stopwatch]::StartNew()
      # cmd guarda los mensajes de node tal cual; PowerShell 5.1 los envolvía como errores ilegibles
      cmd /d /c "chcp 65001>nul & node bridge\puente.mjs --grabar C:\datos-locales\eventos 2>> C:\datos-locales\puente.log"
      Anotar "puente cerrado (codigo $LASTEXITCODE)"
      $duracionPuente.Stop()
      if ($duracionPuente.Elapsed.TotalSeconds -ge 60) { $fallosInicio = 0 }
      $esperaReintento = Get-ReintentoPuente $fallosInicio
      if ($duracionPuente.Elapsed.TotalSeconds -lt 60) { $fallosInicio = [Math]::Min(5, $fallosInicio + 1) }
      Anotar "reintento en $esperaReintento s"
    }
    Start-Sleep -Seconds $esperaReintento
  }
}
