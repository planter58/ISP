#!/usr/bin/env node

/**
 * System Verification Script
 * Tests all components of the ISP billing system
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 ISP Billing System - Complete Verification');
console.log('===========================================\n');

let allChecks = [];

function addCheck(name, status, details = '') {
  allChecks.push({ name, status, details });
  const icon = status ? '✅' : '❌';
  console.log(`${icon} ${name}${details ? ': ' + details : ''}`);
}

function runCommand(command, description) {
  try {
    const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
    return { success: true, output: output.trim() };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function verifySystem() {
  console.log('🔧 System Requirements');
  console.log('---------------------');

  // Check Node.js
  const nodeCheck = runCommand('node --version', 'Node.js version');
  if (nodeCheck.success) {
    const version = nodeCheck.output.replace('v', '');
    const majorVersion = parseInt(version.split('.')[0]);
    addCheck('Node.js', majorVersion >= 16, `${nodeCheck.output} (required: 16+)`);
  } else {
    addCheck('Node.js', false, 'Not installed');
  }

  // Check npm
  const npmCheck = runCommand('npm --version', 'npm version');
  addCheck('npm', npmCheck.success, npmCheck.success ? npmCheck.output : 'Not available');

  // Check PostgreSQL
  const pgCheck = runCommand('psql --version', 'PostgreSQL version');
  addCheck('PostgreSQL', pgCheck.success, pgCheck.success ? pgCheck.output.split('\n')[0] : 'Not installed');

  console.log('\n📁 Project Structure');
  console.log('--------------------');

  // Check project files
  const requiredFiles = [
    'package.json',
    'backend/package.json',
    'frontend/package.json',
    'backend/.env',
    'backend/server.js',
    'backend/config/database.js',
    'backend/scripts/migrate.js',
    'backend/scripts/seed.js'
  ];

  requiredFiles.forEach(file => {
    const exists = fs.existsSync(file);
    addCheck(`File: ${file}`, exists);
  });

  console.log('\n📦 Dependencies');
  console.log('---------------');

  // Check if node_modules exist
  const backendModules = fs.existsSync('backend/node_modules');
  const frontendModules = fs.existsSync('frontend/node_modules');
  
  addCheck('Backend dependencies', backendModules);
  addCheck('Frontend dependencies', frontendModules);

  console.log('\n⚙️ Environment Configuration');
  console.log('----------------------------');

  if (fs.existsSync('backend/.env')) {
    const envContent = fs.readFileSync('backend/.env', 'utf8');
    
    const requiredEnvVars = [
      'DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME',
      'JWT_SECRET', 'PORT'
    ];

    requiredEnvVars.forEach(varName => {
      const hasVar = envContent.includes(`${varName}=`);
      const isEmpty = envContent.includes(`${varName}=\n`) || envContent.includes(`${varName}=$`);
      addCheck(`Environment: ${varName}`, hasVar && !isEmpty);
    });

    // Check JWT secret length
    const jwtMatch = envContent.match(/JWT_SECRET=(.+)/);
    if (jwtMatch && jwtMatch[1].length >= 32) {
      addCheck('JWT Secret length', true, 'Secure');
    } else {
      addCheck('JWT Secret length', false, 'Too short (need 32+ chars)');
    }
  }

  console.log('\n🗄️ Database Connection');
  console.log('----------------------');

  try {
    process.chdir('backend');
    require('dotenv').config();
    
    const { query } = require('./config/database');
    
    // Test database connection
    try {
      await query('SELECT NOW() as current_time');
      addCheck('Database connection', true, 'Connected successfully');
    } catch (error) {
      addCheck('Database connection', false, error.message);
    }

    // Check if tables exist
    try {
      const tableCheck = await query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY table_name
      `);
      
      const expectedTables = ['users', 'plans', 'subscriptions', 'usage_logs', 'payments', 'invoices', 'notifications'];
      const existingTables = tableCheck.rows.map(row => row.table_name);
      
      expectedTables.forEach(table => {
        addCheck(`Table: ${table}`, existingTables.includes(table));
      });

      // Check if sample data exists
      const userCount = await query('SELECT COUNT(*) FROM users');
      const planCount = await query('SELECT COUNT(*) FROM plans');
      
      addCheck('Sample users', parseInt(userCount.rows[0].count) > 0, `${userCount.rows[0].count} users`);
      addCheck('Sample plans', parseInt(planCount.rows[0].count) > 0, `${planCount.rows[0].count} plans`);

    } catch (error) {
      addCheck('Database tables', false, 'Tables not created');
    }

  } catch (error) {
    addCheck('Database verification', false, error.message);
  }

  console.log('\n📊 Summary');
  console.log('----------');
  
  const passed = allChecks.filter(check => check.status).length;
  const total = allChecks.length;
  const percentage = Math.round((passed / total) * 100);

  console.log(`\n✅ Passed: ${passed}/${total} checks (${percentage}%)`);

  if (percentage === 100) {
    console.log('\n🎉 Perfect! Your ISP billing system is fully configured and ready to go!');
    console.log('\n🚀 Next steps:');
    console.log('   1. Start the development server: npm run dev');
    console.log('   2. Open http://localhost:3000 in your browser');
    console.log('   3. Login with: admin@jamiiconnect.co.ke / admin123');
  } else if (percentage >= 80) {
    console.log('\n⚠️  Almost ready! Fix the failed checks above.');
  } else {
    console.log('\n❌ System needs setup. Run the complete setup first:');
    console.log('   1. npm run install:all');
    console.log('   2. Configure backend/.env');
    console.log('   3. npm run setup-db');
  }

  console.log('\n📚 Documentation:');
  console.log('   - Complete Setup Guide: COMPLETE_SETUP_GUIDE.md');
  console.log('   - Database Guide: DATABASE_SETUP.md');
  console.log('   - Deployment Guide: DEPLOYMENT_GUIDE.md');

  process.exit(percentage < 80 ? 1 : 0);
}

verifySystem().catch(error => {
  console.error('❌ Verification failed:', error);
  process.exit(1);
});
