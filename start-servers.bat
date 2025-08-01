@echo off
echo Starting ISP Billing System...
echo.

echo Starting Backend Server...
start "ISP Backend" cmd /k "cd /d C:\Users\johns\Music\ISP\backend && npm start"

echo Waiting 10 seconds for backend to start...
timeout /t 10 /nobreak

echo Starting Frontend Server...
start "ISP Frontend" cmd /k "cd /d C:\Users\johns\Music\ISP\frontend && npm start"

echo.
echo Servers are starting...
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:3001
echo.
echo Check the opened terminal windows for any errors.
pause
