@echo off
setlocal
cd /d "%~dp0"

set "PY="
if "%PY%"=="" (
  where py >nul 2>nul
  if not errorlevel 1 (
    py -3 -c "import sys; sys.exit(0)" >nul 2>nul
    if not errorlevel 1 set "PY=py"
  )
)

if "%PY%"=="" (
  for /f "delims=" %%P in ('where python 2^>nul') do (
    echo %%P | findstr /I "WindowsApps" >nul
    if errorlevel 1 (
      set "PY=%%P"
      goto :found_py
    )
  )
)

:found_py
if "%PY%"=="" (
  echo [ERROR] Python 3 not found.
  echo You can still double-click review.html to use offline mode.
  pause
  exit /b 1
)

echo Starting Ping-Pong Form Analyzer...
if /I "%PY%"=="py" (
  py -3 "%~dp0serve.py"
) else (
  "%PY%" "%~dp0serve.py"
)
if errorlevel 1 (
  echo.
  echo [ERROR] Local server stopped with an error.
  pause
  exit /b 1
)
