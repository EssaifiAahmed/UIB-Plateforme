#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="${TMPDIR:-/tmp}/erp-uib-logs"

mkdir -p "$LOG_DIR"
cd "$ROOT_DIR"

echo "Starting ERP UIB services from: $ROOT_DIR"
echo "Logs: $LOG_DIR"
echo

if ! command -v pnpm >/dev/null 2>&1; then
  echo "ERROR: pnpm is not installed or not available in PATH."
  echo "Install pnpm, then run this script again."
  read -r -p "Press Enter to close..."
  exit 1
fi

free_port() {
  local port="$1"

  if command -v powershell.exe >/dev/null 2>&1; then
    powershell.exe -NoProfile -Command "\
      Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | \
      Where-Object { \$_.OwningProcess -and \$_.OwningProcess -ne 0 } | \
      Select-Object -ExpandProperty OwningProcess -Unique | \
      ForEach-Object { Stop-Process -Id \$_ -Force -ErrorAction SilentlyContinue }" >/dev/null 2>&1 || true
    return
  fi

  if command -v lsof >/dev/null 2>&1; then
    lsof -ti "tcp:$port" | xargs -r kill -9 || true
  elif command -v fuser >/dev/null 2>&1; then
    fuser -k "${port}/tcp" >/dev/null 2>&1 || true
  fi
}

start_service() {
  local name="$1"
  local command="$2"
  local out_log="$LOG_DIR/${name}.out.log"
  local err_log="$LOG_DIR/${name}.err.log"

  echo "Launching $name..."

  if command -v powershell.exe >/dev/null 2>&1; then
    local ps_root
    local ps_command

    ps_root="$(cygpath -w "$ROOT_DIR" 2>/dev/null || printf '%s' "$ROOT_DIR")"
    ps_command="cd '$ps_root'; $command"

    powershell.exe -NoProfile -Command "\
      Start-Process powershell \
        -WorkingDirectory '$ps_root' \
        -ArgumentList @('-NoProfile','-NoExit','-Command','$ps_command') \
        -WindowStyle Normal" >/dev/null
    return
  fi

  (cd "$ROOT_DIR" && bash -lc "$command" >"$out_log" 2>"$err_log") &
}

echo "Freeing ports..."
for port in 3000 3005 5173 5174 5175 5176 5180; do
  free_port "$port"
done

sleep 2

start_service "api" "pnpm --filter @erp-uib/api dev"
start_service "payload" "pnpm --filter uib-payload dev -- -p 3000"
start_service "uib" "pnpm --filter @erp-uib/uib dev -- --host 127.0.0.1 --port 5173"
start_service "suptech-sante" "pnpm --filter @erp-uib/suptech-sante dev -- --host 127.0.0.1 --port 5174"
start_service "suptech-info" "pnpm --filter @erp-uib/suptech-info dev -- --host 127.0.0.1 --port 5175"
start_service "suptech-environnement" "pnpm --filter @erp-uib/suptech-env dev -- --host 127.0.0.1 --port 5176"
start_service "app-interne" "pnpm --filter @erp-uib/app-interne dev -- --host 127.0.0.1 --port 5180"

echo
echo "Services are launching:"
echo "  Payload/admin:          http://localhost:3000"
echo "  API Swagger:            http://localhost:3005/api"
echo "  UIB:                    http://localhost:5173"
echo "  SupTech Sante:          http://localhost:5174"
echo "  SupTech Info:           http://localhost:5175"
echo "  SupTech Environnement:  http://localhost:5176"
echo "  App interne:            http://localhost:5180"
echo
echo "Keep the opened terminal windows running while you work."

if command -v powershell.exe >/dev/null 2>&1; then
  read -r -p "Press Enter to close this launcher..."
else
  wait
fi
