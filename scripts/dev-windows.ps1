# Fluxo Windows estavel: emulador visivel + Expo Go + Metro
# Uso: npm run dev   ou   powershell -File scripts/dev-windows.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { 'C:\Android\sdk' }
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk
$env:Path = "C:\Program Files\nodejs;$sdk\emulator;$sdk\platform-tools;$sdk\cmdline-tools\latest\bin;" + $env:Path

Write-Host '==> 1/3 Emulador'
& "$PSScriptRoot\start-emulator.ps1"

$adb = Join-Path $sdk 'platform-tools\adb.exe'
$pkgCandidates = @('host.exp.exponent', 'com.eliaserica.nosdois')
$perms = @(
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.POST_NOTIFICATIONS'
)
$prevErr = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
foreach ($pkg in $pkgCandidates) {
  foreach ($p in $perms) {
    & $adb shell pm grant $pkg $p 2>$null | Out-Null
  }
}
$ErrorActionPreference = $prevErr

Write-Host '==> 2/3 Liberando portas Metro (8081/8082/8083) e cache'
$prevErr = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
foreach ($port in 8081, 8082, 8083) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  foreach ($c in @($conns)) {
    if ($c.OwningProcess) {
      Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
    }
  }
}
Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'expo|metro' -and $_.CommandLine -match 'nos-dois' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 1
$ErrorActionPreference = $prevErr

$cacheDirs = @(
  (Join-Path $root 'node_modules\.cache'),
  (Join-Path $root '.expo\metro')
)
foreach ($dir in $cacheDirs) {
  if (Test-Path $dir) {
    Remove-Item -Recurse -Force $dir -ErrorAction SilentlyContinue
  }
}

Write-Host '==> 3/3 Expo Start (Expo Go no Android)'
Write-Host 'Celular: instale Expo Go e leia o QR.'
Write-Host "Emulador: o Expo tenta abrir sozinho (tecla 'a' se precisar)."
Write-Host ''

npx expo start --android --web --port 8081
