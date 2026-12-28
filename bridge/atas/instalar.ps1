# Compila los indicadores de ATAS X con lo que ya trae Windows y ATAS. Sin -Instalar solo compila; con -Instalar los copia a ATAS.
param([string]$Atas = "$env:ProgramFiles\ATAS X", [switch]$Instalar)
$ErrorActionPreference = 'Stop'
$net = Get-ChildItem "$env:ProgramFiles\dotnet\shared\Microsoft.NETCore.App" -Filter '10.*' | Sort-Object { [version]$_.Name } | Select-Object -Last 1
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path "$Atas\ATAS.Indicators.dll")) { throw "No encuentro ATAS X en $Atas." }
if (-not $net) { throw 'No encuentro .NET 10, el que usa ATAS X.' }
$salida = Join-Path $env:TEMP 'NqAcademy.Atas.dll'
$refs = 'System.Private.CoreLib','System.Runtime','System.Collections','System.Linq','System.Net.Http','System.Net.Primitives','System.Threading','System.Private.Uri','mscorlib','netstandard','System.ComponentModel.Primitives','System.ComponentModel.TypeConverter','System.ComponentModel','System.ObjectModel','System.Drawing.Primitives','System.Runtime.Extensions','System.ComponentModel.Annotations' | ForEach-Object { "/r:$($net.FullName)\$_.dll" }
$refs += 'ATAS.Indicators','OFT.Rendering','OFT.Attributes','ATAS.DataFeedsCore','Utils.Common','System.Drawing.Common' | ForEach-Object { "/r:$Atas\$_.dll" }
& $csc /noconfig /nostdlib+ /optimize+ /nologo /nowarn:1701,1702 /codepage:65001 /target:library "/out:$salida" $refs "$PSScriptRoot\Niveles.cs" "$PSScriptRoot\Indicadores.cs" "$PSScriptRoot\Avisos.cs" "$PSScriptRoot\Orden.cs" "$PSScriptRoot\Panel.cs" "$PSScriptRoot\Widgets.cs" "$PSScriptRoot\Cinta.cs" "$PSScriptRoot\Opciones.cs" "$PSScriptRoot\..\quantower\Envio.cs"
if ($LASTEXITCODE) { throw 'No se pudo compilar.' }
if (-not $Instalar) { "Compilado bien en $salida. No se instalo nada."; return }
Copy-Item $salida "$env:APPDATA\ATAS X\Indicators\NqAcademy.Atas.dll" -Force
"Instalado. En ATAS: boton de recargar indicadores (barra de estado) y, en el grafico, Indicadores > buscar 'NQA'."
