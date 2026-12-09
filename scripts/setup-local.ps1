<#
  Installation locale complète de l'ERP UIB (Windows).
  Usage, depuis la racine du projet :
      powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1          # installe / met à jour
      powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1 -Reset   # repart d'une base vide
  Prérequis : Node.js 22-24, pnpm 9+, Docker Desktop démarré.
#>
param([switch]$Reset)

$ErrorActionPreference = "Stop"
$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $Root

function Step($Message) { Write-Host "`n==> $Message" -ForegroundColor Cyan }
function Run($Command, $WorkDir = $Root) {
    Push-Location $WorkDir
    try {
        cmd /c $Command
        if ($LASTEXITCODE -ne 0) { throw "Echec ($LASTEXITCODE) : $Command" }
    } finally { Pop-Location }
}

Step "Verification des prerequis"
foreach ($tool in "node", "pnpm", "docker") {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        throw "$tool est introuvable. Voir docs/GUIDE_INSTALLATION.md (section Prerequis)."
    }
}
Write-Host "node $(node -v) | pnpm $(pnpm -v) | $(docker --version)"
cmd /c "docker info >nul 2>nul"
if ($LASTEXITCODE -ne 0) { throw "Docker Desktop n'est pas demarre : lancez-le puis relancez ce script." }

Step "Base PostgreSQL (Docker)"
if ($Reset) { Run "docker compose down -v" }
Run "docker compose up -d --wait"

Step "Fichiers d'environnement"
$ApiDir = Join-Path $Root "apps\api"
foreach ($target in ".env.development", ".env") {
    $path = Join-Path $ApiDir $target
    if (-not (Test-Path $path)) {
        Copy-Item (Join-Path $ApiDir ".env.example") $path
        Write-Host "  cree : apps\api\$target"
    } else { Write-Host "  deja present : apps\api\$target (conserve)" }
}

Step "Dependances (pnpm install, quelques minutes la premiere fois)"
Run "pnpm install"

Step "Client Prisma"
Run "npx prisma generate --schema prisma/schema.prisma" $ApiDir
# Le package database a sa propre copie de @prisma/client : on la genere avec le schema de l'API.
$DbDir = Join-Path $Root "packages\database"
Copy-Item (Join-Path $ApiDir "prisma\schema.prisma") (Join-Path $DbDir "prisma\_api_tmp.prisma")
try { Run "npx prisma generate --config ../../apps/api/prisma.config.js --schema prisma/_api_tmp.prisma" $DbDir }
finally { Remove-Item (Join-Path $DbDir "prisma\_api_tmp.prisma") -ErrorAction SilentlyContinue }

Step "Schema de la base"
Run "npx prisma db push --schema prisma/schema.prisma" $ApiDir

Step "Donnees de demonstration"
$count = (cmd /c "docker exec uib-postgres psql -U uib -d erp_uib -tAc ""SELECT count(*) FROM \""Universite\"""" 2>nul").Trim()
if ($count -eq "0") {
    Run "npx ts-node --transpile-only seed.ts" $DbDir
} else { Write-Host "  base deja remplie ($count universite) : seed principal ignore (utilisez -Reset pour repartir de zero)" }
Run "node scripts/seed-demo-ministere.js"
Run "node scripts/sync-filieres-accreditees.js"
Run "node scripts/seed-comptes-ecoles.js"

Write-Host "`nInstallation terminee." -ForegroundColor Green
Write-Host "Demarrer la demo : powershell -ExecutionPolicy Bypass -File scripts\start-demo.ps1"
