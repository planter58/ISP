@echo off
echo ============================================
echo   ISP Billing System - Complete Setup
echo ============================================

echo.
echo Step 1: Installing dependencies...
echo ===================================

echo Installing root dependencies...
call npm install

echo Installing backend dependencies...
cd backend
call npm install

echo Installing frontend dependencies...
cd ..\frontend
call npm install

echo.
echo ✅ All dependencies installed!

echo.
echo Step 2: Starting servers...
echo ===========================

echo Starting Backend Server (port 5000)...
cd ..\backend
start "ISP Backend" cmd /k "npm start"

echo Waiting 10 seconds for backend to initialize...
timeout /t 10 /nobreak

echo Starting Frontend Server (port 3001)...
cd ..\frontend
start "ISP Frontend" cmd /k "npm start"

echo.
echo ============================================
echo   🎉 ISP Billing System Starting!
echo ============================================
echo.
echo 🌐 Frontend: http://localhost:3001
echo 🔧 Backend:  http://localhost:5000
echo.
echo 🔑 Demo Login Credentials:
echo    Admin:    admin@jamiiconnect.co.ke / admin123
echo    Customer: john.doe@gmail.com / customer123
echo.
echo 📱 M-Pesa Test: Phone 254708374149, PIN 1234
echo.
echo ⚠️  Wait 30-60 seconds for React to compile
echo    Check the opened terminal windows for status
echo.
pause
