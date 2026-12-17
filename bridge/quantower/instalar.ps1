# Compila el complemento con lo que ya trae Windows y Quantower. Sin -Instalar solo compila; con -Instalar lo copia a Quantower.
param([string]$Quantower = 'C:\Quantower', [switch]$Instalar)
$ErrorActionPreference = 'Stop'
$api = Get-ChildItem "$Quantower\TradingPlatform\v*\bin\TradingPlatform.BusinessLayer.dll" | Sort-Object { [version]($_.Directory.Parent.Name.TrimStart('v')) } | Select-Object -Last 1
$net = Get-ChildItem "$env:ProgramFiles\dotnet\shared\Microsoft.NETCore.App" -Filter '10.*' | Sort-Object { [version]$_.Name } | Select-Object -Last 1
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not $api) { throw "No encuentro Quantower en $Quantower." }
if (-not $net) { throw 'No encuentro .NET 10, el que usa Quantower.' }
$salida = Join-Path $env:TEMP 'NqAcademy.Puente.dll'
$refs = 'System.Private.CoreLib','System.Runtime','System.Collections','System.Linq','System.Net.Http','System.Net.Primitives','System.Threading','System.Private.Uri','mscorlib','netstandard','System.ComponentModel.Primitives','System.ObjectModel' | ForEach-Object { "/r:$($net.FullName)\$_.dll" }
& $csc /noconfig /nostdlib+ /optimize+ /nologo /nowarn:1701 /codepage:65001 /target:library "/out:$salida" $refs "/r:$($api.FullName)" "$PSScriptRoot\Envio.cs" "$PSScriptRoot\PuenteNQ.cs"
if ($LASTEXITCODE) { throw 'No se pudo compilar.' }
# Indicadores: se calculan y se ven dentro de Quantower. Solo 'NQA · Puente a la terminal' envia datos, y solo a este equipo (127.0.0.1).
$ind = Join-Path $env:TEMP 'NqAcademy.Indicadores.dll'
& $csc /noconfig /nostdlib+ /optimize+ /nologo /nowarn:1701 /codepage:65001 /target:library "/out:$ind" $refs "/r:$($net.FullName)\System.Drawing.Primitives.dll" "/r:$($api.FullName)" "$PSScriptRoot\Indicadores.cs" "$PSScriptRoot\Envio.cs" "$PSScriptRoot\PuenteInd.cs"
if ($LASTEXITCODE) { throw 'No se pudieron compilar los indicadores.' }
if (-not $Instalar) { "Compilado bien en $salida y $ind. No se instalo nada."; return }
$destino = New-Item -ItemType Directory -Force "$Quantower\Settings\Scripts\Strategies\NqAcademyPuente"
Copy-Item $salida $destino.FullName -Force
$dInd = New-Item -ItemType Directory -Force "$Quantower\Settings\Scripts\Indicators\NqAcademy"
Copy-Item $ind $dInd.FullName -Force
"Instalado. Puente: Strategy Runner > 'NQ Academy - Puente (solo lectura)'. Indicadores: en el grafico, Indicadores > buscar 'NQA'."
