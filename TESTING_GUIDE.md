# 🧪 Complete ISP Billing System Testing Guide

## 📋 **Phase 1: Environment Setup & Database Configuration**

### Step 1: Database Setup (PostgreSQL)

**Option A: Quick PostgreSQL Setup (if not installed)**
```powershell
# Download and install PostgreSQL from: https://www.postgresql.org/download/windows/
# During installation, set password to: postgres123
# Keep default port: 5432
```

**Option B: Use Existing PostgreSQL**
```powershell
# Connect to PostgreSQL and create database
psql -U postgres

# Enter your PostgreSQL password when prompted
# Then run these SQL commands:
```

```sql
-- Create database
CREATE DATABASE isp_billing;

-- Create user (optional, using postgres user for simplicity)
\c isp_billing;

-- Verify database
SELECT current_database();

-- Exit
\q
```

### Step 2: Install Dependencies
```powershell
# Navigate to project directory
cd "C:\Users\johns\Music\ISP"

# Install all dependencies (this may take 2-3 minutes)
npm run install:all
```

**Expected Output:**
```
> isp-billing-system@1.0.0 install:all
> npm install && cd backend && npm install && cd ../frontend && npm install

✅ Root dependencies installed
✅ Backend dependencies installed  
✅ Frontend dependencies installed
```

### Step 3: Environment Configuration

Your backend/.env is already configured with test credentials:

```env
# Database Configuration (Update DB_PASSWORD if different)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=isp_billing
DB_USER=postgres
DB_PASSWORD=postgres123

# Server Configuration  
PORT=5000
FRONTEND_URL=http://localhost:3000

# M-Pesa Sandbox (Ready for testing)
MPESA_ENVIRONMENT=sandbox
MPESA_SHORTCODE=174379
```

**🔧 If your PostgreSQL password is different, update it:**
```powershell
# Edit backend/.env and change DB_PASSWORD to your actual password
notepad backend\.env
```

### Step 4: Database Migration & Seeding
```powershell
# Navigate to backend
cd backend

# Create all database tables
npm run migrate

# Add sample data
npm run seed
```

**Expected Output:**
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

🌱 Starting database seeding...
✅ Admin user created
✅ Sample customers created
✅ Internet plans created
✅ Sample subscriptions created
✅ Sample usage logs created
✅ Sample payments created
✅ Sample invoices created
🎉 Database seeding completed successfully!
```

---

## 🚀 **Phase 2: Start Backend & Frontend Servers**

### Step 1: Verify System Setup
```powershell
# From project root
cd "C:\Users\johns\Music\ISP"

# Run system verification
npm run verify
```

**Expected Output:**
```
🔍 ISP Billing System - Complete Verification
===========================================

🔧 System Requirements
✅ Node.js: v22.10.0 (required: 16+)
✅ npm: 10.9.0
✅ PostgreSQL: Available

📁 Project Structure
✅ All required files present

📦 Dependencies
✅ Backend dependencies
✅ Frontend dependencies

⚙️ Environment Configuration
✅ All environment variables configured

🗄️ Database Connection
✅ Database connection: Connected successfully
✅ All 7 tables created
✅ Sample data loaded

🎉 Perfect! Your ISP billing system is fully configured and ready to go!
```

### Step 2: Start Development Servers
```powershell
# Start both backend (port 5000) and frontend (port 3000)
npm run dev
```

**Expected Output:**
```
> concurrently "npm run server:dev" "npm run client:dev"

[0] > nodemon server.js
[1] > react-scripts start

[0] 🗄️ Connected to PostgreSQL database
[0] 🚀 Server running on port 5000
[0] 🔄 Billing jobs scheduled
[1] webpack compiled successfully
[1] 
[1] Local:            http://localhost:3000
[1] On Your Network:  http://192.168.1.x:3000
```

### Step 3: Verify Servers Are Running
```powershell
# Open new terminal and test endpoints
# Test backend health
curl http://localhost:5000/api/health

# Should return: {"status":"OK","timestamp":"2024-xx-xx","database":"connected"}
```

**Manual Verification:**
- Backend: http://localhost:5000/api/health
- Frontend: http://localhost:3000

---

## 🧪 **Phase 3: Complete Testing Scenarios**

### Scenario 1: Admin Login & Dashboard

**Step 1: Access Admin Panel**
```
1. Open browser: http://localhost:3000
2. Click "Login"
3. Use admin credentials:
   - Email: admin@jamiiconnect.co.ke
   - Password: admin123
4. Click "Sign In"
```

**Expected Result:**
- ✅ Successful login
- ✅ Redirect to admin dashboard
- ✅ See customer statistics, revenue overview
- ✅ Navigation menu with admin options

### Scenario 2: Customer Registration & Plan Subscription

**Step 1: Register New Customer**
```
1. Logout from admin (top-right menu)
2. Click "Register" 
3. Fill customer details:
   - Email: testcustomer@gmail.com
   - Password: test123
   - First Name: Test
   - Last Name: Customer
   - Phone: +254712345678
   - ID Number: 12345678
   - Address: Nairobi, Kenya
4. Click "Register"
```

**Step 2: Browse & Subscribe to Plan**
```
1. Login with new customer credentials
2. Go to "Plans" page
3. Select "Family Plan" (KES 4,000/month)
4. Click "Subscribe"
5. Confirm subscription details
```

### Scenario 3: M-Pesa Payment Testing

**Step 1: Initiate Payment**
```
1. As customer, go to "Billing" page
2. Find pending invoice
3. Click "Pay with M-Pesa"
4. Enter phone number: 254708374149 (sandbox number)
5. Click "Pay Now"
```

**Step 2: Complete Payment (Sandbox)**
```
1. You'll receive STK push on sandbox
2. Enter PIN: 1234
3. Payment should process automatically
4. Check payment status in billing page
```

**Alternative: Simulate Payment via API**
```powershell
# Test payment endpoint directly
curl -X POST http://localhost:5000/api/payments/initiate ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_JWT_TOKEN" ^
  -d "{\"amount\":4000,\"phone\":\"254708374149\",\"subscriptionId\":1}"
```

### Scenario 4: Usage Data Simulation

**Step 1: Add Usage Data (Admin)**
```
1. Login as admin
2. Go to "Customers" page
3. Select a customer
4. Add usage entry:
   - Date: Today
   - Data Used: 15.5 GB
   - Session Duration: 480 minutes
5. Save usage data
```

**Step 2: View Usage (Customer)**
```
1. Login as customer
2. Go to "Usage" page
3. Verify usage data appears
4. Check usage charts and statistics
```

### Scenario 5: Invoice Generation & Management

**Step 1: Generate Invoice (Admin)**
```
1. Admin dashboard → "Billing" section
2. Click "Generate Invoices"
3. Select billing period
4. Generate for specific customers or all
5. Review generated invoices
```

**Step 2: Customer Invoice View**
```
1. Customer login → "Billing" page
2. View invoice details
3. Check payment status
4. Download invoice PDF (if implemented)
```

---

## 🐛 **Phase 4: Debugging & Monitoring**

### Real-time Log Monitoring

**Backend Logs:**
```powershell
# View backend logs in real-time
cd backend
npm run dev

# Look for:
# ✅ Database connections
# ✅ API requests/responses  
# ✅ Authentication attempts
# ❌ Error messages
```

**Frontend Logs:**
```
# Browser Developer Tools (F12)
# Console tab shows:
# ✅ API calls and responses
# ✅ Authentication status
# ❌ JavaScript errors
```

### Database Monitoring

**Check Database Status:**
```powershell
# Connect to database
psql -U postgres -d isp_billing

# Check table contents
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM plans;
SELECT COUNT(*) FROM subscriptions;
SELECT COUNT(*) FROM payments;

# Check recent payments
SELECT * FROM payments ORDER BY created_at DESC LIMIT 5;

# Check customer subscriptions
SELECT u.email, p.name, s.status 
FROM users u 
JOIN subscriptions s ON u.id = s.user_id 
JOIN plans p ON s.plan_id = p.id;

# Exit
\q
```

### Common Issues & Solutions

**Issue 1: Database Connection Failed**
```powershell
# Check PostgreSQL service
Get-Service postgresql*

# Start if stopped
net start postgresql-x64-15

# Test connection
psql -U postgres -c "SELECT version();"
```

**Issue 2: Port Already in Use**
```powershell
# Check what's using port 5000
netstat -ano | findstr :5000

# Kill process if needed
taskkill /PID <process_id> /F

# Check port 3000
netstat -ano | findstr :3000
```

**Issue 3: M-Pesa Sandbox Issues**
```javascript
// Check M-Pesa configuration in backend logs
// Look for:
// ✅ "M-Pesa access token retrieved"
// ❌ "M-Pesa authentication failed"

// Test M-Pesa endpoint manually:
curl -X POST http://localhost:5000/api/payments/test-mpesa
```

**Issue 4: Frontend Not Loading**
```powershell
# Clear React cache
cd frontend
rm -rf node_modules package-lock.json
npm install
npm start
```

---

## 🔄 **Phase 5: Database Management**

### Backup Database
```powershell
# Create backup
pg_dump -U postgres isp_billing > backup_$(Get-Date -Format "yyyyMMdd_HHmm").sql

# Or with specific file name
pg_dump -U postgres isp_billing > isp_billing_backup.sql
```

### Restore Database
```powershell
# Drop and recreate database
psql -U postgres -c "DROP DATABASE IF EXISTS isp_billing;"
psql -U postgres -c "CREATE DATABASE isp_billing;"

# Restore from backup
psql -U postgres isp_billing < isp_billing_backup.sql
```

### Reset Database (Fresh Start)
```powershell
cd backend

# Reset all tables and data
npm run reset-db

# Or manually:
npm run migrate
npm run seed
```

### Export Sample Data
```sql
-- Connect to database
psql -U postgres isp_billing

-- Export users
\COPY users TO 'users_export.csv' CSV HEADER;

-- Export plans  
\COPY plans TO 'plans_export.csv' CSV HEADER;

-- Export payments
\COPY payments TO 'payments_export.csv' CSV HEADER;
```

---

## 📊 **Phase 6: Performance Testing**

### Load Testing (Optional)
```powershell
# Install artillery for load testing
npm install -g artillery

# Create simple load test
echo "@type: http
target: http://localhost:5000
phases:
  - duration: 60
    arrivalRate: 10
scenarios:
  - name: Health Check
    requests:
      - get:
          url: /api/health" > load-test.yml

# Run load test
artillery run load-test.yml
```

### Database Performance
```sql
-- Monitor slow queries
SELECT query, mean_time, calls 
FROM pg_stat_statements 
WHERE mean_time > 100 
ORDER BY mean_time DESC 
LIMIT 10;

-- Check database size
SELECT pg_size_pretty(pg_database_size('isp_billing'));

-- Monitor connections
SELECT count(*) as connections, state 
FROM pg_stat_activity 
WHERE datname = 'isp_billing' 
GROUP BY state;
```

---

## ✅ **Testing Checklist**

### Core Functionality
- [ ] Admin login successful
- [ ] Customer registration works
- [ ] Plan subscription process
- [ ] M-Pesa payment simulation
- [ ] Usage data recording
- [ ] Invoice generation
- [ ] Payment status updates
- [ ] Email notifications (if configured)

### API Endpoints
- [ ] GET /api/health - Server health
- [ ] POST /api/auth/login - Authentication
- [ ] GET /api/plans - List plans
- [ ] POST /api/subscriptions - Create subscription
- [ ] POST /api/payments/initiate - Payment processing
- [ ] GET /api/billing/invoices - Invoice listing

### Database Integrity
- [ ] All tables created correctly
- [ ] Foreign key relationships working
- [ ] Sample data loaded properly
- [ ] Indexes created for performance

### Frontend-Backend Communication
- [ ] API calls successful (check Network tab)
- [ ] Authentication tokens working
- [ ] Error handling displays properly
- [ ] Loading states work correctly

---

## 🎉 **Success Criteria**

Your ISP billing system is working correctly when:

1. ✅ Both servers start without errors
2. ✅ Admin can login and manage customers
3. ✅ Customers can register and subscribe to plans
4. ✅ M-Pesa sandbox payments process successfully
5. ✅ Usage data is recorded and displayed
6. ✅ Invoices are generated and viewable
7. ✅ Database maintains data integrity
8. ✅ All API endpoints respond correctly

**🚀 Ready for Production when:**
- Replace sandbox M-Pesa credentials with production
- Configure production database
- Set up SSL certificates
- Configure email notifications
- Deploy to cloud hosting

---

This testing guide provides comprehensive coverage of your ISP billing system. Follow each phase systematically to ensure everything works correctly before going live!
