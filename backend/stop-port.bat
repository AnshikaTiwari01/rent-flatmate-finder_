@echo off
echo Stopping anything on port 8080...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080 ^| findstr LISTENING') do (
  echo Killing PID %%a
  taskkill /PID %%a /F >nul 2>&1
)
echo Done. Port 8080 should be free now.
pause
