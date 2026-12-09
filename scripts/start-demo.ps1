<#
  Lance l'API (port 3005), l'application interne (port 5180) et le site UIB (port 5173), chacune dans sa fenêtre,
  puis ouvre le navigateur. Fermer les trois fenêtres pour tout arrêter.
  Usage : powershell -ExecutionPolicy Bypass -File scripts\start-demo.ps1
  (Pour lancer TOUS les sites de la plateforme : scripts\launch.ps1)
#>
$Root = Resolve-Path (Join-Path $PSScriptRoot "..")

cmd /c "docker compose -f ""$Root\docker-compose.yml"" up -d --wait"
if ($LASTEXITCODE -ne 0) { throw "Docker Desktop doit etre demarre." }

foreach ($port in 3005, 5180, 5173) {
    Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
        ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
}

# Lancement depuis la racine avec --filter (apps/api contient un pnpm-workspace.yaml parasite).
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$Host.UI.RawUI.WindowTitle='UIB API :3005'; cd '$Root'; pnpm --filter @erp-uib/api dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$Host.UI.RawUI.WindowTitle='UIB App interne :5180'; cd '$Root'; pnpm --filter @erp-uib/app-interne dev --host 127.0.0.1"
# Site public (inscription en ligne des candidats) : à ouvrir via localhost, seule origine autorisée par l'API.
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$Host.UI.RawUI.WindowTitle='UIB Site :5173'; cd '$Root'; pnpm --filter @erp-uib/uib dev"

Write-Host "Attente du demarrage de l'API..." -ForegroundColor Yellow
for ($i = 0; $i -lt 180; $i++) {
    try { Invoke-WebRequest "http://localhost:3005/api/ministere/referentiels" -UseBasicParsing -TimeoutSec 2 | Out-Null; break }
    catch { Start-Sleep -Seconds 1 }
}
Start-Process "http://localhost:5180/login"
Write-Host ""
Write-Host "  App interne : http://localhost:5180  (ou http://127.0.0.1:5180) - scolarite@uib.ma / password123" -ForegroundColor Green
Write-Host "  Site UIB (inscription en ligne) : http://localhost:5173/login-register" -ForegroundColor Green
Write-Host "  API + Swagger : http://localhost:3005  (documentation interactive)" -ForegroundColor Green
