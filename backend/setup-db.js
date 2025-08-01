#!/usr/bin/env node

/**
 * Quick Database Setup Script
 * Creates database, runs migrations, and seeds sample data
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function setupDatabase() {
  console.log('🗄️  ISP Billing System - Database Setup');
  console.log('=====================================\n');

  // Check if .env file exists and is configured
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) {
    console.error('❌ .env file not found. Please create backend/.env with database credentials.');
    console.error('📝 Use the template in DATABASE_SETUP.md');
    process.exit(1);
  }

  // Check if PostgreSQL is available
  try {
    execSync('psql --version', { stdio: 'pipe' });
    console.log('✅ PostgreSQL is available');
  } catch (error) {
    console.error('❌ PostgreSQL not found. Please install PostgreSQL first.');
    console.error('📥 Download from: https://www.postgresql.org/download/');
    process.exit(1);
  }

  // Check environment variables
  const requiredEnvVars = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    console.error('❌ Missing required environment variables:', missingVars.join(', '));
    console.error('📝 Please update your .env file');
    process.exit(1);
  }

  console.log('📊 Database Configuration:');
  console.log(`   Host: ${process.env.DB_HOST}`);
  console.log(`   Port: ${process.env.DB_PORT || 5432}`);
  console.log(`   Database: ${process.env.DB_NAME}`);
  console.log(`   User: ${process.env.DB_USER}\n`);

  try {
    // Test database connection
    console.log('🔗 Testing database connection...');
    const { query } = require('./config/database');
    await query('SELECT NOW()');
    console.log('✅ Database connection successful\n');

    // Run migrations
    console.log('🔄 Running database migrations...');
    const migrate = require('./scripts/migrate');
    await migrate();
    console.log('✅ Database migrations completed\n');

    // Run seeding
    console.log('🌱 Seeding sample data...');
    const seed = require('./scripts/seed');
    await seed();
    console.log('✅ Database seeding completed\n');

    // Display summary
    console.log('🎉 Database setup completed successfully!\n');
    console.log('📋 What was created:');
    console.log('   📊 7 Tables: users, plans, subscriptions, usage_logs, payments, invoices, notifications');
    console.log('   📈 Performance indexes for fast queries');
    console.log('   🔄 Automated triggers for timestamp updates');
    console.log('   📱 M-Pesa payment integration schema');
    console.log('   👥 Sample users and data for testing\n');

    console.log('🎯 Demo Accounts:');
    console.log('   Admin: admin@jamiiconnect.co.ke / admin123');
    console.log('   Customer: john.doe@gmail.com / customer123\n');

    console.log('🚀 Next Steps:');
    console.log('   1. Start the development server: npm run dev');
    console.log('   2. Visit http://localhost:3000 to access the application');
    console.log('   3. Configure M-Pesa credentials in .env for payment testing');

  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Common solutions:');
      console.error('   1. Ensure PostgreSQL service is running');
      console.error('   2. Check database credentials in .env file');
      console.error('   3. Verify database exists: CREATE DATABASE isp_billing;');
    } else if (error.code === '3D000') {
      console.error('\n💡 Database does not exist. Please create it:');
      console.error('   psql -U postgres -c "CREATE DATABASE isp_billing;"');
    } else if (error.code === '28P01') {
      console.error('\n💡 Authentication failed:');
      console.error('   1. Check DB_USER and DB_PASSWORD in .env');
      console.error('   2. Ensure user has access to the database');
    }
    
    process.exit(1);
  }
}

// Run setup if called directly
if (require.main === module) {
  setupDatabase().then(() => {
    console.log('\n✨ Database setup process completed');
    process.exit(0);
  }).catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = setupDatabase;
