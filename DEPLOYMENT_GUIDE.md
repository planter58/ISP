# 🚀 Complete Deployment Guide - ISP Billing System

## 🏠 Local Development Setup

### Quick Start (5 Minutes)
```bash
# 1. Clone/navigate to project
cd "C:\Users\johns\Music\ISP"

# 2. Install all dependencies
npm run install:all

# 3. Configure environment
# Edit backend/.env with your database credentials

# 4. Setup database
cd backend
npm run setup-db

# 5. Start development server
cd ..
npm run dev
```

**Access URLs:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Health Check: http://localhost:5000/api/health

**Demo Accounts:**
- Admin: `admin@jamiiconnect.co.ke` / `admin123`
- Customer: `john.doe@gmail.com` / `customer123`

---

## ☁️ Cloud Deployment Options

## Option 1: Heroku Deployment (Recommended for Beginners)

### Prerequisites
```bash
# Install Heroku CLI
# Download from: https://cli.heroku.com/
heroku --version
```

### Step 1: Prepare for Heroku
```bash
# Login to Heroku
heroku login

# Create new Heroku app
heroku create your-isp-billing-app

# Add PostgreSQL addon
heroku addons:create heroku-postgresql:mini
```

### Step 2: Configure Environment Variables
```bash
# Set production environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET="your-super-secure-jwt-secret-64-characters-long"

# M-Pesa Configuration
heroku config:set MPESA_CONSUMER_KEY="your_consumer_key"
heroku config:set MPESA_CONSUMER_SECRET="your_consumer_secret"
heroku config:set MPESA_PASSKEY="your_passkey"
heroku config:set MPESA_SHORTCODE="174379"
heroku config:set MPESA_ENVIRONMENT="sandbox"

# Email Configuration
heroku config:set EMAIL_HOST="smtp.gmail.com"
heroku config:set EMAIL_PORT="587"
heroku config:set EMAIL_USER="your_email@gmail.com"
heroku config:set EMAIL_PASS="your_app_password"
```

### Step 3: Deploy
```bash
# Add Heroku remote
git init
git add .
git commit -m "Initial commit"
heroku git:remote -a your-isp-billing-app

# Deploy
git push heroku main

# Run database migration
heroku run npm run migrate

# Seed sample data
heroku run npm run seed
```

### Step 4: Configure Custom Domain (Optional)
```bash
# Add custom domain
heroku domains:add yourdomain.com

# Configure DNS
# Add CNAME record: www -> your-isp-billing-app.herokuapp.com
# Add ALIAS record: @ -> your-isp-billing-app.herokuapp.com
```

---

## Option 2: DigitalOcean Droplet Deployment

### Step 1: Create Droplet
1. Create DigitalOcean account
2. Create new Droplet:
   - **Image**: Ubuntu 22.04 LTS
   - **Size**: Basic $12/month (2GB RAM, 1 vCPU)
   - **Region**: Choose closest to Kenya (Amsterdam/London)
   - **Authentication**: SSH Key (recommended)

### Step 2: Server Setup
```bash
# Connect to server
ssh root@your_server_ip

# Update system
apt update && apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
apt-get install -y nodejs

# Install PostgreSQL
apt install postgresql postgresql-contrib -y

# Install PM2 (Process Manager)
npm install -g pm2

# Install Nginx (Reverse Proxy)
apt install nginx -y

# Install Git
apt install git -y
```

### Step 3: Database Setup
```bash
# Configure PostgreSQL
sudo -u postgres psql

-- Create database and user
CREATE DATABASE isp_billing;
CREATE USER isp_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE isp_billing TO isp_user;
\q

# Configure PostgreSQL for remote connections
nano /etc/postgresql/14/main/postgresql.conf
# Change: listen_addresses = '*'

nano /etc/postgresql/14/main/pg_hba.conf
# Add: host all all 0.0.0.0/0 md5

systemctl restart postgresql
```

### Step 4: Deploy Application
```bash
# Clone repository
cd /var/www
git clone https://github.com/yourusername/isp-billing-system.git
cd isp-billing-system

# Install dependencies
npm run install:all

# Create production environment file
nano backend/.env
```

**Production .env:**
```env
NODE_ENV=production
PORT=5000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=isp_billing
DB_USER=isp_user
DB_PASSWORD=your_secure_password

# JWT
JWT_SECRET=your-production-jwt-secret-64-characters

# M-Pesa Production
MPESA_CONSUMER_KEY=prod_consumer_key
MPESA_CONSUMER_SECRET=prod_consumer_secret
MPESA_PASSKEY=prod_passkey
MPESA_SHORTCODE=your_shortcode
MPESA_ENVIRONMENT=production

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_business_email@gmail.com
EMAIL_PASS=your_app_password
```

### Step 5: Build and Start Application
```bash
# Build frontend
cd frontend
npm run build

# Setup database
cd ../backend
npm run migrate
npm run seed

# Start with PM2
pm2 start server.js --name "isp-billing"
pm2 startup
pm2 save
```

### Step 6: Configure Nginx
```bash
# Create Nginx configuration
nano /etc/nginx/sites-available/isp-billing
```

**Nginx Configuration:**
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Frontend
    location / {
        root /var/www/isp-billing-system/frontend/build;
        try_files $uri $uri/ /index.html;
    }
    
    # Backend API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable site
ln -s /etc/nginx/sites-available/isp-billing /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

### Step 7: SSL Certificate (Let's Encrypt)
```bash
# Install Certbot
apt install certbot python3-certbot-nginx -y

# Get SSL certificate
certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

---

## Option 3: AWS Deployment

### Step 1: Setup AWS Resources
```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Configure AWS
aws configure
```

### Step 2: Create RDS Database
1. Go to AWS RDS Console
2. Create PostgreSQL database:
   - **Engine**: PostgreSQL 14
   - **Template**: Free Tier (or Production for live)
   - **DB instance**: db.t3.micro
   - **Storage**: 20GB
   - **Username**: isp_user
   - **Password**: Generate secure password

### Step 3: Deploy with Elastic Beanstalk
```bash
# Install EB CLI
pip install awsebcli

# Initialize application
eb init

# Create environment
eb create production

# Deploy
eb deploy
```

---

## 🔒 Production Security Checklist

### Environment Security
```bash
# Set secure file permissions
chmod 600 backend/.env

# Use environment variables, never hardcode secrets
# Regular security updates
apt update && apt upgrade -y
```

### Database Security
```sql
-- Create read-only user for monitoring
CREATE USER monitoring WITH PASSWORD 'monitor_password';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO monitoring;

-- Backup strategy
pg_dump isp_billing > backup_$(date +%Y%m%d).sql
```

### Application Security
- ✅ HTTPS only (SSL certificate)
- ✅ Rate limiting enabled
- ✅ CORS properly configured
- ✅ JWT tokens with expiration
- ✅ Password hashing with bcrypt
- ✅ Input validation
- ✅ SQL injection protection

---

## 📊 Monitoring & Maintenance

### Application Monitoring
```bash
# PM2 monitoring
pm2 monit

# Check logs
pm2 logs isp-billing

# Server resources
htop
df -h
```

### Database Monitoring
```sql
-- Monitor connections
SELECT count(*) FROM pg_stat_activity;

-- Monitor database size
SELECT pg_size_pretty(pg_database_size('isp_billing'));

-- Monitor slow queries
SELECT query, mean_time FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;
```

### Backup Strategy
```bash
# Daily database backup
0 2 * * * pg_dump isp_billing > /backups/db_$(date +\%Y\%m\%d).sql

# Weekly application backup
0 3 * * 0 tar -czf /backups/app_$(date +\%Y\%m\%d).tar.gz /var/www/isp-billing-system
```

---

## 🚀 Go Live Checklist

### Pre-Launch
- [ ] Database setup completed
- [ ] All environment variables configured
- [ ] M-Pesa production credentials added
- [ ] SSL certificate installed
- [ ] Domain name configured
- [ ] Email notifications working
- [ ] Backup strategy implemented

### Post-Launch
- [ ] Monitor application performance
- [ ] Set up log aggregation
- [ ] Configure uptime monitoring
- [ ] Test payment flows
- [ ] Train staff on admin panel
- [ ] Document operational procedures

### M-Pesa Production Setup
1. Complete Safaricom Go-Live process
2. Update environment variables:
   ```env
   MPESA_ENVIRONMENT=production
   MPESA_CONSUMER_KEY=prod_key
   MPESA_CONSUMER_SECRET=prod_secret
   MPESA_SHORTCODE=your_shortcode
   ```
3. Test with small transactions first

---

**🎉 Your ISP billing system is now ready for production!**

Choose the deployment option that best fits your needs and budget. For startups, Heroku is the quickest to get started, while DigitalOcean offers more control and better pricing for growth.
