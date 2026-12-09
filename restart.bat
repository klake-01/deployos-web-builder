@echo off
setlocal EnableExtensions EnableDelayedExpansion

cd /d "%~dp0"

set "PASSTHROUGH="

:parse_args
if "%~1"=="" goto :args_done
if /i "%~1"=="--help" goto :show_help
if /i "%~1"=="-h" goto :show_help
set "PASSTHROUGH=!PASSTHROUGH! %~1"
shift
goto :parse_args

:args_done

echo ============================================================================
echo   DeployOS - Restarting Local Environment
echo ============================================================================

call "%~dp0stop.bat" --silent
if errorlevel 1 (
  echo [DeployOS] WARNING: stop.bat reported a non-zero exit code; continuing restart...
)

timeout /t 1 /nobreak >nul

call "%~dp0start.bat" %PASSTHROUGH%
set "EXIT_CODE=%errorlevel%"

if not "%EXIT_CODE%"=="0" (
  echo [DeployOS] ERROR: Restart failed with exit code %EXIT_CODE%.
  exit /b %EXIT_CODE%
)

exit /b 0

:show_help
echo.
echo Usage: restart.bat [options]
echo   --build      Rebuild Docker images during restart (default)
echo   --no-build   Restart Docker containers without rebuilding images
echo   --local      Restart local Node.js dev server instead of Docker
echo   --help       Show this help message
echo.
exit /b 0
