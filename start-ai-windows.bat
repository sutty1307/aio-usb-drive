@echo off
setlocal EnableDelayedExpansion

set "USB=%~dp0"
set "ENGINE=%USB%ai-engine"
set "POCKETAI_DATA=%USB%ai-engine\data"

echo.
echo  ==========================================
echo    ^^  PocketAI - Your Personal AI Engine
echo  ==========================================
echo.

:: Check Node.js
where node >nul 2>&1
if errorlevel 1 (
    echo  [ERROR] Node.js is required but not installed.
    echo.
    echo  Download Node.js from: https://nodejs.org/
    echo  (LTS version recommended)
    echo.
    pause & exit /b 1
)

for /f "tokens=*" %%v in ('node -e "process.stdout.write(process.version)"') do set NODE_VER=%%v
echo  Node.js: %NODE_VER%

:: Find Ollama binary (check USB first, then system PATH)
set "OLLAMA_BIN="
if exist "%USB%ollama\ollama.exe"       set "OLLAMA_BIN=%USB%ollama\ollama.exe"
if exist "%USB%Shared\bin\ollama.exe"   set "OLLAMA_BIN=%USB%Shared\bin\ollama.exe"
if exist "%USB%bin\ollama.exe"          set "OLLAMA_BIN=%USB%bin\ollama.exe"
if "!OLLAMA_BIN!"=="" (
    where ollama >nul 2>&1
    if not errorlevel 1 set "OLLAMA_BIN=ollama"
)

:: Start Ollama if not already running
set "OLLAMA_STARTED=0"
curl -s --max-time 1 http://127.0.0.1:11434/api/tags >nul 2>&1
if errorlevel 1 (
    if not "!OLLAMA_BIN!"=="" (
        echo  Starting Ollama...
        if exist "%USB%models" set "OLLAMA_MODELS=%USB%models"
        if exist "%USB%Shared\models" set "OLLAMA_MODELS=%USB%Shared\models"
        start /min "Ollama" "!OLLAMA_BIN!" serve
        timeout /t 3 /nobreak >nul
        set "OLLAMA_STARTED=1"
    ) else (
        echo  [WARN] Ollama not found - model list will be empty.
        echo         Install from: https://ollama.com/download
    )
) else (
    echo  Ollama already running.
)

:: Start PocketAI server
echo  Starting PocketAI server...
start /min "PocketAI-Server" node "%ENGINE%\server.mjs"
timeout /t 2 /nobreak >nul

:: Open browser
echo  Opening browser...
start http://127.0.0.1:3737

echo.
echo  PocketAI is live at http://127.0.0.1:3737
echo.
echo  Press any key to STOP PocketAI and exit.
pause >nul

:: Shutdown
echo  Stopping PocketAI...
for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr ":3737 "') do (
    taskkill /f /pid %%p >nul 2>&1
)
taskkill /f /fi "WINDOWTITLE eq PocketAI-Server" >nul 2>&1
if !OLLAMA_STARTED!==1 taskkill /f /im ollama.exe >nul 2>&1

echo  Stopped. Goodbye!
timeout /t 1 /nobreak >nul
