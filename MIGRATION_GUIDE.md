# 🚀 Complete Database Migration & Setup Commands

## Prerequisites Check
Before running database setup, ensure:
- ✅ PostgreSQL is installed and running
- ✅ Database `isp_billing` is created
- ✅ User `isp_user` has proper permissions
- ✅ Environment variables are configured in `backend/.env`

## Step-by-Step Database Setup

### 1. Install All Dependencies
```bash
# From project root directory
cd "C:\Users\johns\Music\ISP"
npm run install:all
```

### 2. Test Database Connection
```bash
# Navigate to backend
cd backend

# Test environment configuration
node -e "require('dotenv').config(); console.log('DB Config:', {host: process.env.DB_HOST, user: process.env.DB_USER, database: process.env.DB_NAME})"
```

### 3. Run Database Migration (Create Tables)
```bash
cd backend
npm run migrate
```

**What this creates:**
- ✅ `users` table with authentication and profile data
- ✅ `plans` table with internet service packages
- ✅ `subscriptions` table with customer plan relationships
- ✅ `usage_logs` table with data usage tracking
- ✅ `payments` table with M-Pesa integration fields
- ✅ `invoices` table with billing management
- ✅ `notifications` table with system alerts
- ✅ Performance indexes for fast queries
- ✅ Triggers for automatic timestamp updates

### 4. Seed Sample Data
```bash
cd backend
npm run seed
```

**Sample data includes:**
- 👤 1 Admin user: `admin@jamiiconnect.co.ke` / `admin123`
- 👥 3 Customer users (password: `customer123`)
- 📦 5 Internet plans from basic to enterprise
- 💳 Active subscriptions with payment history
- 📊 Usage logs and billing records

### 5. Verify Database Setup
```bash
# Quick verification script
node -e "
const { query } = require('./config/database');
query('SELECT COUNT(*) FROM users').then(r => console.log('Users:', r.rows[0].count));
query('SELECT COUNT(*) FROM plans').then(r => console.log('Plans:', r.rows[0].count));
query('SELECT COUNT(*) FROM subscriptions').then(r => console.log('Subscriptions:', r.rows[0].count));
"
```

## Alternative: One-Command Setup
```bash
# Run everything at once (from backend directory)
cd backend
npm run setup-db
```

## Reset Database (If Needed)
```bash
# Reset all tables and data
cd backend
npm run reset-db
```

## Manual Database Commands (If Automated Setup Fails)

### Connect to Database
```bash
psql -U isp_user -d isp_billing -h localhost
```

### Check Tables
```sql
-- List all tables
\dt

-- Check table structure
\d users
\d plans
\d subscriptions

-- Verify data
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM plans;
SELECT * FROM plans;
```

### Manual Migration (If Script Fails)
```sql
-- Run the migration SQL manually
\i scripts/migrate.sql

-- Or copy-paste the SQL from migrate.js
```

## Troubleshooting Common Issues

### Issue 1: "Database does not exist"
```bash
# Create database manually
psql -U postgres -c "CREATE DATABASE isp_billing;"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE isp_billing TO isp_user;"
```

### Issue 2: "Permission denied"
```sql
-- Connect as postgres user and grant permissions
psql -U postgres -d isp_billing

GRANT ALL ON SCHEMA public TO isp_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO isp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO isp_user;
```

### Issue 3: "Connection refused"
```bash
# Check if PostgreSQL is running
# Windows:
Get-Service postgresql*

# Start PostgreSQL service
net start postgresql-x64-15
```

### Issue 4: "Module not found"
```bash
# Ensure dependencies are installed
cd backend
npm install
```

## Verify Complete Setup
```bash
# From backend directory
node -e "
console.log('🔍 Database Setup Verification');
console.log('==============================');

const { query } = require('./config/database');

async function verify() {
  try {
    const tables = ['users', 'plans', 'subscriptions', 'usage_logs', 'payments', 'invoices', 'notifications'];
    
    for (const table of tables) {
      const result = await query(`SELECT COUNT(*) FROM ${table}`);
      console.log(`✅ ${table}: ${result.rows[0].count} records`);
    }
    
    // Test admin user
    const admin = await query('SELECT email FROM users WHERE role = $1', ['admin']);
    console.log(`✅ Admin user: ${admin.rows[0]?.email || 'Not found'}`);
    
    // Test plans
    const planCount = await query('SELECT COUNT(*) FROM plans WHERE is_active = true');
    console.log(`✅ Active plans: ${planCount.rows[0].count}`);
    
    console.log('\n🎉 Database setup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database verification failed:', error.message);
    process.exit(1);
  }
}

verify();
"
```

## Next Steps After Database Setup
1. ✅ Database tables created
2. ✅ Sample data loaded
3. ➡️ **Start the application**: `npm run dev`
4. ➡️ **Test login**: Use demo accounts
5. ➡️ **Configure M-Pesa**: Add real API credentials
6. ➡️ **Deploy**: Follow deployment guide
