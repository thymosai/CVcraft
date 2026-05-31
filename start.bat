@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js가 필요합니다. https://nodejs.org 에서 LTS 설치 후 다시 실행하세요.
  pause
  exit /b 1
)
if not exist node_modules (
  echo 처음 실행: 의존성 설치 중... ^(최초 1회, 2-3분 소요^)
  call npm install
  if errorlevel 1 ( pause & exit /b 1 )
)
echo.
echo CVcraft-v2 dev server: http://localhost:5174
echo 한 번만 실행해두면 됩니다. 코드 수정 시 자동 새로고침. Ctrl+C 로 종료.
echo.
call npm run dev
endlocal
