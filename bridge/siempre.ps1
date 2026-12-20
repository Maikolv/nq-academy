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
# La tarea debe usar Settings.Priority=4 (CPU/E/S/memoria normales), no el 7 de fondo por defecto.
# Subir solo PriorityClass dentro del script NO arregla el arranque de PowerShell ni la E/S heredada.
# Tras reanudar con poca RAM, el 19-dic el motor tardó 11 min en leer este archivo (eventos 40961/40962/4104).
param(
  [string]$RaizDatos = 'C:\datos-locales',
  [ValidateRange(0,65535)][int]$Puerto = 8765,
  [string]$NombreMutex = 'Global\NqAcademy-Puente-Vigilante',
  [switch]$SinTestigo = $true, # A10: solo sonido; no arrancar icono visual por defecto.
  [string]$ArchivoPuente = (Join-Path $PSScriptRoot 'puente.mjs')
)
$ErrorActionPreference = 'Continue'
$RaizDatos = [IO.Path]::GetFullPath($RaizDatos)
[void][IO.Directory]::CreateDirectory($RaizDatos)
$registro = [IO.Path]::Combine($RaizDatos, 'puente-registro.log')
function Anotar($t) { [IO.File]::AppendAllText($registro, [DateTime]::Now.ToString('yyyy-MM-dd HH:mm:ss') + ' ' + $t + [Environment]::NewLine, [Text.UTF8Encoding]::new($false)) }
Anotar "vigilante iniciado antes del mutex (PID $PID)"
try { [Diagnostics.Process]::GetCurrentProcess().PriorityClass = [Diagnostics.ProcessPriorityClass]::Normal }
catch { Anotar "no se pudo normalizar prioridad CPU: $($_.Exception.Message)" }
function Get-ReintentoPuente {
  param([int]$Fallos)
  return [int][Math]::Min(300, 10 * [Math]::Pow(2, [Math]::Min(5, [Math]::Max(0, $Fallos))))
}
function Invoke-VigilanteUnico {
  param([string]$Nombre, [scriptblock]$Accion, [scriptblock]$Registrar = {})
  $candado = [System.Threading.Mutex]::new($false, $Nombre)
  $tomado = $false
  try {
    try { $tomado = $candado.WaitOne(0) }
    catch [System.Threading.AbandonedMutexException] { $tomado = $true; & $Registrar 'mutex abandonado recuperado' }
    if (-not $tomado) { & $Registrar 'otro vigilante conserva el mutex; este inicio sale'; return }
    & $Accion
  }
  finally {
    if ($tomado) { $candado.ReleaseMutex() }
    $candado.Dispose()
  }
}

Invoke-VigilanteUnico -Nombre $NombreMutex -Accion {
  Anotar "vigilante arrancado (PID $PID; mutex adquirido)"
  if (-not $SinTestigo) {
    $inicioTestigo = [Diagnostics.ProcessStartInfo]::new()
    $inicioTestigo.FileName = [IO.Path]::Combine($PSHOME, 'powershell.exe')
    $inicioTestigo.Arguments = '-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + [IO.Path]::Combine($PSScriptRoot, 'aviso-bandeja.ps1') + '"'
    $inicioTestigo.UseShellExecute = $false
    $inicioTestigo.CreateNoWindow = $true
    $inicioTestigo.WindowStyle = [Diagnostics.ProcessWindowStyle]::Hidden
    $testigo = [Diagnostics.Process]::Start($inicioTestigo)
    Anotar "testigo visual arrancado (PID $($testigo.Id); sin ventanas)"
  }
  $eventos = [IO.Path]::Combine($RaizDatos, 'eventos')
  $mensajes = [IO.Path]::Combine($RaizDatos, 'puente.log')
  $fallosInicio = 0
  while ($true) {
    $esperaReintento = 10
    $ocupado = $false
    if ($Puerto -ne 0) {
      try { foreach ($escucha in [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()) { if ($escucha.Port -eq $Puerto) { $ocupado = $true; break } } }
      catch { Anotar "consulta TCP fallida: $($_.Exception.Message)"; Start-Sleep -Seconds 10; continue }
    }
    if (-not $ocupado) {
      Anotar 'puente arrancado'
      $duracionPuente = [System.Diagnostics.Stopwatch]::StartNew()
      # cmd guarda los mensajes de node tal cual; PowerShell 5.1 los envolvía como errores ilegibles
      cmd /d /c "chcp 65001>nul & node `"$ArchivoPuente`" --port $Puerto --grabar `"$eventos`" 2>> `"$mensajes`""
      Anotar "puente cerrado (codigo $LASTEXITCODE)"
      $duracionPuente.Stop()
      if ($duracionPuente.Elapsed.TotalSeconds -ge 60) { $fallosInicio = 0 }
      $esperaReintento = Get-ReintentoPuente $fallosInicio
      if ($duracionPuente.Elapsed.TotalSeconds -lt 60) { $fallosInicio = [Math]::Min(5, $fallosInicio + 1) }
      Anotar "reintento en $esperaReintento s"
    }
    Start-Sleep -Seconds $esperaReintento
  }
} -Registrar { param($mensaje) Anotar $mensaje }
