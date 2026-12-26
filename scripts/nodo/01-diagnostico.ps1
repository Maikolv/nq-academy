# Solo lectura. Compatible con Windows PowerShell 5.1 y PowerShell 7.
# No requiere administrador, no instala, no cambia red, energia ni cuentas.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$avisosNq = @()
$equipoNq = Get-CimInstance Win32_ComputerSystem
$sistemaNq = Get-CimInstance Win32_OperatingSystem
$cpuNq = @(Get-CimInstance Win32_Processor | ForEach-Object { $_.Name.Trim() })
$ramInstaladaNq = (Get-CimInstance Win32_PhysicalMemory | Measure-Object -Property Capacity -Sum).Sum
$discosNq = @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object {
    [pscustomobject]@{
        Unidad = $_.DeviceID
        Capacidad_GiB = [math]::Round($_.Size / 1GB, 1)
        Libre_GiB = [math]::Round($_.FreeSpace / 1GB, 1)
    }
})
$redNq = @()
try {
    $redNq = @(Get-CimInstance Win32_NetworkAdapterConfiguration -Filter 'IPEnabled=True' | Where-Object { $_.DefaultIPGateway } | ForEach-Object {
        [pscustomobject]@{
            Adaptador = $_.Description
            IPv4 = @($_.IPAddress | Where-Object { $_ -match '^\d{1,3}(\.\d{1,3}){3}$' })
            Puerta_enlace = @($_.DefaultIPGateway | Where-Object { $_ -match '^\d{1,3}(\.\d{1,3}){3}$' })
            DHCP = $_.DHCPEnabled
        }
    })
} catch { $avisosNq += 'No se pudo consultar la red.' }
$perfilNq = @()
try { $perfilNq = @(Get-NetConnectionProfile -ErrorAction Stop | Select-Object InterfaceAlias, NetworkCategory) }
catch { $avisosNq += 'No se pudo consultar el perfil de red.' }
$editionNq = (Get-ItemProperty -LiteralPath 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion').EditionID
$rdpNq = $editionNq -match '^(Professional|Enterprise|Education|Server|IoTEnterprise)'
$runtimeNq = [ordered]@{}
foreach ($nombreNq in @('node', 'python', 'py', 'git', 'mstsc')) {
    $runtimeNq[$nombreNq] = [bool](Get-Command $nombreNq -ErrorAction SilentlyContinue)
}
[pscustomobject]@{
    Diagnostico = 'NQ-NODO-1'
    Solo_lectura = $true
    Equipo = $env:COMPUTERNAME
    Fabricante = $equipoNq.Manufacturer
    Modelo = $equipoNq.Model
    Windows = $sistemaNq.Caption
    Edicion = $editionNq
    RAM_instalada_GiB = [math]::Round($ramInstaladaNq / 1GB, 1)
    RAM_utilizable_GiB = [math]::Round($equipoNq.TotalPhysicalMemory / 1GB, 1)
    Procesador = $cpuNq
    Discos = $discosNq
    Red = $redNq
    Perfil_red = $perfilNq
    RDP_host_segun_edicion = [bool]$rdpNq
    Herramientas_en_PATH = $runtimeNq
    Avisos = $avisosNq
} | ConvertTo-Json -Depth 7
