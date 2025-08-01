const cron = require('cron');
const { query } = require('../config/database');
const Subscription = require('../models/Subscription');

/**
 * Scheduled jobs for automated billing and subscription management
 */

/**
 * Generate monthly invoices for active subscriptions
 * Runs on the 1st of every month at 09:00
 */
const generateMonthlyInvoices = new cron.CronJob('0 9 1 * *', async () => {
  console.log('🔄 Starting monthly invoice generation...');
  
  try {
    // Get all active subscriptions
    const activeSubscriptions = await query(`
      SELECT s.*, u.id as user_id, u.first_name, u.last_name, u.email,
             p.name as plan_name, p.price, p.type, p.data_limit
      FROM subscriptions s
      JOIN users u ON s.user_id = u.id
      JOIN plans p ON s.plan_id = p.id
      WHERE s.status = 'active' AND s.end_date > CURRENT_DATE
    `);

    let invoicesGenerated = 0;

    for (const subscription of activeSubscriptions.rows) {
      try {
        // Calculate billing period (previous month)
        const now = new Date();
        const billingPeriodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const billingPeriodEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        const dueDate = new Date(now.getFullYear(), now.getMonth(), 15); // Due on 15th

        // Check if invoice already exists for this period
        const existingInvoice = await query(`
          SELECT id FROM invoices 
          WHERE subscription_id = $1 
            AND billing_period_start = $2 
            AND billing_period_end = $3`,
          [subscription.id, 
           billingPeriodStart.toISOString().split('T')[0],
           billingPeriodEnd.toISOString().split('T')[0]]
        );

        if (existingInvoice.rows.length > 0) {
          console.log(`Invoice already exists for subscription ${subscription.id}`);
          continue;
        }

        // Calculate charges
        let planCharges = parseFloat(subscription.price);
        let usageCharges = 0;

        // For prepaid plans with data limits, calculate overage charges
        if (subscription.type === 'prepaid' && subscription.data_limit) {
          const usageResult = await query(
            `SELECT COALESCE(SUM(data_used), 0) as total_usage
             FROM usage_logs
             WHERE subscription_id = $1 
               AND date >= $2 AND date <= $3`,
            [subscription.id, 
             billingPeriodStart.toISOString().split('T')[0],
             billingPeriodEnd.toISOString().split('T')[0]]
          );

          const totalUsage = parseFloat(usageResult.rows[0].total_usage);
          const dataLimit = parseFloat(subscription.data_limit);

          if (totalUsage > dataLimit) {
            const overage = totalUsage - dataLimit;
            usageCharges = overage * 10; // KES 10 per GB overage
          }
        }

        const subtotal = planCharges + usageCharges;
        const taxes = subtotal * 0.16; // 16% VAT
        const totalAmount = subtotal + taxes;

        // Generate invoice number
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        
        const countResult = await query(
          `SELECT COUNT(*) as count 
           FROM invoices 
           WHERE invoice_number LIKE 'INV-${year}-${month}-%'`
        );
        
        const count = parseInt(countResult.rows[0].count) + 1;
        const invoiceNumber = `INV-${year}-${month}-${String(count).padStart(3, '0')}`;

        // Create invoice
        await query(
          `INSERT INTO invoices 
           (user_id, subscription_id, invoice_number, amount, due_date, 
            billing_period_start, billing_period_end, usage_charges, 
            plan_charges, taxes, total_amount, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())`,
          [subscription.user_id, subscription.id, invoiceNumber, subtotal, 
           dueDate.toISOString().split('T')[0],
           billingPeriodStart.toISOString().split('T')[0],
           billingPeriodEnd.toISOString().split('T')[0],
           usageCharges, planCharges, taxes, totalAmount]
        );

        // Create notification for user
        await query(
          `INSERT INTO notifications (user_id, type, title, message, created_at)
           VALUES ($1, $2, $3, $4, NOW())`,
          [subscription.user_id, 'invoice_generated', 'New Invoice Generated',
           `Your invoice ${invoiceNumber} for KES ${totalAmount.toFixed(2)} has been generated and is due on ${dueDate.toLocaleDateString()}.`]
        );

        invoicesGenerated++;
        console.log(`✅ Invoice ${invoiceNumber} generated for subscription ${subscription.id}`);

      } catch (error) {
        console.error(`❌ Failed to generate invoice for subscription ${subscription.id}:`, error);
      }
    }

    console.log(`🎉 Monthly invoice generation completed. Generated ${invoicesGenerated} invoices.`);

  } catch (error) {
    console.error('❌ Monthly invoice generation failed:', error);
  }
}, null, true, 'Africa/Nairobi');

/**
 * Check for overdue invoices and send reminders
 * Runs daily at 10:00
 */
const checkOverdueInvoices = new cron.CronJob('0 10 * * *', async () => {
  console.log('🔄 Checking for overdue invoices...');
  
  try {
    // Get overdue invoices
    const overdueInvoices = await query(`
      SELECT i.*, u.first_name, u.last_name, u.email, u.phone
      FROM invoices i
      JOIN users u ON i.user_id = u.id
      WHERE i.status = 'pending' AND i.due_date < CURRENT_DATE
    `);

    // Update invoice status to overdue
    if (overdueInvoices.rows.length > 0) {
      await query(`
        UPDATE invoices 
        SET status = 'overdue', updated_at = NOW()
        WHERE status = 'pending' AND due_date < CURRENT_DATE
      `);

      // Send notifications for overdue invoices
      for (const invoice of overdueInvoices.rows) {
        const daysPastDue = Math.floor((new Date() - new Date(invoice.due_date)) / (1000 * 60 * 60 * 24));
        
        await query(
          `INSERT INTO notifications (user_id, type, title, message, created_at)
           VALUES ($1, $2, $3, $4, NOW())`,
          [invoice.user_id, 'invoice_overdue', 'Invoice Overdue',
           `Your invoice ${invoice.invoice_number} is ${daysPastDue} days overdue. Please pay KES ${parseFloat(invoice.total_amount).toFixed(2)} to avoid service suspension.`]
        );
      }

      console.log(`📧 Sent overdue notifications for ${overdueInvoices.rows.length} invoices`);
    }

    // Suspend services for invoices overdue by more than 7 days
    const suspensionCandidates = await query(`
      SELECT DISTINCT s.id, s.user_id, i.invoice_number
      FROM invoices i
      JOIN subscriptions s ON i.subscription_id = s.id
      WHERE i.status = 'overdue' 
        AND i.due_date < CURRENT_DATE - INTERVAL '7 days'
        AND s.status = 'active'
    `);

    for (const candidate of suspensionCandidates.rows) {
      await query(
        'UPDATE subscriptions SET status = $1, updated_at = NOW() WHERE id = $2',
        ['suspended', candidate.id]
      );

      await query(
        `INSERT INTO notifications (user_id, type, title, message, created_at)
         VALUES ($1, $2, $3, $4, NOW())`,
        [candidate.user_id, 'service_suspended', 'Service Suspended',
         `Your internet service has been suspended due to overdue payment. Please pay your outstanding invoices to restore service.`]
      );
    }

    if (suspensionCandidates.rows.length > 0) {
      console.log(`⚠️ Suspended ${suspensionCandidates.rows.length} subscriptions due to overdue payments`);
    }

  } catch (error) {
    console.error('❌ Overdue invoice check failed:', error);
  }
}, null, true, 'Africa/Nairobi');

/**
 * Check for expiring subscriptions and send reminders
 * Runs daily at 11:00
 */
const checkExpiringSubscriptions = new cron.CronJob('0 11 * * *', async () => {
  console.log('🔄 Checking for expiring subscriptions...');
  
  try {
    // Get subscriptions expiring in the next 7 days
    const expiringSubscriptions = await query(`
      SELECT s.*, u.first_name, u.last_name, u.email, u.phone, p.name as plan_name
      FROM subscriptions s
      JOIN users u ON s.user_id = u.id
      JOIN plans p ON s.plan_id = p.id
      WHERE s.status = 'active' 
        AND s.end_date <= CURRENT_DATE + INTERVAL '7 days'
        AND s.end_date > CURRENT_DATE
    `);

    for (const subscription of expiringSubscriptions.rows) {
      const daysToExpiry = Math.ceil((new Date(subscription.end_date) - new Date()) / (1000 * 60 * 60 * 24));
      
      await query(
        `INSERT INTO notifications (user_id, type, title, message, created_at)
         VALUES ($1, $2, $3, $4, NOW())`,
        [subscription.user_id, 'subscription_expiring', 'Subscription Expiring Soon',
         `Your ${subscription.plan_name} subscription will expire in ${daysToExpiry} day(s) on ${new Date(subscription.end_date).toLocaleDateString()}. Please renew to continue service.`]
      );
    }

    if (expiringSubscriptions.rows.length > 0) {
      console.log(`📅 Sent expiry reminders for ${expiringSubscriptions.rows.length} subscriptions`);
    }

    // Expire subscriptions that have reached their end date
    const expiredResult = await query(`
      UPDATE subscriptions 
      SET status = 'expired', updated_at = NOW()
      WHERE status = 'active' AND end_date <= CURRENT_DATE
      RETURNING id, user_id
    `);

    for (const expired of expiredResult.rows) {
      await query(
        `INSERT INTO notifications (user_id, type, title, message, created_at)
         VALUES ($1, $2, $3, $4, NOW())`,
        [expired.user_id, 'subscription_expired', 'Subscription Expired',
         'Your internet subscription has expired. Please renew your subscription to restore service.']
      );
    }

    if (expiredResult.rows.length > 0) {
      console.log(`⏰ Expired ${expiredResult.rows.length} subscriptions`);
    }

  } catch (error) {
    console.error('❌ Subscription expiry check failed:', error);
  }
}, null, true, 'Africa/Nairobi');

/**
 * Clean up old usage logs (keep only last 12 months)
 * Runs monthly on the 2nd at 02:00
 */
const cleanupOldData = new cron.CronJob('0 2 2 * *', async () => {
  console.log('🧹 Starting data cleanup...');
  
  try {
    // Delete usage logs older than 12 months
    const usageCleanup = await query(`
      DELETE FROM usage_logs 
      WHERE date < CURRENT_DATE - INTERVAL '12 months'
    `);

    // Delete old notifications (older than 3 months)
    const notificationCleanup = await query(`
      DELETE FROM notifications 
      WHERE created_at < CURRENT_DATE - INTERVAL '3 months'
    `);

    console.log(`🗑️ Cleaned up ${usageCleanup.rowCount} old usage logs and ${notificationCleanup.rowCount} old notifications`);

  } catch (error) {
    console.error('❌ Data cleanup failed:', error);
  }
}, null, true, 'Africa/Nairobi');

// Start all scheduled jobs
console.log('📅 Starting scheduled jobs...');
generateMonthlyInvoices.start();
checkOverdueInvoices.start();
checkExpiringSubscriptions.start();
cleanupOldData.start();

module.exports = {
  generateMonthlyInvoices,
  checkOverdueInvoices,
  checkExpiringSubscriptions,
  cleanupOldData
};
