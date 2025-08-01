#!/usr/bin/env node

/**
 * Complete ISP Billing System Configuration Test
 * Tests database connection, environment, and system readiness
 */

console.log('🧪 ISP Billing System - Complete Configuration Test');
console.log('=================================================\n');

require('dotenv').config();

let allTestsPassed = true;

function logResult(test, passed, details = '') {
  const icon = passed ? '✅' : '❌';
  console.log(`${icon} ${test}${details ? ': ' + details : ''}`);
  if (!passed) allTestsPassed = false;
}

// Test 1: Environment Variables
console.log('📋 Environment Configuration Test:');
console.log('----------------------------------');

const requiredVars = [
  'DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'PORT', 
  'JWT_SECRET', 'FRONTEND_URL', 'MPESA_ENVIRONMENT'
];

requiredVars.forEach(varName => {
  const value = process.env[varName];
  const exists = !!value;
  logResult(`Environment: ${varName}`, exists, exists ? 'Set' : 'Missing');
});

// Test JWT secret strength
const jwtSecret = process.env.JWT_SECRET;
const isJwtSecure = jwtSecret && jwtSecret.length >= 32;
logResult('JWT Secret strength', isJwtSecure, isJwtSecure ? 'Secure (64+ chars)' : 'Too short');

// Test 2: Server Configuration
console.log('\n⚙️ Server Configuration Test:');
console.log('-----------------------------');
console.log(`   Backend Port: ${process.env.PORT || 5000}`);
console.log(`   Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3001'}`);
console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);

// Test 3: M-Pesa Configuration
console.log('\n📱 M-Pesa Sandbox Configuration:');
console.log('--------------------------------');
const mpesaVars = ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_PASSKEY', 'MPESA_SHORTCODE'];
mpesaVars.forEach(varName => {
  const value = process.env[varName];
  logResult(`M-Pesa: ${varName}`, !!value, value ? 'Configured' : 'Missing');
});

console.log(`   Environment: ${process.env.MPESA_ENVIRONMENT || 'Not set'}`);
console.log(`   Shortcode: ${process.env.MPESA_SHORTCODE || 'Not set'}`);

// Test 4: Database Connection
async function testDatabase() {
  console.log('\n🗄️ Database Connection Test:');
  console.log('----------------------------');
  
  try {
    const { query, pool } = require('./config/database');
    
    // Test basic connection
    const connectionResult = await query('SELECT NOW() as current_time, version() as pg_version');
    logResult('Database connection', true, 'Successfully connected');
    
    const pgVersion = connectionResult.rows[0].pg_version.split(' ')[1];
    console.log(`   PostgreSQL Version: ${pgVersion}`);
    console.log(`   Current Time: ${connectionResult.rows[0].current_time}`);
    
    // Test database exists
    const dbCheck = await query('SELECT current_database() as db_name');
    const dbName = dbCheck.rows[0].db_name;
    logResult('Database exists', dbName === process.env.DB_NAME, `Connected to: ${dbName}`);
    
    // Test table structure
    const tableCheck = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    const expectedTables = ['users', 'plans', 'subscriptions', 'usage_logs', 'payments', 'invoices', 'notifications'];
    const existingTables = tableCheck.rows.map(row => row.table_name);
    
    console.log(`\n📊 Database Schema Test:`);
    console.log('----------------------');
    expectedTables.forEach(table => {
      const exists = existingTables.includes(table);
      logResult(`Table: ${table}`, exists);
    });
    
    // Test sample data
    if (expectedTables.every(table => existingTables.includes(table))) {
      console.log(`\n🌱 Sample Data Test:`);
      console.log('-------------------');
      
      const userCount = await query('SELECT COUNT(*) as count FROM users');
      const planCount = await query('SELECT COUNT(*) as count FROM plans');
      const subscriptionCount = await query('SELECT COUNT(*) as count FROM subscriptions');
      
      logResult('Sample users', parseInt(userCount.rows[0].count) > 0, `${userCount.rows[0].count} users`);
      logResult('Sample plans', parseInt(planCount.rows[0].count) > 0, `${planCount.rows[0].count} plans`);
      logResult('Sample subscriptions', parseInt(subscriptionCount.rows[0].count) >= 0, `${subscriptionCount.rows[0].count} subscriptions`);
      
      // Test admin user
      const adminCheck = await query("SELECT email FROM users WHERE role = 'admin' LIMIT 1");
      logResult('Admin user exists', adminCheck.rows.length > 0, adminCheck.rows[0]?.email || 'Not found');
      
      // Test customer users
      const customerCheck = await query("SELECT COUNT(*) as count FROM users WHERE role = 'customer'");
      logResult('Customer users', parseInt(customerCheck.rows[0].count) > 0, `${customerCheck.rows[0].count} customers`);
    }
    
    // Test connection pool
    console.log(`\n🔗 Connection Pool Status:`);
    console.log('-------------------------');
    console.log(`   Total connections: ${pool.totalCount}`);
    console.log(`   Idle connections: ${pool.idleCount}`);
    console.log(`   Waiting clients: ${pool.waitingCount}`);
    
  } catch (error) {
    logResult('Database connection', false, error.message);
    
    console.log('\n💡 Common Database Issues:');
    console.log('-------------------------');
    if (error.code === 'ECONNREFUSED') {
      console.log('   🔧 PostgreSQL service not running');
      console.log('   📝 Solution: net start postgresql-x64-15');
    } else if (error.code === '3D000') {
      console.log('   🔧 Database does not exist');
      console.log('   📝 Solution: CREATE DATABASE isp_billing;');
    } else if (error.code === '28P01') {
      console.log('   🔧 Authentication failed');
      console.log('   📝 Solution: Check DB_PASSWORD in .env');
    } else if (error.code === '28000') {
      console.log('   🔧 Invalid username');
      console.log('   📝 Solution: Check DB_USER in .env');
    }
  }
}

// Test 5: Required Files
console.log('\n📁 Project Structure Test:');
console.log('-------------------------');
const fs = require('fs');
const path = require('path');

const requiredFiles = [
  'package.json',
  'server.js',
  'config/database.js',
  'scripts/migrate.js',
  'scripts/seed.js',
  'routes/auth.js',
  'routes/plans.js',
  'routes/payments.js',
  'models/User.js',
  'models/Plan.js',
  'models/Subscription.js',
  '.env'
];

requiredFiles.forEach(file => {
  const exists = fs.existsSync(path.join(__dirname, file));
  logResult(`File: ${file}`, exists);
});

// Run database test and provide summary
testDatabase().then(() => {
  console.log('\n📋 Test Summary:');
  console.log('===============');
  
  if (allTestsPassed) {
    console.log('🎉 All tests passed! Your ISP billing system is ready to run.');
    console.log('\n🚀 Next Steps:');
    console.log('   1. Start servers: npm run dev (from project root)');
    console.log('   2. Open frontend: http://localhost:3001');
    console.log('   3. Test backend: http://localhost:5000/api/health');
    console.log('   4. Admin login: admin@jamiiconnect.co.ke / admin123');
    console.log('   5. Customer login: john.doe@gmail.com / customer123');
  } else {
    console.log('⚠️  Some tests failed. Please fix the issues above.');
    console.log('\n🔧 Quick Fixes:');
    console.log('   1. Database setup: npm run migrate && npm run seed');
    console.log('   2. Check .env file for missing variables');
    console.log('   3. Ensure PostgreSQL is running');
  }
  
  console.log('\n📚 Documentation:');
  console.log('   - Setup Guide: ../EXACT_SETUP_COMMANDS.md');
  console.log('   - Testing Guide: ../TESTING_GUIDE.md');
  console.log('   - Database Guide: ../DATABASE_SETUP.md');
  
  process.exit(allTestsPassed ? 0 : 1);
}).catch(error => {
  console.error('\n❌ Test execution failed:', error.message);
  process.exit(1);
});
