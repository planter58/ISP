@echo off
chcp 65001 >nul
title ISP Billing System Setup

echo.
echo 🚀 ISP Billing System - Complete Setup and Launch
echo ==================================================
echo.
echo 📋 Configuration:
echo    - Backend: http://localhost:5000
echo    - Frontend: http://localhost:3001
echo    - Database: PostgreSQL (isp_billing)
echo.

echo 📋 Step 1: Checking system requirements...
echo ------------------------------------------
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js not found. Please install Node.js 16+ from https://nodejs.org/
    pause
    exit /b 1
)

npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm not found. Please install Node.js with npm.
    pause
    exit /b 1
)

echo ✅ Node.js and npm are installed

psql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  PostgreSQL not found in PATH
    echo    Please ensure PostgreSQL is installed and accessible
    echo    Download from: https://www.postgresql.org/download/windows/
    echo.
) else (
    echo ✅ PostgreSQL is available
)

echo.
echo 📦 Step 2: Installing dependencies...
echo ------------------------------------

echo Installing root dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install root dependencies
    pause
    exit /b 1
)

echo Installing backend dependencies...
cd backend
call npm install express cors helmet bcryptjs jsonwebtoken pg dotenv nodemon express-rate-limit express-validator axios moment node-cron nodemailer
if %errorlevel% neq 0 (
    echo ❌ Failed to install backend dependencies
    pause
    exit /b 1
)

echo Installing frontend dependencies...
cd ..\frontend
call npm install react react-dom react-router-dom @mui/material @emotion/react @emotion/styled axios react-hook-form yup @hookform/resolvers react-hot-toast @mui/icons-material
if %errorlevel% neq 0 (
    echo ❌ Failed to install frontend dependencies
    pause
    exit /b 1
)

cd ..
echo ✅ All dependencies installed successfully

echo.
echo � Step 3: Testing configuration...
echo ----------------------------------
cd backend
call node test-config.js
if %errorlevel% neq 0 (
    echo.
    echo ⚠️  Configuration test found issues.
    echo    Please check the error messages above and fix them.
    echo    Common fixes:
    echo    1. Ensure PostgreSQL is running: net start postgresql-x64-15
    echo    2. Create database: psql -U postgres -c "CREATE DATABASE isp_billing;"
    echo    3. Check DB_PASSWORD in backend\.env file
    echo.
    set /p continue="Continue anyway? (y/N): "
    if /i not "%continue%"=="y" (
        pause
        exit /b 1
    )
)

echo.
echo �️ Step 4: Setting up database...
echo --------------------------------

echo Creating database tables...
call npm run migrate
if %errorlevel% neq 0 (
    echo ❌ Database migration failed
    echo 💡 Try: psql -U postgres -c "CREATE DATABASE isp_billing;"
    pause
    exit /b 1
)

echo Adding sample data...
call npm run seed
if %errorlevel% neq 0 (
    echo ❌ Database seeding failed
    pause
    exit /b 1
)

echo ✅ Database setup completed

echo.
echo 🚀 Starting ISP Billing System...
echo ===============================

echo.
echo Starting backend server on port 5000...
start "ISP Backend" cmd /k "cd backend && npm start"

echo.
echo Waiting 15 seconds for backend to initialize...
timeout /t 15 /nobreak > nul

echo.
echo Testing backend health...
curl -s http://localhost:5000/api/health > temp_health.json 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] Backend health check failed - may need more time to start
) else (
    echo [SUCCESS] Backend is responding
)
del temp_health.json 2>nul

echo.
echo Starting frontend server on port 3001...
start "ISP Frontend" cmd /k "cd frontend && npm start"

echo.
echo ================================
echo   SETUP COMPLETE!
echo ================================
echo.
echo 🎉 Your ISP Billing System is starting up:
echo.
echo 🌐 Backend API:  http://localhost:5000
echo 💻 Frontend App: http://localhost:3001
echo.
echo 🔑 Login credentials:
echo 👨‍💼 Admin:    admin@jamiiconnect.co.ke / admin123
echo 👤 Customer: john.doe@gmail.com / customer123
echo.
echo 📱 M-Pesa Test: Phone 254708374149, PIN 1234
echo.
echo ⚠️  IMPORTANT:
echo - Wait 30-60 seconds for frontend to fully load
echo - Check both terminal windows for any errors
echo - If port 3001 is busy, frontend will use 3002
echo.
echo � For detailed testing instructions, see:
echo    COMPLETE_TESTING_SCRIPT.md
echo.
echo Press any key to close this window...
pause > nul
