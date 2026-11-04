# Configura PATH/ANDROID_HOME do usuario (uma vez) + checa AVD e Node
$ErrorActionPreference = 'Stop'

$sdk = 'C:\Android\sdk'
$nodeDir = 'C:\Program Files\nodejs'
$gradleHome = 'C:\g'

Write-Host '==> ANDROID_HOME / ANDROID_SDK_ROOT'
[Environment]::SetEnvironmentVariable('ANDROID_HOME', $sdk, 'User')
[Environment]::SetEnvironmentVariable('ANDROID_SDK_ROOT', $sdk, 'User')
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk

Write-Host "==> GRADLE_USER_HOME ($gradleHome)"
if (-not (Test-Path $gradleHome)) { New-Item -ItemType Directory -Path $gradleHome | Out-Null }
[Environment]::SetEnvironmentVariable('GRADLE_USER_HOME', $gradleHome, 'User')
$env:GRADLE_USER_HOME = $gradleHome

Write-Host '==> PATH do usuario (node + sdk tools)'
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if (-not $userPath) { $userPath = '' }
$parts = @(
  $nodeDir,
  "$sdk\emulator",
  "$sdk\platform-tools",
  "$sdk\cmdline-tools\latest\bin"
)
$changed = $false
foreach ($p in $parts) {
  if ($userPath -notlike "*$p*") {
    $userPath = "$p;$userPath"
    $changed = $true
  }
}
if ($changed) {
  [Environment]::SetEnvironmentVariable('Path', $userPath, 'User')
  Write-Host 'PATH atualizado. Abra um terminal novo depois.'
} else {
  Write-Host 'PATH ja ok.'
}
$env:Path = "$nodeDir;$sdk\emulator;$sdk\platform-tools;$sdk\cmdline-tools\latest\bin;" + $env:Path

Write-Host '==> AVD padrao'
$avd = if ($env:NOS_DOIS_AVD) { $env:NOS_DOIS_AVD } else { 'NosDoisPixel35' }
[Environment]::SetEnvironmentVariable('NOS_DOIS_AVD', $avd, 'User')
$env:NOS_DOIS_AVD = $avd

$emulator = Join-Path $sdk 'emulator\emulator.exe'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$ok = $true

if (-not (Test-Path $emulator)) {
  Write-Host "FALTA: emulator em $emulator"
  $ok = $false
}
if (-not (Test-Path $adb)) {
  Write-Host "FALTA: adb em $adb"
  $ok = $false
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host 'FALTA: Node.js no PATH'
  $ok = $false
} else {
  Write-Host "Node: $(node -v)"
}

if (Test-Path $emulator) {
  $avds = & $emulator -list-avds 2>$null
  Write-Host "AVDs: $($avds -join ', ')"
  if ($avds -notcontains $avd) {
    Write-Host "AVISO: AVD '$avd' nao listado. Crie no Device Manager ou mude NOS_DOIS_AVD."
    $ok = $false
  }
}

Write-Host ''
if ($ok) {
  Write-Host 'Setup OK. Proximo passo: npm run dev'
} else {
  Write-Host 'Setup parcial - corrija os itens acima e rode de novo: npm run setup:windows'
  exit 1
}
