# 🗄️ PostgreSQL Installation & Database Setup

## Windows Installation

### Option 1: Using Official Installer (Recommended)
1. Download PostgreSQL from: https://www.postgresql.org/download/windows/
2. Run the installer and follow these settings:
   - Version: PostgreSQL 15 or later
   - Port: 5432 (default)
   - Password: Set a strong password for 'postgres' user
   - Locale: Default

### Option 2: Using Chocolatey
```powershell
# Install Chocolatey package manager first if not installed
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# Install PostgreSQL
choco install postgresql
```

### Option 3: Using Windows Subsystem for Linux (WSL)
```bash
# Update package list
sudo apt update

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL service
sudo service postgresql start
```

## Verify Installation
```powershell
# Check PostgreSQL version
psql --version

# Test connection (enter password when prompted)
psql -U postgres -h localhost
```

## Create Database
```sql
-- Connect to PostgreSQL as superuser
psql -U postgres

-- Create the ISP billing database
CREATE DATABASE isp_billing;

-- Create dedicated user for the application
CREATE USER isp_user WITH PASSWORD 'your_secure_password_here';

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE isp_billing TO isp_user;

-- Switch to the new database
\c isp_billing

-- Grant schema permissions
GRANT ALL ON SCHEMA public TO isp_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO isp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO isp_user;

-- Exit PostgreSQL
\q
```

## Test Database Connection
```powershell
# Test connection with new user
psql -U isp_user -d isp_billing -h localhost

# If successful, you should see:
# isp_billing=>
```
