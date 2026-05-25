#!/usr/bin/env bash

set -euo pipefail

# Default configuration
BACKEND_PORT="${BACKEND_PORT:-8000}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"
BACKEND_HOST="${BACKEND_HOST:-127.0.0.1}"
FRONTEND_HOST="${FRONTEND_HOST:-127.0.0.1}"
WITH_QUEUE="${WITH_QUEUE:-false}"

# Parse command-line arguments
while [[ $# -gt 0 ]]; do
  case "$1" in
    --backend-port)
      BACKEND_PORT="$2"
      shift 2
      ;;
    --frontend-port)
      FRONTEND_PORT="$2"
      shift 2
      ;;
    --backend-host)
      BACKEND_HOST="$2"
      shift 2
      ;;
    --frontend-host)
      FRONTEND_HOST="$2"
      shift 2
      ;;
    --with-queue)
      WITH_QUEUE="true"
      shift
      ;;
    -h|--help)
      echo "Usage: ./run.sh [OPTIONS]"
      echo ""
      echo "Options:"
      echo "  --backend-port PORT     Backend port (default: 8000)"
      echo "  --frontend-port PORT    Frontend port (default: 5173)"
      echo "  --backend-host HOST     Backend host (default: 127.0.0.1)"
      echo "  --frontend-host HOST    Frontend host (default: 127.0.0.1)"
      echo "  --with-queue            Start queue worker"
      echo "  -h, --help              Show this help message"
      exit 0
      ;;
    *)
      echo "Unknown option: $1"
      exit 1
      ;;
  esac
done

# Resolve paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="${SCRIPT_DIR}/backend"
FRONTEND_DIR="${SCRIPT_DIR}/frontend"

# Prefer running in separate Windows Terminal tabs when available
to_win_path() {
  local p="$1"
  if command -v cygpath >/dev/null 2>&1; then
    cygpath -w "$p"
    return
  fi
  echo "$p"
}

# Detect OS
IS_WINDOWS=false
IS_MAC=false
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "cygwin" || "$OSTYPE" == "win32" ]]; then
  IS_WINDOWS=true
elif [[ "$OSTYPE" == "darwin"* ]]; then
  IS_MAC=true
fi

# Detect package manager for frontend
FRONTEND_PM="npm"
if command -v bun >/dev/null 2>&1; then
  FRONTEND_PM="bun"
fi

# Detect available PowerShell (Windows only)
PS_SHELL=""
PS_ARGS=""
if [[ "$IS_WINDOWS" == "true" ]]; then
  PS_SHELL="powershell.exe"
  if command -v pwsh.exe >/dev/null 2>&1; then
    PS_SHELL="pwsh"
  elif command -v pwsh >/dev/null 2>&1; then
    PS_SHELL="pwsh"
  fi
  PS_ARGS="-ExecutionPolicy Bypass"
fi

# Validate directories
if [[ ! -d "$BACKEND_DIR" ]]; then
  echo "Error: Backend directory not found: $BACKEND_DIR" >&2
  exit 1
fi

if [[ ! -d "$FRONTEND_DIR" ]]; then
  echo "Error: Frontend directory not found: $FRONTEND_DIR" >&2
  exit 1
fi

if [[ "$IS_WINDOWS" == "true" ]] && command -v wt >/dev/null 2>&1; then
  BACKEND_WD="$(to_win_path "$BACKEND_DIR")"
  FRONTEND_WD="$(to_win_path "$FRONTEND_DIR")"

  BACKEND_CMD="php artisan serve --host=${BACKEND_HOST} --port=${BACKEND_PORT}"
  FRONTEND_CMD="${FRONTEND_PM} run dev -- --host=${FRONTEND_HOST} --port=${FRONTEND_PORT}"

  WT_ARGS=(
    -w 0
    new-tab --title "GAWI Backend" -d "${BACKEND_WD}" "${PS_SHELL}" ${PS_ARGS} -NoExit -Command "${BACKEND_CMD}"
    ";"
    new-tab --title "GAWI Frontend" -d "${FRONTEND_WD}" "${PS_SHELL}" ${PS_ARGS} -NoExit -Command "${FRONTEND_CMD}"
  )

  if [[ "$WITH_QUEUE" == "true" ]]; then
    QUEUE_CMD="php artisan queue:listen --tries=1"
    WT_ARGS+=(
      ";"
      new-tab --title "GAWI Queue" -d "${BACKEND_WD}" "${PS_SHELL}" ${PS_ARGS} -NoExit -Command "${QUEUE_CMD}"
    )
  fi

  wt "${WT_ARGS[@]}" >/dev/null 2>&1 || wt "${WT_ARGS[@]}"

  echo ""
  echo "Backend:  http://${BACKEND_HOST}:${BACKEND_PORT}"
  echo "Frontend: http://${FRONTEND_HOST}:${FRONTEND_PORT}"
  [[ "$WITH_QUEUE" == "true" ]] && echo "Queue:    running"
  exit 0
elif [[ "$IS_MAC" == "true" ]]; then
  # Use AppleScript to open tabs in Terminal.app
  echo "Starting services in new Terminal tabs..."
  
  osascript <<EOF
    tell application "Terminal"
      activate
      -- Backend tab
      do script "cd \"$BACKEND_DIR\" && php artisan serve --host=$BACKEND_HOST --port=$BACKEND_PORT"
      -- Frontend tab
      tell application "System Events" to keystroke "t" using command down
      do script "cd \"$FRONTEND_DIR\" && ${FRONTEND_PM} run dev -- --host=$FRONTEND_HOST --port=$FRONTEND_PORT" in front window
      $( [[ "$WITH_QUEUE" == "true" ]] && echo '
      -- Queue tab
      tell application "System Events" to keystroke "t" using command down
      do script "cd \"'$BACKEND_DIR'\" && php artisan queue:listen --tries=1" in front window
      ' )
    end tell
EOF

  echo ""
  echo "Backend:  http://${BACKEND_HOST}:${BACKEND_PORT}"
  echo "Frontend: http://${FRONTEND_HOST}:${FRONTEND_PORT}"
  [[ "$WITH_QUEUE" == "true" ]] && echo "Queue:    running"
  exit 0
fi

# Start backend
echo "Starting backend on http://${BACKEND_HOST}:${BACKEND_PORT}..."
(cd "$BACKEND_DIR" && php artisan serve --host="$BACKEND_HOST" --port="$BACKEND_PORT") &
BACKEND_PID=$!

# Start queue worker if requested
if [[ "$WITH_QUEUE" == "true" ]]; then
  echo "Starting queue worker..."
  (cd "$BACKEND_DIR" && php artisan queue:listen --tries=1) &
  QUEUE_PID=$!
fi

# Start frontend
echo "Starting frontend on http://${FRONTEND_HOST}:${FRONTEND_PORT}..."
(cd "$FRONTEND_DIR" && ${FRONTEND_PM} run dev -- --host="$FRONTEND_HOST" --port="$FRONTEND_PORT") &
FRONTEND_PID=$!

echo ""
echo "Backend:  http://${BACKEND_HOST}:${BACKEND_PORT}"
echo "Frontend: http://${FRONTEND_HOST}:${FRONTEND_PORT}"
[[ "$WITH_QUEUE" == "true" ]] && echo "Queue:    running"
echo ""
echo "Press Ctrl+C to stop all services"

# Cleanup on exit
cleanup() {
  echo ""
  echo "Stopping services..."
  kill "$BACKEND_PID" 2>/dev/null || true
  kill "$FRONTEND_PID" 2>/dev/null || true
  [[ -n "${QUEUE_PID:-}" ]] && kill "$QUEUE_PID" 2>/dev/null || true
  exit 0
}
trap cleanup INT TERM

# Wait for all background processes
wait
