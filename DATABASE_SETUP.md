# 📊 Complete Database Setup Guide - ISP Billing System

## 🗄️ Database Schema Overview

This PostgreSQL database is designed for a Kenyan ISP billing system with M-Pesa integration. The schema includes:

### Core Tables:
1. **users** - Customer and admin accounts
2. **plans** - Internet service packages
3. **subscriptions** - Customer plan subscriptions
4. **usage_logs** - Data usage tracking
5. **payments** - M-Pesa and other payment records
6. **invoices** - Billing and invoice management
7. **notifications** - System notifications

---

## 📋 Detailed Table Schemas

### 1. Users Table
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  id_number VARCHAR(10) UNIQUE,           -- Kenyan ID number
  address TEXT,
  role VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Features:**
- Unique email and phone validation
- Kenyan ID number support
- Role-based access (customer/admin)
- Account activation status

### 2. Plans Table
```sql
CREATE TABLE plans (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  type VARCHAR(20) NOT NULL CHECK (type IN ('prepaid', 'postpaid')),
  speed INTEGER NOT NULL,                  -- Speed in Mbps
  data_limit INTEGER,                      -- Data limit in GB, NULL = unlimited
  price DECIMAL(10,2) NOT NULL,           -- Monthly price in KES
  setup_fee DECIMAL(10,2) DEFAULT 0,      -- One-time setup fee
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Features:**
- Prepaid/postpaid plan types
- Flexible data limits (unlimited support)
- Kenyan Shilling (KES) pricing
- Setup fee management

### 3. Subscriptions Table
```sql
CREATE TABLE subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  plan_id INTEGER REFERENCES plans(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'cancelled', 'expired')),
  auto_renew BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Features:**
- Customer-plan relationships
- Subscription lifecycle management
- Auto-renewal capabilities
- Status tracking

### 4. Usage Logs Table
```sql
CREATE TABLE usage_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  data_used DECIMAL(10,3) NOT NULL DEFAULT 0,    -- Data used in GB
  session_duration INTEGER DEFAULT 0,            -- Session duration in minutes
  peak_speed DECIMAL(10,2),                     -- Peak speed achieved in Mbps
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Key Features:**
- Daily usage tracking
- Session duration monitoring
- Peak speed recording
- Granular usage analytics

### 5. Payments Table (M-Pesa Optimized)
```sql
CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE SET NULL,
  amount DECIMAL(10,2) NOT NULL,
  method VARCHAR(50) NOT NULL DEFAULT 'mpesa',
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  
  -- M-Pesa specific fields
  transaction_ref VARCHAR(100) UNIQUE,           -- Internal transaction reference
  checkout_request_id VARCHAR(100),              -- M-Pesa STK Push ID
  mpesa_receipt_number VARCHAR(50),              -- M-Pesa confirmation receipt
  merchant_request_id VARCHAR(100),              -- M-Pesa merchant request ID
  
  transaction_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**M-Pesa Integration Fields:**
- `checkout_request_id` - STK Push transaction ID
- `mpesa_receipt_number` - Official M-Pesa receipt
- `merchant_request_id` - Merchant transaction tracking
- `transaction_ref` - Internal payment reference

### 6. Invoices Table
```sql
CREATE TABLE invoices (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE CASCADE,
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  due_date DATE NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled')),
  
  -- Billing period
  billing_period_start DATE NOT NULL,
  billing_period_end DATE NOT NULL,
  
  -- Cost breakdown
  usage_charges DECIMAL(10,2) DEFAULT 0,        -- Overage charges
  plan_charges DECIMAL(10,2) NOT NULL,          -- Base plan cost
  taxes DECIMAL(10,2) DEFAULT 0,                -- VAT/taxes
  total_amount DECIMAL(10,2) NOT NULL,
  
  paid_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Key Features:**
- Detailed billing breakdown
- Tax calculation support
- Billing period tracking
- Overdue management

### 7. Notifications Table
```sql
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,                     -- 'payment', 'usage', 'billing', etc.
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🔗 Foreign Key Relationships

```sql
-- User to Subscriptions (One-to-Many)
subscriptions.user_id → users.id

-- Plan to Subscriptions (One-to-Many)
subscriptions.plan_id → plans.id

-- User to Usage Logs (One-to-Many)
usage_logs.user_id → users.id

-- Subscription to Usage Logs (One-to-Many)
usage_logs.subscription_id → subscriptions.id

-- User to Payments (One-to-Many)
payments.user_id → users.id

-- Subscription to Payments (One-to-Many)
payments.subscription_id → subscriptions.id

-- User to Invoices (One-to-Many)
invoices.user_id → users.id

-- Subscription to Invoices (One-to-Many)
invoices.subscription_id → subscriptions.id

-- User to Notifications (One-to-Many)
notifications.user_id → users.id
```

---

## 📈 Performance Indexes

```sql
-- User lookup indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_role ON users(role);

-- Subscription indexes
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_dates ON subscriptions(start_date, end_date);

-- Payment indexes
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_method ON payments(method);
CREATE INDEX idx_payments_date ON payments(transaction_date);

-- Usage tracking indexes
CREATE INDEX idx_usage_logs_user_id ON usage_logs(user_id);
CREATE INDEX idx_usage_logs_date ON usage_logs(date);
CREATE INDEX idx_usage_logs_subscription ON usage_logs(subscription_id);

-- Billing indexes
CREATE INDEX idx_invoices_user_id ON invoices(user_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);

-- Notification indexes
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read);
```

---

## 🚀 Database Setup Instructions

### 1. Install PostgreSQL
```bash
# Windows (using chocolatey)
choco install postgresql

# Or download from: https://www.postgresql.org/download/windows/
```

### 2. Create Database
```sql
-- Connect to PostgreSQL as superuser
psql -U postgres

-- Create database
CREATE DATABASE isp_billing;

-- Create dedicated user (optional but recommended)
CREATE USER isp_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE isp_billing TO isp_user;
```

### 3. Environment Configuration
Create `backend/.env`:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=isp_billing
DB_USER=isp_user
DB_PASSWORD=secure_password

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRES_IN=7d

# M-Pesa Configuration (Sandbox)
MPESA_CONSUMER_KEY=your_consumer_key
MPESA_CONSUMER_SECRET=your_consumer_secret
MPESA_PASSKEY=your_passkey
MPESA_SHORTCODE=174379
MPESA_ENVIRONMENT=sandbox

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Server Configuration
PORT=5000
NODE_ENV=development
```

### 4. Run Migration and Seeding
```bash
# Install dependencies
cd backend && npm install

# Create tables
npm run migrate

# Add sample data
npm run seed
```

---

## 📊 Sample Data Summary

After seeding, you'll have:

### Users:
- **Admin**: admin@jamiiconnect.co.ke / admin123
- **Customer 1**: john.doe@gmail.com / customer123
- **Customer 2**: jane.smith@gmail.com / customer123
- **Customer 3**: peter.mwangi@gmail.com / customer123

### Plans:
1. **Basic Home** - 5 Mbps, 50GB - KES 2,500/month
2. **Family Plan** - 10 Mbps, 100GB - KES 4,000/month
3. **Business Starter** - 20 Mbps, Unlimited - KES 8,000/month
4. **Enterprise** - 50 Mbps, Unlimited - KES 15,000/month
5. **Student Package** - 3 Mbps, 25GB - KES 1,500/month

### Active Subscriptions:
- John Doe → Family Plan
- Jane Smith → Business Starter
- Peter Mwangi → Basic Home

---

## ⚡ Performance Optimization Tips

### 1. Connection Pooling
```javascript
const pool = new Pool({
  max: 20,                    // Maximum connections
  idleTimeoutMillis: 30000,  // Idle timeout
  connectionTimeoutMillis: 2000, // Connection timeout
});
```

### 2. Query Optimization
```sql
-- Use EXPLAIN ANALYZE for slow queries
EXPLAIN ANALYZE SELECT * FROM users WHERE email = 'user@example.com';

-- Add compound indexes for complex queries
CREATE INDEX idx_usage_user_date ON usage_logs(user_id, date DESC);
```

### 3. Partitioning (For Large Scale)
```sql
-- Partition usage_logs by month for better performance
CREATE TABLE usage_logs_2024_01 PARTITION OF usage_logs
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### 4. Monitoring Queries
```sql
-- Enable query logging in postgresql.conf
log_statement = 'all'
log_min_duration_statement = 1000  -- Log queries taking >1 second
```

---

## 🛡️ Security Best Practices

### 1. Database Security
```sql
-- Create read-only user for reporting
CREATE USER readonly_user WITH PASSWORD 'readonly_pass';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO readonly_user;

-- Revoke unnecessary permissions
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
```

### 2. Connection Security
```javascript
// Use SSL in production
const pool = new Pool({
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false
  } : false
});
```

### 3. Data Encryption
```sql
-- Encrypt sensitive data
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Example: Encrypt ID numbers
UPDATE users SET id_number = crypt(id_number, gen_salt('bf'));
```

---

## 📱 M-Pesa Integration Schema

### Payment Flow Tables:
```sql
-- M-Pesa specific fields in payments table
checkout_request_id     -- STK Push identifier
merchant_request_id     -- Merchant transaction ID
mpesa_receipt_number   -- Official M-Pesa receipt
transaction_ref        -- Internal reference
```

### Callback Processing:
```javascript
// Handle M-Pesa callback
const processCallback = async (callbackData) => {
  const { CheckoutRequestID, MpesaReceiptNumber, TransactionDate } = callbackData;
  
  await query(
    `UPDATE payments 
     SET status = 'completed', 
         mpesa_receipt_number = $1, 
         transaction_date = $2 
     WHERE checkout_request_id = $3`,
    [MpesaReceiptNumber, TransactionDate, CheckoutRequestID]
  );
};
```

---

## 🔄 Automated Jobs Schema

### Billing Automation:
- **Monthly Invoicing**: Generate invoices on subscription renewal
- **Overdue Management**: Mark invoices overdue and suspend services
- **Usage Tracking**: Daily data usage aggregation
- **Notifications**: Payment reminders and service alerts

---

This comprehensive database setup provides a robust foundation for your Kenyan ISP billing system with full M-Pesa integration and scalability considerations.
