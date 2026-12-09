@echo off
setlocal EnableExtensions EnableDelayedExpansion

cd /d "%~dp0"

set "MODE=docker"
set "BUILD_FLAG=--build"
set "PORT=3000"

:parse_args
if "%~1"=="" goto :args_done
if /i "%~1"=="--local" (
  set "MODE=local"
  shift
  goto :parse_args
)
if /i "%~1"=="--no-build" (
  set "BUILD_FLAG="
  shift
  goto :parse_args
)
if /i "%~1"=="--build" (
  set "BUILD_FLAG=--build"
  shift
  goto :parse_args
)
if /i "%~1"=="--help" goto :show_help
if /i "%~1"=="-h" goto :show_help
echo [DeployOS] Unknown option: %~1
goto :show_help

:args_done

echo ============================================================================
echo   DeployOS - Starting Local Environment
echo ============================================================================

rem Ensure .env exists on first run
if not exist ".env" (
  if exist ".env.example" (
    echo [DeployOS] Creating .env from .env.example...
    copy /y ".env.example" ".env" >nul
  ) else (
    echo [DeployOS] ERROR: Missing .env.example template.
    exit /b 1
  )
)

rem Load PORT override from .env if configured
for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
  if /i "%%A"=="PORT" if not "%%B"=="" set "PORT=%%B"
)

if /i "%MODE%"=="local" goto :start_local

rem Verify Docker Desktop / daemon availability
where docker >nul 2>&1
if errorlevel 1 (
  echo [DeployOS] Docker CLI was not found on PATH.
  echo [DeployOS] Falling back to local Node.js mode (use --local to skip Docker check).
  goto :start_local
)

docker info >nul 2>&1
if errorlevel 1 (
  echo [DeployOS] Docker daemon is not running.
  echo [DeployOS] Start Docker Desktop and re-run start.bat, or run: start.bat --local
  exit /b 1
)

echo [DeployOS] Starting Docker Compose stack (app, redis, postgres)...
docker compose up -d %BUILD_FLAG%
if errorlevel 1 (
  echo [DeployOS] ERROR: docker compose up failed. Check logs with: docker compose logs
  exit /b 1
)

call :wait_for_health
if errorlevel 1 (
  echo [DeployOS] ERROR: DeployOS did not become healthy on http://localhost:%PORT%/api/health
  echo [DeployOS] Inspect container logs with: docker compose logs --tail=50 app
  exit /b 1
)

echo.
docker compose ps
goto :print_success

:start_local
echo [DeployOS] Starting in local Node.js mode on port %PORT%...

where node >nul 2>&1
if errorlevel 1 (
  echo [DeployOS] ERROR: Node.js is not installed or not on PATH. Install Node.js 22+ first.
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo [DeployOS] ERROR: npm is not available on PATH.
  exit /b 1
)

if not exist "node_modules" (
  echo [DeployOS] Installing npm dependencies...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [DeployOS] ERROR: npm install failed.
    exit /b 1
  )
)

echo [DeployOS] Launching local Express + Vite server window...
start "DeployOS-Local-Server" /min cmd /c "cd /d ""%~dp0"" && npm run dev"

call :wait_for_health
if errorlevel 1 (
  echo [DeployOS] ERROR: Local server did not respond on http://localhost:%PORT%/api/health
  exit /b 1
)

:print_success
echo.
echo ============================================================================
echo   DeployOS is running and healthy!
echo ----------------------------------------------------------------------------
echo   Website        : http://localhost:%PORT%
echo   Documentation  : http://localhost:%PORT%/docs
echo   Blog           : http://localhost:%PORT%/blog
echo   Admin Console  : http://localhost:%PORT%/my-admin-deployos
echo   Health Check   : http://localhost:%PORT%/api/health
echo ----------------------------------------------------------------------------
echo   Stop stack     : stop.bat
echo   Restart stack  : restart.bat
echo ============================================================================
call :maybe_pause
exit /b 0

:wait_for_health
echo [DeployOS] Waiting for http://localhost:%PORT%/api/health ...
set /a ATTEMPTS=0
:health_loop
set /a ATTEMPTS+=1
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:%PORT%/api/health' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 (
  echo [DeployOS] Health check passed!
  exit /b 0
)
if %ATTEMPTS% GEQ 30 (
  exit /b 1
)
timeout /t 2 /nobreak >nul
goto :health_loop

:show_help
echo.
echo Usage: start.bat [options]
echo   --build      Build or rebuild Docker images before starting (default)
echo   --no-build   Start existing Docker images without rebuilding
echo   --local      Run directly with local Node.js (npm run dev) without Docker
echo   --help       Show this help message
echo.
exit /b 0

:maybe_pause
echo %cmdcmdline% | find /i "%~0" >nul
if not errorlevel 1 pause
exit /b 0
