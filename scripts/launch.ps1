# Get the root directory of the project
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Resolve-Path (Join-Path $ScriptDir "..")
$RootDirPath = $RootDir.Path

# Title Bar
Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "             ERP UIB - DEVELOPMENT ENVIRONMENT CONTROL           " -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "Root Directory: $RootDirPath" -ForegroundColor Gray
Write-Host ""

# Check if pnpm is installed
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: pnpm is not installed or not in your PATH." -ForegroundColor Red
    Write-Host "Please install pnpm before running this script." -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

# Freeing ports
$Ports = @(3000, 3005, 5173, 5174, 5175, 5176, 5180)

function Free-Ports {
    param([int[]]$TargetPorts)
    foreach ($Port in $TargetPorts) {
        $connections = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
        if ($connections) {
            $owningPids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
            foreach ($procId in $owningPids) {
                if ($procId -and $procId -ne 0) {
                    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
                }
            }
        }
    }
}

Write-Host "Cleaning up existing processes on dev ports..." -ForegroundColor Yellow
Free-Ports -TargetPorts $Ports
Write-Host "Clean-up complete." -ForegroundColor Gray
Write-Host ""

# Define services to launch
$Services = @(
    @{ Name = "API Server";             Command = "pnpm --filter @erp-uib/api dev";                   Port = 3005; Url = "http://localhost:3005/api" },
    @{ Name = "Payload Admin";          Command = "pnpm --filter uib-payload dev -- -p 3000";         Port = 3000; Url = "http://localhost:3000/admin" },
    @{ Name = "UIB Main Portal";        Command = "pnpm --filter @erp-uib/uib dev -- --host 127.0.0.1 --port 5173"; Port = 5173; Url = "http://localhost:5173" },
    @{ Name = "SupTech Sante";          Command = "pnpm --filter @erp-uib/suptech-sante dev -- --host 127.0.0.1 --port 5174"; Port = 5174; Url = "http://localhost:5174" },
    @{ Name = "SupTech Info";           Command = "pnpm --filter @erp-uib/suptech-info dev -- --host 127.0.0.1 --port 5175"; Port = 5175; Url = "http://localhost:5175" },
    @{ Name = "SupTech Environnement";  Command = "pnpm --filter @erp-uib/suptech-env dev -- --host 127.0.0.1 --port 5176"; Port = 5176; Url = "http://localhost:5176" },
    @{ Name = "App Interne Portal";     Command = "pnpm --filter @erp-uib/app-interne dev -- --host 127.0.0.1 --port 5180"; Port = 5180; Url = "http://localhost:5180" }
)

Write-Host "Launching dev servers in the background..." -ForegroundColor Green
$BackgroundProcesses = @()

foreach ($Service in $Services) {
    $Name = $Service.Name
    $Cmd = $Service.Command
    Write-Host "  [+] Starting $Name..." -ForegroundColor Gray
    
    # Run using powershell.exe with -WindowStyle Hidden
    $FullCommand = "`$Host.UI.RawUI.WindowTitle = '$Name'; cd '$RootDirPath'; $Cmd"
    $Proc = Start-Process powershell -ArgumentList "-NoProfile", "-NoExit", "-Command", $FullCommand -WindowStyle Hidden -PassThru
    $BackgroundProcesses += $Proc
}

Write-Host ""
Write-Host "-----------------------------------------------------------------" -ForegroundColor Gray
Write-Host "  ALL APPLICATIONS ARE ACTIVE IN THE BACKGROUND" -ForegroundColor Green
Write-Host "-----------------------------------------------------------------" -ForegroundColor Gray
Write-Host "  Click the links below to open in your browser:" -ForegroundColor Gray
Write-Host ""
Write-Host "  [API Server]            :: " -NoNewline; Write-Host "http://localhost:3005/api" -ForegroundColor Cyan
Write-Host "  [Payload Admin]         :: " -NoNewline; Write-Host "http://localhost:3000/admin" -ForegroundColor Cyan
Write-Host "  [UIB Main Portal]       :: " -NoNewline; Write-Host "http://localhost:5173" -ForegroundColor Cyan
Write-Host "  [SupTech Sante]         :: " -NoNewline; Write-Host "http://localhost:5174" -ForegroundColor Cyan
Write-Host "  [SupTech Info]          :: " -NoNewline; Write-Host "http://localhost:5175" -ForegroundColor Cyan
Write-Host "  [SupTech Environnement] :: " -NoNewline; Write-Host "http://localhost:5176" -ForegroundColor Cyan
Write-Host "  [App Interne Portal]    :: " -NoNewline; Write-Host "http://localhost:5180" -ForegroundColor Cyan
Write-Host ""
Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "  --> Press ENTER to stop all background servers and exit <--   " -ForegroundColor Yellow
Write-Host "=================================================================" -ForegroundColor Cyan

# Block until user presses ENTER
$null = Read-Host

Write-Host ""
Write-Host "Stopping all background servers, please wait..." -ForegroundColor Yellow

# Kill by PIDs
foreach ($Proc in $BackgroundProcesses) {
    Stop-Process -Id $Proc.Id -Force -ErrorAction SilentlyContinue
}

# Kill by port as a safety measure to ensure no stray processes remain
Free-Ports -TargetPorts $Ports

Write-Host "All servers stopped. Goodbye!" -ForegroundColor Green
Start-Sleep -Seconds 1
