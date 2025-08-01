#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 ISP Billing System Setup Script');
console.log('===================================\n');

// Check if Node.js version is compatible
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

if (majorVersion < 16) {
  console.error('❌ Node.js version 16 or higher is required');
  console.error(`Current version: ${nodeVersion}`);
  process.exit(1);
}

console.log(`✅ Node.js version: ${nodeVersion}`);

// Check if PostgreSQL is available
try {
  execSync('psql --version', { stdio: 'pipe' });
  console.log('✅ PostgreSQL is available');
} catch (error) {
  console.warn('⚠️  PostgreSQL not found in PATH. Please ensure PostgreSQL is installed.');
}

// Install dependencies
console.log('\n📦 Installing dependencies...');
try {
  console.log('Installing root dependencies...');
  execSync('npm install', { stdio: 'inherit', cwd: process.cwd() });
  
  console.log('Installing backend dependencies...');
  execSync('npm install', { stdio: 'inherit', cwd: path.join(process.cwd(), 'backend') });
  
  console.log('Installing frontend dependencies...');
  execSync('npm install', { stdio: 'inherit', cwd: path.join(process.cwd(), 'frontend') });
  
  console.log('✅ Dependencies installed successfully');
} catch (error) {
  console.error('❌ Failed to install dependencies');
  console.error(error.message);
  process.exit(1);
}

// Create .env file if it doesn't exist
const envPath = path.join(process.cwd(), 'backend', '.env');
if (!fs.existsSync(envPath)) {
  console.log('\n📝 Creating environment configuration...');
  
  const envTemplate = `# Database Configuration
DB_USER=postgres
DB_HOST=localhost
DB_NAME=isp_billing
DB_PASSWORD=your_password
DB_PORT=5432

# JWT Configuration
JWT_SECRET=${generateRandomString(64)}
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
`;

  fs.writeFileSync(envPath, envTemplate);
  console.log('✅ Environment file created at backend/.env');
  console.log('⚠️  Please update the database and M-Pesa credentials in backend/.env');
} else {
  console.log('✅ Environment file already exists');
}

console.log('\n🎉 Setup completed successfully!');
console.log('\nNext steps:');
console.log('1. Update database credentials in backend/.env');
console.log('2. Create PostgreSQL database: CREATE DATABASE isp_billing;');
console.log('3. Run database migration: npm run migrate');
console.log('4. Seed sample data: npm run seed');
console.log('5. Start development server: npm run dev');
console.log('\nDemo accounts after seeding:');
console.log('Admin: admin@isp.co.ke / admin123');
console.log('Customer: customer@isp.co.ke / customer123');

function generateRandomString(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
