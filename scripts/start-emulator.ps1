# Sobe o emulador Android com janela visivel (clique funciona).
$ErrorActionPreference = 'Stop'

$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { 'C:\Android\sdk' }
$emulator = Join-Path $sdk 'emulator\emulator.exe'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$avd = if ($env:NOS_DOIS_AVD) { $env:NOS_DOIS_AVD } else { 'NosDoisPixel35' }

if (-not (Test-Path $emulator)) { throw "Emulator nao encontrado em $emulator" }
if (-not (Test-Path $adb)) { throw "adb nao encontrado em $adb" }

function Get-OnlineDevices {
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $out = & $adb devices 2>$null
  $ErrorActionPreference = $prev
  $ids = @()
  foreach ($line in @($out)) {
    if ($line -match '^(\S+)\s+device\s*$') {
      $ids += $Matches[1]
    }
  }
  return $ids
}

function Get-BootCompleted {
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $boot = & $adb shell getprop sys.boot_completed 2>$null
  $ErrorActionPreference = $prev
  if ($null -eq $boot) { return '' }
  return ([string]$boot).Trim()
}

$online = @(Get-OnlineDevices)
if ($online.Count -gt 0) {
  Write-Host "Emulador/dispositivo ja online: $($online -join ', ')"
  exit 0
}

Write-Host "Iniciando AVD '$avd' (janela visivel)..."
Start-Process -FilePath $emulator -ArgumentList @(
  '-avd', $avd,
  '-netdelay', 'none',
  '-netspeed', 'full'
) | Out-Null

$deadline = (Get-Date).AddMinutes(4)
do {
  Start-Sleep -Seconds 3
  $online = @(Get-OnlineDevices)
  $boot = Get-BootCompleted
  if ($online.Count -gt 0 -and $boot -eq '1') {
    Write-Host "Emulador pronto: $($online[0])"
    exit 0
  }
  Write-Host 'Aguardando boot...'
} while ((Get-Date) -lt $deadline)

throw "Timeout aguardando o emulador. Confira se o AVD '$avd' existe (emulator -list-avds)."
