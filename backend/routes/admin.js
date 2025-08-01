const express = require('express');
const { query } = require('../config/database');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/admin/dashboard
 * @desc    Get admin dashboard statistics
 * @access  Private (Admin)
 */
router.get('/dashboard', requireAdmin, async (req, res) => {
  try {
    // Get overview statistics
    const overviewResult = await query(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE role = 'customer' AND is_active = true) as total_customers,
        (SELECT COUNT(*) FROM subscriptions WHERE status = 'active') as active_subscriptions,
        (SELECT COUNT(*) FROM plans WHERE is_active = true) as active_plans,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'completed' AND created_at >= CURRENT_DATE - INTERVAL '30 days') as monthly_revenue
    `);

    // Get recent payments
    const recentPaymentsResult = await query(`
      SELECT p.*, u.first_name, u.last_name, u.email
      FROM payments p
      JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
      LIMIT 10
    `);

    // Get subscription status breakdown
    const subscriptionStatsResult = await query(`
      SELECT 
        status,
        COUNT(*) as count
      FROM subscriptions
      GROUP BY status
    `);

    // Get monthly revenue trend (last 6 months)
    const revenueTrendResult = await query(`
      SELECT 
        TO_CHAR(created_at, 'YYYY-MM') as month,
        COALESCE(SUM(amount), 0) as revenue
      FROM payments
      WHERE status = 'completed' 
        AND created_at >= CURRENT_DATE - INTERVAL '6 months'
      GROUP BY TO_CHAR(created_at, 'YYYY-MM')
      ORDER BY month DESC
    `);

    // Get expiring subscriptions (next 7 days)
    const expiringResult = await query(`
      SELECT COUNT(*) as count
      FROM subscriptions s
      WHERE s.status = 'active' 
        AND s.end_date <= CURRENT_DATE + INTERVAL '7 days'
        AND s.end_date > CURRENT_DATE
    `);

    res.json({
      success: true,
      overview: overviewResult.rows[0],
      recentPayments: recentPaymentsResult.rows,
      subscriptionStats: subscriptionStatsResult.rows,
      revenueTrend: revenueTrendResult.rows,
      expiringSubscriptions: parseInt(expiringResult.rows[0].count)
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve dashboard statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/admin/revenue
 * @desc    Get detailed revenue analytics
 * @access  Private (Admin)
 */
router.get('/revenue', requireAdmin, async (req, res) => {
  try {
    const period = req.query.period || 'monthly'; // daily, weekly, monthly, yearly
    
    let dateFormat, intervalPeriod;
    switch (period) {
      case 'daily':
        dateFormat = 'YYYY-MM-DD';
        intervalPeriod = '30 days';
        break;
      case 'weekly':
        dateFormat = 'YYYY-"W"WW';
        intervalPeriod = '12 weeks';
        break;
      case 'yearly':
        dateFormat = 'YYYY';
        intervalPeriod = '5 years';
        break;
      default: // monthly
        dateFormat = 'YYYY-MM';
        intervalPeriod = '12 months';
    }

    const revenueResult = await query(`
      SELECT 
        TO_CHAR(created_at, '${dateFormat}') as period,
        COUNT(*) as transaction_count,
        COALESCE(SUM(amount), 0) as total_revenue,
        COALESCE(AVG(amount), 0) as average_amount
      FROM payments
      WHERE status = 'completed' 
        AND created_at >= CURRENT_DATE - INTERVAL '${intervalPeriod}'
      GROUP BY TO_CHAR(created_at, '${dateFormat}')
      ORDER BY period DESC
    `);

    // Get revenue by plan type
    const planRevenueResult = await query(`
      SELECT 
        pl.type,
        pl.name,
        COUNT(p.*) as payment_count,
        COALESCE(SUM(p.amount), 0) as revenue
      FROM payments p
      JOIN subscriptions s ON p.subscription_id = s.id
      JOIN plans pl ON s.plan_id = pl.id
      WHERE p.status = 'completed'
        AND p.created_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY pl.type, pl.name
      ORDER BY revenue DESC
    `);

    res.json({
      success: true,
      period,
      revenueData: revenueResult.rows,
      planRevenue: planRevenueResult.rows
    });

  } catch (error) {
    console.error('Revenue analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve revenue analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/admin/customers/stats
 * @desc    Get customer analytics
 * @access  Private (Admin)
 */
router.get('/customers/stats', requireAdmin, async (req, res) => {
  try {
    // Customer growth over time
    const growthResult = await query(`
      SELECT 
        TO_CHAR(created_at, 'YYYY-MM') as month,
        COUNT(*) as new_customers
      FROM users
      WHERE role = 'customer' 
        AND created_at >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY TO_CHAR(created_at, 'YYYY-MM')
      ORDER BY month DESC
    `);

    // Customer activity status
    const activityResult = await query(`
      SELECT 
        CASE 
          WHEN s.status = 'active' THEN 'Active'
          WHEN s.status IS NULL THEN 'No Subscription'
          ELSE 'Inactive'
        END as status,
        COUNT(u.*) as count
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
      WHERE u.role = 'customer' AND u.is_active = true
      GROUP BY 
        CASE 
          WHEN s.status = 'active' THEN 'Active'
          WHEN s.status IS NULL THEN 'No Subscription'
          ELSE 'Inactive'
        END
    `);

    // Top customers by revenue
    const topCustomersResult = await query(`
      SELECT 
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        COALESCE(SUM(p.amount), 0) as total_spent,
        COUNT(p.*) as payment_count
      FROM users u
      LEFT JOIN payments p ON u.id = p.user_id AND p.status = 'completed'
      WHERE u.role = 'customer' AND u.is_active = true
      GROUP BY u.id, u.first_name, u.last_name, u.email
      ORDER BY total_spent DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      customerGrowth: growthResult.rows,
      customerActivity: activityResult.rows,
      topCustomers: topCustomersResult.rows
    });

  } catch (error) {
    console.error('Customer analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve customer analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/admin/system/health
 * @desc    Get system health status
 * @access  Private (Admin)
 */
router.get('/system/health', requireAdmin, async (req, res) => {
  try {
    // Database connection test
    const dbTest = await query('SELECT NOW() as current_time');
    
    // Get database size
    const dbSizeResult = await query(`
      SELECT 
        pg_size_pretty(pg_database_size(current_database())) as database_size
    `);

    // Table row counts
    const tableStatsResult = await query(`
      SELECT 
        schemaname,
        tablename,
        n_tup_ins as inserts,
        n_tup_upd as updates,
        n_tup_del as deletes,
        n_live_tup as live_rows,
        n_dead_tup as dead_rows
      FROM pg_stat_user_tables
      ORDER BY n_live_tup DESC
    `);

    res.json({
      success: true,
      database: {
        status: 'connected',
        currentTime: dbTest.rows[0].current_time,
        size: dbSizeResult.rows[0].database_size
      },
      tables: tableStatsResult.rows,
      server: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        nodeVersion: process.version,
        environment: process.env.NODE_ENV
      }
    });

  } catch (error) {
    console.error('System health error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve system health',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
