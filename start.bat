@echo off
setlocal
cd /d "%~dp0"

set PORT=8080
echo.
echo [CVcraft] Starting local server on port %PORT%...
echo [CVcraft] Open http://localhost:%PORT% in your browser
echo [CVcraft] Press Ctrl+C to stop
echo.

REM Try Python 3 first
where python >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    python -c "import sys; sys.exit(0 if sys.version_info[0] >= 3 else 1)" >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        echo [CVcraft] Using Python http.server
        python -m http.server %PORT%
        goto :end
    )
)

REM Try `py` launcher (Windows Python launcher)
where py >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [CVcraft] Using py -3 http.server
    py -3 -m http.server %PORT%
    goto :end
)

REM Try Node (via npx serve)
where npx >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [CVcraft] Using npx serve
    npx --yes serve -l %PORT% .
    goto :end
)

REM Fallback to PowerShell-based server
where powershell >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [CVcraft] Falling back to PowerShell server
    powershell -ExecutionPolicy Bypass -File "%~dp0start.ps1"
    goto :end
)

echo.
echo [CVcraft] No suitable server runtime found.
echo [CVcraft] Install Python 3 (https://python.org) or Node.js (https://nodejs.org).
pause

:end
endlocal
