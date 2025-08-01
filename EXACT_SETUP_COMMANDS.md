# 🚀 **EXACT SETUP & TESTING COMMANDS**

Follow these commands **exactly** in order. Copy and paste each command.

## **STEP 1: Prerequisites Check**

```powershell
# Check Node.js version (should be 16+)
node --version

# Check if PostgreSQL is installed
psql --version

# If PostgreSQL not found, download from:
# https://www.postgresql.org/download/windows/
# Install with password: postgres123
```

## **STEP 2: Database Setup**

```powershell
# Connect to PostgreSQL (enter password: postgres123)
psql -U postgres

# In PostgreSQL, run these commands:
CREATE DATABASE isp_billing;
\l
\q
```

## **STEP 3: Install Dependencies (One by One)**

```powershell
# Navigate to project root
cd "C:\Users\johns\Music\ISP"

# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install --no-optional

# Install frontend dependencies  
cd ../frontend
npm install --no-optional

# Go back to root
cd ..
```

## **STEP 4: Configure Environment**

```powershell
# Check if backend/.env exists and has correct password
Get-Content backend\.env | Select-String "DB_PASSWORD"

# If password is wrong, edit it:
notepad backend\.env
# Change DB_PASSWORD=postgres123 (or your PostgreSQL password)
```

## **STEP 5: Setup Database**

```powershell
# From project root
cd backend

# Test configuration first
node test-config.js

# If test passes, create tables
npm run migrate

# Add sample data
npm run seed

# Go back to root
cd ..
```

## **STEP 6: Start Servers**

```powershell
# Start both servers (from project root)
npm run dev

# You should see:
# [0] 🗄️ Connected to PostgreSQL database
# [0] 🚀 Server running on port 5000
# [1] Local: http://localhost:3000
```

## **STEP 7: Test the System**

### Open Browser Tests:

**Frontend:** http://localhost:3000
- ✅ Should load React app
- ✅ Login page should be visible

**Backend API:** http://localhost:5000/api/health
- ✅ Should return: `{"status":"OK","timestamp":"...","database":"connected"}`

### Login Tests:

**Admin Login:**
- URL: http://localhost:3000
- Email: `admin@jamiiconnect.co.ke`
- Password: `admin123`
- ✅ Should redirect to admin dashboard

**Customer Login:**
- Email: `john.doe@gmail.com`  
- Password: `customer123`
- ✅ Should redirect to customer dashboard

## **STEP 8: Full Feature Testing**

### Test Customer Registration:
```
1. Logout from current account
2. Click "Register"
3. Fill form with test data:
   - Email: newcustomer@test.com
   - Password: test123
   - First Name: Test
   - Last Name: User
   - Phone: +254712345678
   - ID: 87654321
   - Address: Nairobi, Kenya
4. Submit and login
```

### Test Plan Subscription:
```
1. As customer, go to "Plans"
2. Choose "Family Plan" (KES 4,000)
3. Click "Subscribe"
4. Confirm subscription
5. Check "My Subscription" page
```

### Test M-Pesa Payment (Sandbox):
```
1. Go to "Billing" page
2. Find pending invoice
3. Click "Pay with M-Pesa"
4. Phone: 254708374149
5. Complete STK push with PIN: 1234
6. Verify payment status updates
```

## **TROUBLESHOOTING COMMANDS**

### If Backend Won't Start:
```powershell
# Check if PostgreSQL is running
Get-Service postgresql*

# Start PostgreSQL if stopped
net start postgresql-x64-15

# Test database connection
psql -U postgres -d isp_billing -c "SELECT 1;"
```

### If Frontend Won't Start:
```powershell
cd frontend
rm node_modules -Recurse -Force
rm package-lock.json
npm install
npm start
```

### If Database Issues:
```powershell
cd backend

# Reset database completely
psql -U postgres -c "DROP DATABASE IF EXISTS isp_billing;"
psql -U postgres -c "CREATE DATABASE isp_billing;"

# Recreate tables and data
npm run migrate
npm run seed
```

### If Port Conflicts:
```powershell
# Find what's using port 5000
netstat -ano | findstr :5000

# Kill the process (replace XXXX with PID)
taskkill /PID XXXX /F

# Same for port 3000
netstat -ano | findstr :3000
taskkill /PID XXXX /F
```

## **VERIFICATION CHECKLIST**

After setup, verify these work:

**✅ Backend (http://localhost:5000)**
- [ ] GET /api/health returns OK
- [ ] POST /api/auth/login works with admin credentials
- [ ] GET /api/plans returns internet plans

**✅ Frontend (http://localhost:3000)**  
- [ ] Login page loads
- [ ] Admin login works
- [ ] Customer login works
- [ ] Navigation menu appears
- [ ] All pages load without errors

**✅ Database**
- [ ] 7 tables created (users, plans, subscriptions, etc.)
- [ ] Sample data loaded (5 plans, 4 users)
- [ ] Admin user exists
- [ ] Customer users exist

**✅ Integration**
- [ ] Frontend can call backend APIs
- [ ] Authentication tokens work
- [ ] CORS allows localhost:3000 → localhost:5000
- [ ] Payment flow initiates (even if sandbox)

## **SUCCESS INDICATORS**

Your system is working when:

1. **No Console Errors**: Check browser F12 → Console tab
2. **API Calls Succeed**: Check F12 → Network tab  
3. **Database Connected**: Backend logs show "Connected to PostgreSQL"
4. **Authentication Works**: Can login as admin and customer
5. **Pages Load**: All navigation links work
6. **Data Displays**: Plans, customers, billing info shows

## **READY FOR PRODUCTION**

When everything above works:

1. **Replace M-Pesa sandbox** with production credentials
2. **Set up production database** (cloud PostgreSQL)
3. **Configure domain name** and SSL
4. **Deploy to hosting** (Heroku, DigitalOcean, etc.)
5. **Set up monitoring** and backups

---

**🎉 Follow these steps exactly and your ISP billing system will be running perfectly!**
