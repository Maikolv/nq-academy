# Testigo discreto de solo lectura en la bandeja de Windows: nunca abre ventanas ni globos.
# Informacion: puente disponible o esperando. Advertencia amarilla: corte o puente inaccesible.
# El sonido lo emite el puente. No modifica volumen, ordenes, cuentas ni Quantower.
$ErrorActionPreference = 'Stop'
$candado = [System.Threading.Mutex]::new($false, 'Local\NqAcademy-Puente-Testigo')
$tomado = $false
try {
  try { $tomado = $candado.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $tomado = $true }
  if (-not $tomado) { return }
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName System.Drawing
  $icono = [System.Windows.Forms.NotifyIcon]::new()
  $icono.Icon = [System.Drawing.SystemIcons]::Information
  $icono.Text = 'NQA: esperando al puente'
  $icono.Visible = $true
  $reloj = [System.Windows.Forms.Timer]::new()
  $reloj.Interval = 3000
  $reloj.add_Tick({
    try {
      $estado = Invoke-RestMethod -Uri 'http://127.0.0.1:8765/estado' -Headers @{ Accept = 'application/json' } -TimeoutSec 2
      if ($estado.corte_activo) { $icono.Icon = [System.Drawing.SystemIcons]::Warning; $icono.Text = 'NQA: CORTE de datos; revisa /estado cuando puedas' }
      else { $icono.Icon = [System.Drawing.SystemIcons]::Information; $icono.Text = 'NQA: puente activo; ultimo corte en /estado' }
    } catch { $icono.Icon = [System.Drawing.SystemIcons]::Warning; $icono.Text = 'NQA: puente no disponible' }
  })
  $reloj.Start()
  [System.Windows.Forms.Application]::Run()
}
finally {
  if ($reloj) { $reloj.Stop(); $reloj.Dispose() }
  if ($icono) { $icono.Visible = $false; $icono.Dispose() }
  if ($tomado) { $candado.ReleaseMutex() }
  $candado.Dispose()
}
