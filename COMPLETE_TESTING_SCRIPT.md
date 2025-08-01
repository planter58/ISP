# 🧪 Complete ISP Billing System Testing Script

## 🎯 **IMMEDIATE SETUP COMMANDS**

### **Option A: Automated Setup (Recommended)**
```cmd
cd "C:\Users\johns\Music\ISP"
setup-and-run.bat
```

### **Option B: Manual Step-by-Step**
```cmd
cd "C:\Users\johns\Music\ISP"

# Install dependencies
npm install
cd backend && npm install
cd ..\frontend && npm install

# Test configuration
cd ..\backend && node test-config.js

# Setup database
npm run migrate
npm run seed

# Start servers
cd .. && npm run dev
```

---

## ✅ **VERIFICATION TESTS**

### **1. Server Status Check**
```cmd
# Test backend health (should return JSON with status: "OK")
curl http://localhost:5000/api/health

# Or open in browser:
http://localhost:5000/api/health
```

**Expected Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-XX-XX...",
  "database": "connected",
  "version": "1.0.0"
}
```

### **2. Frontend Accessibility**
```
URL: http://localhost:3001
Expected: ISP Billing System login page loads
Check: No console errors in F12 Developer Tools
```

### **3. Database Connection Test**
```cmd
cd backend
node test-config.js
```

**Expected Output:**
```
🧪 ISP Billing System - Complete Configuration Test
=================================================

✅ Environment: DB_HOST: Set
✅ Environment: DB_USER: Set
✅ Environment: DB_PASSWORD: Set
✅ Database connection: Successfully connected
✅ Table: users
✅ Table: plans
✅ Sample users: 4 users
✅ Admin user exists: admin@jamiiconnect.co.ke
🎉 All tests passed!
```

---

## 🧪 **COMPREHENSIVE FEATURE TESTING**

### **Test 1: Admin Authentication**
```
URL: http://localhost:3001
Action: Click "Login"
Credentials:
  Email: admin@jamiiconnect.co.ke
  Password: admin123
Expected: Redirect to admin dashboard
Verify: Navigation shows "Dashboard", "Customers", "Plans", "Billing", "Reports"
```

### **Test 2: Customer Authentication**
```
Action: Logout from admin (top-right menu)
Credentials:
  Email: john.doe@gmail.com
  Password: customer123
Expected: Redirect to customer dashboard
Verify: Shows subscription status, usage data, billing history
```

### **Test 3: Customer Registration**
```
Action: Logout and click "Register"
Test Data:
  Email: testuser@example.com
  Password: test123
  First Name: Test
  Last Name: User
  Phone: +254712345678
  ID Number: 12345678
  Address: Nairobi, Kenya
Expected: Registration success, auto-login to customer dashboard
```

### **Test 4: Plan Management (Admin)**
```
Login: admin@jamiiconnect.co.ke / admin123
Navigate: Dashboard → Plans
Action: View existing plans
Expected: See 5 plans (Basic Home, Family Plan, Business Starter, Enterprise, Student Package)
Verify: Each plan shows speed, data limit, price in KES
```

### **Test 5: Plan Subscription (Customer)**
```
Login: john.doe@gmail.com / customer123
Navigate: Plans page
Action: Select "Family Plan" (KES 4,000/month)
Click: "Subscribe" button
Expected: Subscription confirmation modal
Complete: Subscription process
Verify: "My Subscription" page shows active Family Plan
```

### **Test 6: Usage Data Viewing**
```
Login: Customer account
Navigate: Usage page
Expected: See usage charts and statistics
Verify: Data shows current month usage, session times, speed tests
Check: Usage doesn't exceed plan limits
```

### **Test 7: Invoice Generation**
```
Login: admin@jamiiconnect.co.ke / admin123
Navigate: Billing → Invoices
Action: Click "Generate Invoice" for a customer
Expected: New invoice created with correct plan charges
Verify: Invoice shows billing period, amount, due date
```

### **Test 8: M-Pesa Payment Simulation (Sandbox)**
```
Login: john.doe@gmail.com / customer123
Navigate: Billing page
Action: Find pending invoice
Click: "Pay with M-Pesa"
Phone: 254708374149 (Safaricom sandbox number)
Expected: STK Push simulation initiated
PIN: 1234 (sandbox PIN)
Verify: Payment status updates to "Completed"
Check: Invoice marked as "Paid"
```

### **Test 9: Admin Customer Management**
```
Login: admin@jamiiconnect.co.ke / admin123
Navigate: Customers page
Expected: List of all registered customers
Actions to test:
  - View customer details
  - Edit customer information
  - View customer subscription history
  - Check customer payment status
  - Suspend/reactivate customer account
```

### **Test 10: Billing Reports**
```
Login: admin@jamiiconnect.co.ke / admin123
Navigate: Reports page
Expected: Business analytics and reports
Verify:
  - Total revenue statistics
  - Customer count by plan
  - Payment status overview
  - Monthly/yearly revenue charts
  - Outstanding invoices summary
```

---

## 🔧 **API ENDPOINT TESTING**

### **Authentication Endpoints**
```cmd
# Login test
curl -X POST http://localhost:5000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@jamiiconnect.co.ke\",\"password\":\"admin123\"}"

# Expected: JWT token in response
```

### **Plans Endpoint**
```cmd
# Get all plans (requires authentication)
curl -X GET http://localhost:5000/api/plans ^
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Expected: Array of 5 internet plans
```

### **Subscriptions Endpoint**
```cmd
# Create subscription
curl -X POST http://localhost:5000/api/subscriptions ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_JWT_TOKEN" ^
  -d "{\"planId\":2,\"userId\":2}"

# Expected: New subscription created
```

### **Payments Endpoint**
```cmd
# Initiate M-Pesa payment
curl -X POST http://localhost:5000/api/payments/initiate ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_JWT_TOKEN" ^
  -d "{\"amount\":4000,\"phone\":\"254708374149\",\"subscriptionId\":1}"

# Expected: STK Push initiated
```

---

## 🗄️ **DATABASE VERIFICATION**

### **Connect to Database**
```cmd
psql -U postgres -d isp_billing
```

### **Check Data Integrity**
```sql
-- Verify all tables exist
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';

-- Check sample data
SELECT COUNT(*) as user_count FROM users;
SELECT COUNT(*) as plan_count FROM plans;
SELECT COUNT(*) as subscription_count FROM subscriptions;

-- Verify admin user
SELECT email, role FROM users WHERE role = 'admin';

-- Check plan pricing
SELECT name, price, type FROM plans ORDER BY price;

-- View recent payments
SELECT u.email, p.amount, p.status, p.created_at 
FROM payments p 
JOIN users u ON p.user_id = u.id 
ORDER BY p.created_at DESC LIMIT 5;
```

### **Expected Results**
```
Tables: 7 (users, plans, subscriptions, usage_logs, payments, invoices, notifications)
Users: 4 total (1 admin, 3 customers)
Plans: 5 total (ranging from KES 1,500 to KES 15,000)
Admin: admin@jamiiconnect.co.ke
Sample data: Payment history, usage logs, invoices present
```

---

## 🚨 **COMMON ISSUES & SOLUTIONS**

### **Issue 1: Port 3001 Already in Use**
```cmd
# Find process using port 3001
netstat -ano | findstr :3001

# Kill the process (replace XXXX with PID)
taskkill /PID XXXX /F

# Or change port in frontend\.env
echo PORT=3002 >> frontend\.env
```

### **Issue 2: Database Connection Failed**
```cmd
# Check PostgreSQL service
Get-Service postgresql*

# Start PostgreSQL
net start postgresql-x64-15

# Create database manually
psql -U postgres -c "CREATE DATABASE isp_billing;"
```

### **Issue 3: M-Pesa Sandbox Not Working**
```
Check backend/.env:
- MPESA_ENVIRONMENT=sandbox
- MPESA_SHORTCODE=174379
- Valid MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET

Test with Safaricom sandbox phone: 254708374149
```

### **Issue 4: Frontend Not Loading**
```cmd
cd frontend
Remove-Item node_modules -Recurse -Force
Remove-Item package-lock.json -Force
npm install
npm start
```

### **Issue 5: API Calls Failing**
```
Check browser F12 → Network tab for:
- CORS errors (should be fixed with localhost:3001 config)
- 401 Unauthorized (re-login to get fresh JWT token)
- 500 Server errors (check backend console)
```

---

## ✅ **SUCCESS CRITERIA CHECKLIST**

**✅ System Startup**
- [ ] Backend starts on port 5000 without errors
- [ ] Frontend starts on port 3001 without errors
- [ ] Database connection established
- [ ] All 7 tables created with sample data

**✅ Authentication**
- [ ] Admin login works (admin@jamiiconnect.co.ke / admin123)
- [ ] Customer login works (john.doe@gmail.com / customer123)
- [ ] New customer registration works
- [ ] JWT tokens generated and validated

**✅ Core Features**
- [ ] Internet plans display correctly (5 plans)
- [ ] Plan subscription process works
- [ ] Usage data displays in charts
- [ ] Invoice generation functions
- [ ] Billing history shows correctly

**✅ M-Pesa Integration**
- [ ] Payment initiation works (STK Push)
- [ ] Sandbox payment completes with PIN 1234
- [ ] Payment status updates correctly
- [ ] Invoice marked as paid after payment

**✅ Admin Features**
- [ ] Customer management interface works
- [ ] Plan management functions
- [ ] Billing reports display data
- [ ] System statistics accurate

**✅ Database**
- [ ] All foreign key relationships working
- [ ] Data integrity maintained
- [ ] Sample data realistic and complete
- [ ] Indexes improving query performance

---

## 🎉 **PRODUCTION READINESS**

When all tests pass, your system is ready for:

1. **M-Pesa Production Setup**
   - Replace sandbox credentials with production
   - Test with real phone numbers
   - Configure production shortcode

2. **Database Production**
   - Set up cloud PostgreSQL (AWS RDS, Google Cloud SQL)
   - Configure SSL connections
   - Set up automated backups

3. **Deployment**
   - Deploy to Heroku, DigitalOcean, or AWS
   - Configure environment variables
   - Set up domain name and SSL certificate

4. **Monitoring**
   - Set up error tracking (Sentry)
   - Configure uptime monitoring
   - Set up log aggregation

**🚀 Your ISP billing system is now fully functional and ready for Kenyan customers!**
