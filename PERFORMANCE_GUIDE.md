# 🚀 Database Performance & Scaling Guide

## 📊 Performance Optimization Strategies

### 1. Advanced Indexing Strategies

#### Composite Indexes for Common Queries
```sql
-- Query: Find active subscriptions for billing
CREATE INDEX idx_subscriptions_billing ON subscriptions(status, end_date) 
WHERE status = 'active';

-- Query: User payment history with dates
CREATE INDEX idx_payments_user_date ON payments(user_id, transaction_date DESC);

-- Query: Usage logs for monthly reports
CREATE INDEX idx_usage_monthly ON usage_logs(user_id, date) 
WHERE date >= date_trunc('month', CURRENT_DATE);

-- Query: Overdue invoices
CREATE INDEX idx_invoices_overdue ON invoices(status, due_date) 
WHERE status IN ('pending', 'overdue');
```

#### Partial Indexes for Better Performance
```sql
-- Index only active users
CREATE INDEX idx_users_active ON users(email) WHERE is_active = true;

-- Index only completed payments
CREATE INDEX idx_payments_completed ON payments(mpesa_receipt_number) 
WHERE status = 'completed';

-- Index current subscriptions
CREATE INDEX idx_subscriptions_current ON subscriptions(user_id, plan_id) 
WHERE status = 'active' AND end_date > CURRENT_DATE;
```

### 2. Query Optimization Techniques

#### Optimized Customer Dashboard Query
```sql
-- Efficient query for customer dashboard
WITH customer_stats AS (
  SELECT 
    u.id,
    u.first_name,
    u.last_name,
    s.plan_id,
    p.name as plan_name,
    s.end_date,
    s.status
  FROM users u
  LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
  LEFT JOIN plans p ON s.plan_id = p.id
  WHERE u.id = $1
),
usage_summary AS (
  SELECT 
    user_id,
    SUM(data_used) as total_usage,
    COUNT(*) as session_count
  FROM usage_logs 
  WHERE user_id = $1 
    AND date >= date_trunc('month', CURRENT_DATE)
  GROUP BY user_id
)
SELECT cs.*, us.total_usage, us.session_count
FROM customer_stats cs
LEFT JOIN usage_summary us ON cs.id = us.user_id;
```

#### Efficient Billing Report Query
```sql
-- Monthly revenue report with optimized joins
SELECT 
  date_trunc('month', p.transaction_date) as month,
  COUNT(*) as payment_count,
  SUM(p.amount) as total_revenue,
  COUNT(DISTINCT p.user_id) as unique_customers
FROM payments p
WHERE p.status = 'completed'
  AND p.transaction_date >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY date_trunc('month', p.transaction_date)
ORDER BY month DESC;
```

### 3. Database Partitioning for Scale

#### Table Partitioning by Date
```sql
-- Partition usage_logs by month for better performance
CREATE TABLE usage_logs_partitioned (
  LIKE usage_logs INCLUDING ALL
) PARTITION BY RANGE (date);

-- Create monthly partitions
CREATE TABLE usage_logs_2024_01 PARTITION OF usage_logs_partitioned
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

CREATE TABLE usage_logs_2024_02 PARTITION OF usage_logs_partitioned
FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');

-- Auto-create future partitions
CREATE OR REPLACE FUNCTION create_monthly_partition(table_name text, start_date date)
RETURNS void AS $$
DECLARE
  partition_name text;
  end_date date;
BEGIN
  partition_name := table_name || '_' || to_char(start_date, 'YYYY_MM');
  end_date := start_date + INTERVAL '1 month';
  
  EXECUTE format('CREATE TABLE IF NOT EXISTS %I PARTITION OF %I 
                  FOR VALUES FROM (%L) TO (%L)',
                 partition_name, table_name, start_date, end_date);
END;
$$ LANGUAGE plpgsql;
```

#### Automated Partition Management
```sql
-- Function to automatically create partitions
CREATE OR REPLACE FUNCTION maintain_partitions()
RETURNS void AS $$
DECLARE
  start_date date;
BEGIN
  -- Create partitions for next 3 months
  FOR i IN 0..2 LOOP
    start_date := date_trunc('month', CURRENT_DATE) + (i || ' month')::interval;
    PERFORM create_monthly_partition('usage_logs_partitioned', start_date);
    PERFORM create_monthly_partition('payments_partitioned', start_date);
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Schedule partition maintenance
SELECT cron.schedule('partition-maintenance', '0 0 1 * *', 'SELECT maintain_partitions();');
```

## 📈 Monitoring & Performance Tuning

### 1. Query Performance Monitoring
```sql
-- Enable query logging in postgresql.conf
log_statement = 'all'
log_min_duration_statement = 1000  -- Log slow queries
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '

-- View slow queries
SELECT 
  query,
  calls,
  total_time,
  mean_time,
  rows
FROM pg_stat_statements
WHERE mean_time > 100  -- Queries taking > 100ms on average
ORDER BY mean_time DESC
LIMIT 10;
```

### 2. Connection Pool Optimization
```javascript
// Optimized connection pool configuration
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  
  // Connection pool settings
  max: 20,                           // Maximum connections
  min: 5,                            // Minimum connections
  idleTimeoutMillis: 30000,          // Close idle connections after 30s
  connectionTimeoutMillis: 5000,     // Timeout for acquiring connection
  
  // Performance settings
  statement_timeout: 30000,          // Query timeout
  query_timeout: 30000,              // Same as above
  application_name: 'isp_billing',   // For monitoring
  
  // SSL in production
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false
  } : false
});

// Monitor connection pool
pool.on('connect', (client) => {
  console.log('New client connected:', client.processID);
});

pool.on('acquire', (client) => {
  console.log('Client acquired from pool');
});

pool.on('error', (err, client) => {
  console.error('Unexpected error on idle client', err);
});
```

### 3. Cache Strategies

#### Redis Caching for Frequently Accessed Data
```javascript
const redis = require('redis');
const client = redis.createClient();

// Cache user plans
async function getUserPlans(userId) {
  const cacheKey = `user:${userId}:plans`;
  
  // Try cache first
  const cached = await client.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }
  
  // Query database
  const result = await query(
    'SELECT * FROM plans WHERE is_active = true ORDER BY price'
  );
  
  // Cache for 1 hour
  await client.setex(cacheKey, 3600, JSON.stringify(result.rows));
  return result.rows;
}

// Cache invalidation
async function invalidateUserCache(userId) {
  const pattern = `user:${userId}:*`;
  const keys = await client.keys(pattern);
  if (keys.length > 0) {
    await client.del(keys);
  }
}
```

## 🔧 Database Maintenance

### 1. Automated Vacuum and Analyze
```sql
-- Configure auto-vacuum in postgresql.conf
autovacuum = on
autovacuum_max_workers = 3
autovacuum_naptime = 1min

-- Manual vacuum for critical tables
VACUUM ANALYZE users;
VACUUM ANALYZE payments;
VACUUM ANALYZE usage_logs;

-- Check table bloat
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(tablename::regclass)) as size,
  pg_size_pretty(pg_relation_size(tablename::regclass)) as table_size,
  pg_size_pretty(pg_total_relation_size(tablename::regclass) - pg_relation_size(tablename::regclass)) as index_size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(tablename::regclass) DESC;
```

### 2. Archive Old Data
```sql
-- Archive old usage logs (keep last 12 months)
CREATE TABLE usage_logs_archive AS 
SELECT * FROM usage_logs 
WHERE date < CURRENT_DATE - INTERVAL '12 months';

DELETE FROM usage_logs 
WHERE date < CURRENT_DATE - INTERVAL '12 months';

-- Archive old notifications (keep last 6 months)
DELETE FROM notifications 
WHERE created_at < CURRENT_DATE - INTERVAL '6 months';
```

### 3. Backup Strategy
```bash
#!/bin/bash
# Daily backup script

BACKUP_DIR="/var/backups/postgresql"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="isp_billing"

# Create full backup
pg_dump -h localhost -U postgres -d $DB_NAME | gzip > $BACKUP_DIR/isp_billing_$DATE.sql.gz

# Keep only last 30 days of backups
find $BACKUP_DIR -name "isp_billing_*.sql.gz" -mtime +30 -delete

# Backup specific tables for faster restoration
pg_dump -h localhost -U postgres -d $DB_NAME -t users -t plans > $BACKUP_DIR/critical_tables_$DATE.sql
```

## 📊 Scaling Strategies

### 1. Read Replicas
```javascript
// Database configuration with read replicas
const masterPool = new Pool({
  host: process.env.DB_MASTER_HOST,
  // ... other master config
});

const replicaPool = new Pool({
  host: process.env.DB_REPLICA_HOST,
  // ... other replica config
});

// Route reads to replica, writes to master
async function smartQuery(text, params, options = {}) {
  const isWrite = /^(INSERT|UPDATE|DELETE|CREATE|ALTER|DROP)/i.test(text.trim());
  const pool = isWrite ? masterPool : replicaPool;
  
  return pool.query(text, params);
}
```

### 2. Database Sharding for Large Scale
```sql
-- Shard users by region/location
CREATE TABLE users_nairobi (
  CHECK (address LIKE '%Nairobi%')
) INHERITS (users);

CREATE TABLE users_mombasa (
  CHECK (address LIKE '%Mombasa%')
) INHERITS (users);

-- Shard usage_logs by user_id hash
CREATE TABLE usage_logs_shard_0 (
  CHECK (user_id % 4 = 0)
) INHERITS (usage_logs);

CREATE TABLE usage_logs_shard_1 (
  CHECK (user_id % 4 = 1)
) INHERITS (usage_logs);
```

### 3. Application-Level Optimizations
```javascript
// Batch insert for usage logs
async function batchInsertUsageLogs(usageLogs) {
  const values = usageLogs.map(log => 
    `(${log.user_id}, ${log.subscription_id}, '${log.date}', ${log.data_used})`
  ).join(',');
  
  const query = `
    INSERT INTO usage_logs (user_id, subscription_id, date, data_used) 
    VALUES ${values}
  `;
  
  return pool.query(query);
}

// Optimized pagination
async function getPaginatedInvoices(userId, page = 1, limit = 20) {
  const offset = (page - 1) * limit;
  
  const result = await query(`
    SELECT *, COUNT(*) OVER() as total_count
    FROM invoices 
    WHERE user_id = $1 
    ORDER BY created_at DESC 
    LIMIT $2 OFFSET $3
  `, [userId, limit, offset]);
  
  return {
    data: result.rows,
    totalCount: result.rows[0]?.total_count || 0,
    currentPage: page,
    totalPages: Math.ceil((result.rows[0]?.total_count || 0) / limit)
  };
}
```

## 🚨 Monitoring & Alerts

### 1. Database Health Monitoring
```sql
-- Monitor database size
SELECT 
  pg_database.datname,
  pg_size_pretty(pg_database_size(pg_database.datname)) AS size
FROM pg_database;

-- Monitor connection count
SELECT 
  count(*) as connection_count,
  state,
  query
FROM pg_stat_activity 
WHERE datname = 'isp_billing'
GROUP BY state, query;

-- Monitor slow queries
CREATE VIEW slow_queries AS
SELECT 
  query,
  calls,
  total_time/calls as avg_time,
  rows/calls as avg_rows
FROM pg_stat_statements
WHERE calls > 100 AND total_time/calls > 100
ORDER BY avg_time DESC;
```

### 2. Application Monitoring
```javascript
// Database performance middleware
const dbPerformanceMiddleware = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (duration > 1000) {
      console.warn(`Slow database operation: ${req.path} took ${duration}ms`);
    }
  });
  
  next();
};

// Connection pool monitoring
setInterval(() => {
  console.log('Pool stats:', {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount
  });
}, 60000); // Every minute
```

This performance guide provides comprehensive strategies for scaling your ISP billing system from startup to enterprise level, ensuring optimal performance as your customer base grows.
