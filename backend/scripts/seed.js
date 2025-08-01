const { query } = require('../config/database');
const bcrypt = require('bcryptjs');

/**
 * Database seeding script
 * Populates the database with sample data for testing
 */
async function seed() {
  try {
    console.log('🌱 Starting database seeding...');

    // Check if data already exists
    const existingUsers = await query('SELECT COUNT(*) FROM users');
    if (parseInt(existingUsers.rows[0].count) > 0) {
      console.log('Database already contains data. Skipping seed...');
      return;
    }

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    await query(
      `INSERT INTO users (email, password, first_name, last_name, phone, id_number, address, role) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        'admin@jamiiconnect.co.ke',
        adminPassword,
        'System',
        'Administrator',
        '+254700000001',
        '12345678',
        'Nairobi, Kenya',
        'admin'
      ]
    );
    console.log('✅ Admin user created');

    // Create sample customer users
    const customerPassword = await bcrypt.hash('customer123', 12);
    const customers = [
      {
        email: 'john.doe@gmail.com',
        firstName: 'John',
        lastName: 'Doe',
        phone: '+254700000002',
        idNumber: '23456789',
        address: 'Westlands, Nairobi'
      },
      {
        email: 'jane.smith@gmail.com',
        firstName: 'Jane',
        lastName: 'Smith',
        phone: '+254700000003',
        idNumber: '34567890',
        address: 'Karen, Nairobi'
      },
      {
        email: 'peter.mwangi@gmail.com',
        firstName: 'Peter',
        lastName: 'Mwangi',
        phone: '+254700000004',
        idNumber: '45678901',
        address: 'Kiambu, Kenya'
      }
    ];

    for (const customer of customers) {
      await query(
        `INSERT INTO users (email, password, first_name, last_name, phone, id_number, address, role) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          customer.email,
          customerPassword,
          customer.firstName,
          customer.lastName,
          customer.phone,
          customer.idNumber,
          customer.address,
          'customer'
        ]
      );
    }
    console.log('✅ Sample customers created');

    // Create internet plans
    const plans = [
      {
        name: 'Basic Home',
        description: 'Perfect for light browsing and email',
        type: 'prepaid',
        speed: 5,
        dataLimit: 50,
        price: 2500,
        setupFee: 1000
      },
      {
        name: 'Family Plan',
        description: 'Great for families with multiple devices',
        type: 'prepaid',
        speed: 10,
        dataLimit: 100,
        price: 4000,
        setupFee: 1500
      },
      {
        name: 'Business Starter',
        description: 'Reliable internet for small businesses',
        type: 'postpaid',
        speed: 20,
        dataLimit: null, // Unlimited
        price: 8000,
        setupFee: 2000
      },
      {
        name: 'Enterprise',
        description: 'High-speed internet for large organizations',
        type: 'postpaid',
        speed: 50,
        dataLimit: null, // Unlimited
        price: 15000,
        setupFee: 5000
      },
      {
        name: 'Student Package',
        description: 'Affordable internet for students',
        type: 'prepaid',
        speed: 3,
        dataLimit: 25,
        price: 1500,
        setupFee: 500
      }
    ];

    for (const plan of plans) {
      await query(
        `INSERT INTO plans (name, description, type, speed, data_limit, price, setup_fee) 
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          plan.name,
          plan.description,
          plan.type,
          plan.speed,
          plan.dataLimit,
          plan.price,
          plan.setupFee
        ]
      );
    }
    console.log('✅ Internet plans created');

    // Create sample subscriptions
    const subscriptions = [
      {
        userId: 2, // John Doe
        planId: 2, // Family Plan
        startDate: '2024-01-01',
        endDate: '2024-02-01'
      },
      {
        userId: 3, // Jane Smith
        planId: 3, // Business Starter
        startDate: '2024-01-15',
        endDate: '2024-02-15'
      },
      {
        userId: 4, // Peter Mwangi
        planId: 1, // Basic Home
        startDate: '2024-01-20',
        endDate: '2024-02-20'
      }
    ];

    for (const subscription of subscriptions) {
      await query(
        `INSERT INTO subscriptions (user_id, plan_id, start_date, end_date) 
         VALUES ($1, $2, $3, $4)`,
        [
          subscription.userId,
          subscription.planId,
          subscription.startDate,
          subscription.endDate
        ]
      );
    }
    console.log('✅ Sample subscriptions created');

    // Create sample usage logs
    const usageLogs = [
      {
        userId: 2,
        subscriptionId: 1,
        date: '2024-01-01',
        dataUsed: 2.5,
        sessionDuration: 480
      },
      {
        userId: 2,
        subscriptionId: 1,
        date: '2024-01-02',
        dataUsed: 3.2,
        sessionDuration: 520
      },
      {
        userId: 3,
        subscriptionId: 2,
        date: '2024-01-15',
        dataUsed: 5.8,
        sessionDuration: 600
      },
      {
        userId: 4,
        subscriptionId: 3,
        date: '2024-01-20',
        dataUsed: 1.8,
        sessionDuration: 300
      }
    ];

    for (const log of usageLogs) {
      await query(
        `INSERT INTO usage_logs (user_id, subscription_id, date, data_used, session_duration) 
         VALUES ($1, $2, $3, $4, $5)`,
        [
          log.userId,
          log.subscriptionId,
          log.date,
          log.dataUsed,
          log.sessionDuration
        ]
      );
    }
    console.log('✅ Sample usage logs created');

    // Create sample payments
    const payments = [
      {
        userId: 2,
        subscriptionId: 1,
        amount: 4000,
        status: 'completed',
        transactionRef: 'PAY-1704067200-2',
        mpesaReceiptNumber: 'QAR7S0PQMJ'
      },
      {
        userId: 3,
        subscriptionId: 2,
        amount: 8000,
        status: 'completed',
        transactionRef: 'PAY-1705276800-3',
        mpesaReceiptNumber: 'QBR8T1QMNK'
      },
      {
        userId: 4,
        subscriptionId: 3,
        amount: 2500,
        status: 'pending',
        transactionRef: 'PAY-1705708800-4'
      }
    ];

    for (const payment of payments) {
      await query(
        `INSERT INTO payments (user_id, subscription_id, amount, status, transaction_ref, mpesa_receipt_number) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          payment.userId,
          payment.subscriptionId,
          payment.amount,
          payment.status,
          payment.transactionRef,
          payment.mpesaReceiptNumber
        ]
      );
    }
    console.log('✅ Sample payments created');

    // Create sample invoices
    const invoices = [
      {
        userId: 2,
        subscriptionId: 1,
        invoiceNumber: 'INV-2024-001',
        amount: 4000,
        dueDate: '2024-02-01',
        status: 'paid',
        billingPeriodStart: '2024-01-01',
        billingPeriodEnd: '2024-01-31',
        planCharges: 4000,
        totalAmount: 4000
      },
      {
        userId: 3,
        subscriptionId: 2,
        invoiceNumber: 'INV-2024-002',
        amount: 8000,
        dueDate: '2024-02-15',
        status: 'paid',
        billingPeriodStart: '2024-01-15',
        billingPeriodEnd: '2024-02-14',
        planCharges: 8000,
        totalAmount: 8000
      },
      {
        userId: 4,
        subscriptionId: 3,
        invoiceNumber: 'INV-2024-003',
        amount: 2500,
        dueDate: '2024-02-20',
        status: 'pending',
        billingPeriodStart: '2024-01-20',
        billingPeriodEnd: '2024-02-19',
        planCharges: 2500,
        totalAmount: 2500
      }
    ];

    for (const invoice of invoices) {
      await query(
        `INSERT INTO invoices (user_id, subscription_id, invoice_number, amount, due_date, status, 
                               billing_period_start, billing_period_end, plan_charges, total_amount) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          invoice.userId,
          invoice.subscriptionId,
          invoice.invoiceNumber,
          invoice.amount,
          invoice.dueDate,
          invoice.status,
          invoice.billingPeriodStart,
          invoice.billingPeriodEnd,
          invoice.planCharges,
          invoice.totalAmount
        ]
      );
    }
    console.log('✅ Sample invoices created');

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📊 Sample Data Summary:');
    console.log('- 1 Admin user (admin@jamiiconnect.co.ke / admin123)');
    console.log('- 3 Customer users (password: customer123)');
    console.log('- 5 Internet plans');
    console.log('- 3 Active subscriptions');
    console.log('- Sample usage logs, payments, and invoices');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Run seeding if called directly
if (require.main === module) {
  seed().then(() => {
    console.log('Seeding process completed');
    process.exit(0);
  });
}

module.exports = seed;
