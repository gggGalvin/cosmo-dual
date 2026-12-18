param(
  [ValidateSet("install", "open", "restart", "status", "uninstall", "check")]
  [string]$Action = "install",
  [switch]$InstallNode
)

$ErrorActionPreference = "Stop"
try {
  $utf8 = [System.Text.UTF8Encoding]::new($false)
  [Console]::InputEncoding = $utf8
  [Console]::OutputEncoding = $utf8
  $OutputEncoding = $utf8
} catch {
  # Non-interactive host may not expose a console handle.
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$script = Join-Path $root "cosmo-dual-windows.mjs"

function Find-CompatibleNode {
  $candidates = @()
  $command = Get-Command node.exe -ErrorAction SilentlyContinue
  if ($command) { $candidates += $command.Source }
  $candidates += @(
    (Join-Path $env:ProgramFiles "nodejs\node.exe"),
    (Join-Path $env:LOCALAPPDATA "Programs\nodejs\node.exe"),
    (Join-Path $env:LOCALAPPDATA "Volta\bin\node.exe"),
    (Join-Path $env:USERPROFILE "scoop\shims\node.exe")
  )
  if ($env:NVM_SYMLINK) {
    $candidates += (Join-Path $env:NVM_SYMLINK "node.exe")
  }
  if ($env:VOLTA_HOME) {
    $candidates += (Join-Path $env:VOLTA_HOME "bin\node.exe")
  }
  if ($env:FNM_MULTISHELL_PATH) {
    $candidates += (Join-Path $env:FNM_MULTISHELL_PATH "node.exe")
  }
  if (${env:ProgramFiles(x86)}) {
    $candidates += (Join-Path ${env:ProgramFiles(x86)} "nodejs\node.exe")
  }

  foreach ($candidate in $candidates | Select-Object -Unique) {
    if (-not $candidate -or -not (Test-Path $candidate)) { continue }
    $raw = (& $candidate --version 2>$null)
    if ($LASTEXITCODE -ne 0 -or -not $raw) { continue }
    try {
      $version = [version]($raw.Trim().TrimStart("v"))
      if ($version -ge [version]"22.0.0") {
        & $candidate -e "process.exit(typeof WebSocket === 'function' ? 0 : 1)"
        if ($LASTEXITCODE -eq 0) { return $candidate }
      }
    } catch {
      continue
    }
  }
  return $null
}

$node = Find-CompatibleNode
if (-not $node -and $InstallNode) {
  $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
  if (-not $winget) {
    throw "Node.js 22 or newer is required, but winget was not found. Install Node.js LTS from https://nodejs.org/ and run install.cmd again."
  }
  Write-Host "Installing Node.js LTS for the current user..."
  & $winget.Source install --id OpenJS.NodeJS.LTS --exact --scope user --silent --accept-package-agreements --accept-source-agreements
  if ($LASTEXITCODE -ne 0) {
    Write-Host "The user-scope install was unavailable; retrying with the standard installer..."
    & $winget.Source install --id OpenJS.NodeJS.LTS --exact --silent --accept-package-agreements --accept-source-agreements
  }
  if ($LASTEXITCODE -ne 0) {
    throw "Node.js installation failed. Install Node.js 22+ from https://nodejs.org/ and run install.cmd again."
  }
  $env:Path = [Environment]::GetEnvironmentVariable("Path", "User") + ";" + [Environment]::GetEnvironmentVariable("Path", "Machine")
  $node = Find-CompatibleNode
}

if (-not $node) {
  if ($InstallNode) {
    throw "Node.js 22 or newer is still unavailable after installation. Open a new terminal and run install.cmd again."
  }
  throw "Node.js 22 or newer is required. Run install.cmd first."
}

if (-not (Test-Path $script)) {
  throw "cosmo-dual-windows.mjs is missing from the package."
}

Push-Location $root
try {
  & $node $script $Action
  if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
  }
} finally {
  Pop-Location
}
