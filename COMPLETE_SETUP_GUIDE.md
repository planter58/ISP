# 🎯 **EXACT STEP-BY-STEP DATABASE SETUP & DEPLOYMENT**

## ✅ **Current Status**
- ✅ Complete ISP billing system created
- ✅ Database schema with 7 tables designed
- ✅ M-Pesa integration ready
- ✅ Frontend and backend code complete
- ⏳ Need to complete database setup

---

## 🗄️ **STEP 1: PostgreSQL Installation** (5 minutes)

### Windows - Quick Install
```powershell
# Download PostgreSQL installer
# Visit: https://www.postgresql.org/download/windows/
# Download version 15 or later
# Run installer with these settings:
```

**Installation Settings:**
- ✅ Port: `5432` (default)
- ✅ Superuser: `postgres`
- ✅ Password: Choose strong password (remember this!)
- ✅ Start service automatically: Yes

**Test Installation:**
```powershell
# Open PowerShell and test
psql --version
# Should show: psql (PostgreSQL) 15.x
```

---

## 🔧 **STEP 2: Create Database** (2 minutes)

```powershell
# Connect to PostgreSQL (enter password when prompted)
psql -U postgres

# You should see: postgres=#
```

**Run these SQL commands:**
```sql
-- Create database
CREATE DATABASE isp_billing;

-- Create user
CREATE USER isp_user WITH PASSWORD 'SecurePass123!';

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE isp_billing TO isp_user;
GRANT ALL ON SCHEMA public TO isp_user;

-- Test connection
\c isp_billing isp_user

-- Exit
\q
```

**Verify database creation:**
```powershell
psql -U isp_user -d isp_billing -h localhost
# Should connect successfully and show: isp_billing=>
\q
```

---

## ⚙️ **STEP 3: Configure Environment** (3 minutes)

**Update your database password in `backend/.env`:**
```env
# Replace with your actual PostgreSQL password
DB_PASSWORD=SecurePass123!

# Generate secure JWT secret (copy this exact line for now)
JWT_SECRET=isp-billing-jwt-secret-super-secure-64-characters-long-random-key-2024

# Keep M-Pesa in sandbox mode for testing
MPESA_ENVIRONMENT=sandbox
```

**Complete `.env` file should look like:**
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=isp_billing
DB_USER=isp_user
DB_PASSWORD=SecurePass123!

JWT_SECRET=isp-billing-jwt-secret-super-secure-64-characters-long-random-key-2024
JWT_EXPIRES_IN=7d

MPESA_CONSUMER_KEY=your_consumer_key_from_safaricom
MPESA_CONSUMER_SECRET=your_consumer_secret_from_safaricom
MPESA_PASSKEY=your_passkey_from_safaricom
MPESA_SHORTCODE=174379
MPESA_ENVIRONMENT=sandbox

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

PORT=5000
NODE_ENV=development
```

---

## 📦 **STEP 4: Install Dependencies** (5 minutes)

```powershell
# Navigate to project root
cd "C:\Users\johns\Music\ISP"

# Install all dependencies (root, backend, frontend)
npm run install:all
```

**This will install:**
- Root dependencies (concurrently for dev)
- Backend dependencies (Express, PostgreSQL driver, bcrypt, etc.)
- Frontend dependencies (React, Material-UI, Axios, etc.)

---

## 🗄️ **STEP 5: Setup Database Tables** (2 minutes)

```powershell
# Navigate to backend
cd backend

# Create all tables and indexes
npm run migrate
```

**Expected output:**
```
🚀 Starting database migration...
✅ Users table created
✅ Plans table created
✅ Subscriptions table created
✅ Usage logs table created
✅ Payments table created
✅ Invoices table created
✅ Notifications table created
✅ Indexes created
✅ Triggers created
🎉 Database migration completed successfully!
```

---

## 🌱 **STEP 6: Add Sample Data** (1 minute)

```powershell
# Still in backend directory
npm run seed
```

**Expected output:**
```
🌱 Starting database seeding...
✅ Admin user created
✅ Sample customers created
✅ Internet plans created
✅ Sample subscriptions created
✅ Sample usage logs created
✅ Sample payments created
✅ Sample invoices created
🎉 Database seeding completed successfully!

📊 Sample Data Summary:
- 1 Admin user (admin@jamiiconnect.co.ke / admin123)
- 3 Customer users (password: customer123)
- 5 Internet plans
- 3 Active subscriptions
- Sample usage logs, payments, and invoices
```

---

## 🚀 **STEP 7: Start the Application** (1 minute)

```powershell
# Go back to project root
cd ..

# Start both frontend and backend
npm run dev
```

**Expected output:**
```
> concurrently "npm run server:dev" "npm run client:dev"

[0] > nodemon server.js
[1] > react-scripts start
[0] 🗄️ Connected to PostgreSQL database
[0] 🚀 Server running on port 5000
[1] webpack compiled with 0 errors
[1] Local: http://localhost:3000
```

---

## 🎯 **STEP 8: Test the System** (2 minutes)

### Frontend Access
- **URL**: http://localhost:3000
- **Login**: `admin@jamiiconnect.co.ke` / `admin123`
- **Customer Login**: `john.doe@gmail.com` / `customer123`

### Backend API
- **Health Check**: http://localhost:5000/api/health
- **API Documentation**: Available in code comments

### Test Features
1. ✅ Login with admin account
2. ✅ View customer dashboard
3. ✅ Check internet plans
4. ✅ View usage statistics
5. ✅ Test billing features

---

## 🔧 **STEP 9: M-Pesa Setup** (Optional - For Real Payments)

### Get Safaricom Sandbox Credentials
1. Visit: https://developer.safaricom.co.ke/
2. Create account and login
3. Create new app → Select "Lipa Na M-Pesa Online"
4. Get credentials:
   - Consumer Key
   - Consumer Secret
   - Passkey

### Update Environment
```env
MPESA_CONSUMER_KEY=YourActualConsumerKey
MPESA_CONSUMER_SECRET=YourActualConsumerSecret
MPESA_PASSKEY=YourActualPasskey
```

### Test M-Pesa Integration
- Use sandbox phone number: 254708374149
- PIN: 1234
- Test small payment (KES 1)

---

## 🌐 **STEP 10: Deploy to Production** (Choose One)

### Option A: Heroku (Easiest)
```bash
# Install Heroku CLI first
heroku create your-isp-app
heroku addons:create heroku-postgresql:mini
git push heroku main
heroku run npm run migrate
heroku run npm run seed
```

### Option B: DigitalOcean (More Control)
- Create $12/month droplet (Ubuntu 22.04)
- Follow detailed deployment guide
- Configure domain and SSL

### Option C: Shared Hosting
- Export database schema
- Upload files via FTP
- Configure environment variables in hosting panel

---

## 📋 **What You Now Have**

### Complete ISP Billing System:
- 👥 **Customer Management**: Registration, profiles, authentication
- 📦 **Plan Management**: Internet packages with flexible pricing
- 💳 **Payment Processing**: M-Pesa integration with STK Push
- 📊 **Usage Tracking**: Data usage monitoring and analytics
- 📄 **Billing System**: Automated invoicing and payment tracking
- 👨‍💼 **Admin Dashboard**: Complete business management
- 📱 **Responsive Design**: Works on desktop and mobile
- 🔒 **Security**: JWT auth, password hashing, input validation

### Technical Features:
- **Backend**: Node.js/Express with PostgreSQL
- **Frontend**: React with Material-UI
- **Database**: 7 optimized tables with relationships
- **Performance**: Indexes, connection pooling, query optimization
- **Scaling**: Partitioning strategies, caching ready
- **Monitoring**: Logging, error handling, health checks

---

## 🆘 **Troubleshooting**

### Database Connection Issues
```powershell
# Test PostgreSQL connection
psql -U postgres -c "SELECT version();"

# Check if service is running
Get-Service postgresql*

# Start service if stopped
net start postgresql-x64-15
```

### Migration Fails
```powershell
# Reset and try again
psql -U isp_user -d isp_billing -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
npm run migrate
```

### Port Already in Use
```powershell
# Find process using port 3000 or 5000
netstat -ano | findstr :3000
netstat -ano | findstr :5000

# Kill process if needed
taskkill /PID <process_id> /F
```

---

## 🎉 **Success! Your ISP Billing System is Live**

**Next Steps:**
1. ✅ Customize branding and colors
2. ✅ Add your business information
3. ✅ Configure M-Pesa with real credentials
4. ✅ Set up customer onboarding process
5. ✅ Deploy to production when ready

**You now have a complete, professional ISP billing system ready to manage customers and process payments in Kenya!**
