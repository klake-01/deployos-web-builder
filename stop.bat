@echo off
setlocal EnableExtensions EnableDelayedExpansion

cd /d "%~dp0"

set "REMOVE_VOLUMES=0"
set "SILENT=0"
set "PORT=3000"

:parse_args
if "%~1"=="" goto :args_done
if /i "%~1"=="--volumes" (
  set "REMOVE_VOLUMES=1"
  shift
  goto :parse_args
)
if /i "%~1"=="--silent" (
  set "SILENT=1"
  shift
  goto :parse_args
)
if /i "%~1"=="--help" goto :show_help
if /i "%~1"=="-h" goto :show_help
echo [DeployOS] Unknown option: %~1
goto :show_help

:args_done

if exist ".env" (
  for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    if /i "%%A"=="PORT" if not "%%B"=="" set "PORT=%%B"
  )
)

echo ============================================================================
echo   DeployOS - Stopping Local Environment
echo ============================================================================

rem 1. Stop Docker Compose stack if Docker daemon is reachable
where docker >nul 2>&1
if not errorlevel 1 (
  docker info >nul 2>&1
  if not errorlevel 1 (
    if "%REMOVE_VOLUMES%"=="1" (
      echo [DeployOS] Stopping Docker services and removing named volumes...
      docker compose down -v --remove-orphans
    ) else (
      echo [DeployOS] Stopping Docker services (preserving persistent data volumes)...
      docker compose down --remove-orphans
    )
  )
)

rem 2. Stop any local Node.js server window launched by start.bat --local
taskkill /fi "WINDOWTITLE eq DeployOS-Local-Server*" /t /f >nul 2>&1

rem 3. Clean up any remaining process listening on PORT (local mode)
for /f "tokens=5" %%P in ('netstat -ano 2^>nul ^| findstr /r ":%PORT% .*LISTENING"') do (
  if not "%%P"=="0" (
    echo [DeployOS] Stopping local listener on port %PORT% (PID %%P)...
    taskkill /pid %%P /t /f >nul 2>&1
  )
)

echo [DeployOS] All DeployOS services have been stopped cleanly.
if "%SILENT%"=="0" (
  echo %cmdcmdline% | find /i "%~0" >nul
  if not errorlevel 1 pause
)
exit /b 0

:show_help
echo.
echo Usage: stop.bat [options]
echo   --volumes    Also remove Docker named volumes (wipes local DB, Redis, and store data)
echo   --help       Show this help message
echo.
exit /b 0
