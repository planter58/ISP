const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../config/database');
const { requireAdmin, requireOwnershipOrAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * Usage tracking model
 */
class UsageLog {
  static async create(usageData) {
    const { userId, subscriptionId, date, dataUsed, sessionDuration, peakSpeed } = usageData;
    
    const result = await query(
      `INSERT INTO usage_logs (user_id, subscription_id, date, data_used, session_duration, peak_speed, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING *`,
      [userId, subscriptionId, date, dataUsed, sessionDuration, peakSpeed]
    );
    
    return result.rows[0];
  }

  static async getUserUsage(userId, startDate, endDate) {
    const result = await query(
      `SELECT 
         date,
         SUM(data_used) as daily_data_used,
         SUM(session_duration) as daily_session_duration,
         MAX(peak_speed) as max_speed,
         COUNT(*) as session_count
       FROM usage_logs 
       WHERE user_id = $1 AND date BETWEEN $2 AND $3
       GROUP BY date
       ORDER BY date DESC`,
      [userId, startDate, endDate]
    );
    
    return result.rows;
  }

  static async getSubscriptionUsage(subscriptionId) {
    const result = await query(
      `SELECT 
         SUM(data_used) as total_data_used,
         SUM(session_duration) as total_session_duration,
         COUNT(*) as total_sessions,
         AVG(data_used) as average_daily_usage,
         MAX(peak_speed) as max_speed_achieved
       FROM usage_logs 
       WHERE subscription_id = $1`,
      [subscriptionId]
    );
    
    return result.rows[0];
  }
}

/**
 * @route   POST /api/usage/log
 * @desc    Log usage data (typically called by network equipment)
 * @access  Private (Admin only for now - in production this would use API keys)
 */
router.post('/log', [
  requireAdmin, // In production, replace with API key authentication
  body('userId')
    .isInt({ min: 1 })
    .withMessage('Valid user ID is required'),
  body('subscriptionId')
    .isInt({ min: 1 })
    .withMessage('Valid subscription ID is required'),
  body('dataUsed')
    .isFloat({ min: 0 })
    .withMessage('Data used must be a positive number'),
  body('sessionDuration')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Session duration must be a positive integer'),
  body('peakSpeed')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Peak speed must be a positive number')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { userId, subscriptionId, dataUsed, sessionDuration, peakSpeed } = req.body;
    const date = new Date().toISOString().split('T')[0]; // Today's date

    const usageLog = await UsageLog.create({
      userId,
      subscriptionId,
      date,
      dataUsed,
      sessionDuration: sessionDuration || 0,
      peakSpeed: peakSpeed || null
    });

    res.status(201).json({
      success: true,
      message: 'Usage logged successfully',
      usageLog
    });

  } catch (error) {
    console.error('Log usage error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to log usage',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/usage/user/:userId
 * @desc    Get user usage data
 * @access  Private (Admin or Owner)
 */
router.get('/user/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const startDate = req.query.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = req.query.endDate || new Date().toISOString().split('T')[0];

    const usage = await UsageLog.getUserUsage(userId, startDate, endDate);

    // Calculate summary statistics
    const summary = {
      totalDataUsed: usage.reduce((sum, day) => sum + parseFloat(day.daily_data_used || 0), 0),
      totalSessionTime: usage.reduce((sum, day) => sum + parseInt(day.daily_session_duration || 0), 0),
      totalSessions: usage.reduce((sum, day) => sum + parseInt(day.session_count || 0), 0),
      averageDailyUsage: usage.length > 0 ? 
        usage.reduce((sum, day) => sum + parseFloat(day.daily_data_used || 0), 0) / usage.length : 0,
      maxSpeed: Math.max(...usage.map(day => parseFloat(day.max_speed || 0)))
    };

    res.json({
      success: true,
      usage,
      summary,
      period: { startDate, endDate }
    });

  } catch (error) {
    console.error('Get user usage error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve usage data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/usage/subscription/:subscriptionId
 * @desc    Get subscription usage summary
 * @access  Private (Admin or Owner)
 */
router.get('/subscription/:subscriptionId', async (req, res) => {
  try {
    const { subscriptionId } = req.params;

    // Get subscription details to check ownership
    const subscriptionResult = await query(
      'SELECT user_id FROM subscriptions WHERE id = $1',
      [subscriptionId]
    );

    if (subscriptionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    const subscription = subscriptionResult.rows[0];

    // Check ownership or admin access
    if (req.user.role !== 'admin' && req.user.id !== subscription.user_id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const usage = await UsageLog.getSubscriptionUsage(subscriptionId);

    res.json({
      success: true,
      usage
    });

  } catch (error) {
    console.error('Get subscription usage error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve subscription usage',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/usage/current
 * @desc    Get current user's usage data
 * @access  Private
 */
router.get('/current', async (req, res) => {
  try {
    const userId = req.user.id;
    const days = parseInt(req.query.days) || 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = new Date().toISOString().split('T')[0];

    const usage = await UsageLog.getUserUsage(userId, startDate, endDate);

    // Get current active subscription for data limit comparison
    const activeSubResult = await query(
      `SELECT s.*, p.data_limit, p.name as plan_name
       FROM subscriptions s
       JOIN plans p ON s.plan_id = p.id
       WHERE s.user_id = $1 AND s.status = 'active' AND s.end_date > NOW()
       ORDER BY s.created_at DESC
       LIMIT 1`,
      [userId]
    );

    const activeSubscription = activeSubResult.rows[0] || null;

    // Calculate current month usage if there's an active subscription
    let currentMonthUsage = 0;
    if (activeSubscription) {
      const monthStart = new Date();
      monthStart.setDate(1);
      const monthStartStr = monthStart.toISOString().split('T')[0];

      const monthUsageResult = await query(
        `SELECT COALESCE(SUM(data_used), 0) as monthly_usage
         FROM usage_logs 
         WHERE user_id = $1 AND date >= $2`,
        [userId, monthStartStr]
      );

      currentMonthUsage = parseFloat(monthUsageResult.rows[0].monthly_usage);
    }

    res.json({
      success: true,
      usage,
      activeSubscription,
      currentMonthUsage,
      period: { startDate, endDate, days }
    });

  } catch (error) {
    console.error('Get current usage error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve current usage',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/usage/stats
 * @desc    Get usage statistics (Admin only)
 * @access  Private (Admin)
 */
router.get('/admin/stats', requireAdmin, async (req, res) => {
  try {
    const period = req.query.period || 'daily'; // daily, weekly, monthly
    
    let dateFormat, intervalPeriod;
    switch (period) {
      case 'weekly':
        dateFormat = 'YYYY-"W"WW';
        intervalPeriod = '8 weeks';
        break;
      case 'monthly':
        dateFormat = 'YYYY-MM';
        intervalPeriod = '12 months';
        break;
      default: // daily
        dateFormat = 'YYYY-MM-DD';
        intervalPeriod = '30 days';
    }

    const usageStatsResult = await query(`
      SELECT 
        TO_CHAR(date, '${dateFormat}') as period,
        COUNT(DISTINCT user_id) as active_users,
        SUM(data_used) as total_data_used,
        AVG(data_used) as average_data_used,
        SUM(session_duration) as total_session_duration
      FROM usage_logs
      WHERE date >= CURRENT_DATE - INTERVAL '${intervalPeriod}'
      GROUP BY TO_CHAR(date, '${dateFormat}')
      ORDER BY period DESC
    `);

    // Top users by data usage (current month)
    const topUsersResult = await query(`
      SELECT 
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        SUM(ul.data_used) as total_data_used,
        COUNT(ul.*) as session_count
      FROM users u
      JOIN usage_logs ul ON u.id = ul.user_id
      WHERE ul.date >= DATE_TRUNC('month', CURRENT_DATE)
      GROUP BY u.id, u.first_name, u.last_name, u.email
      ORDER BY total_data_used DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      period,
      usageStats: usageStatsResult.rows,
      topUsers: topUsersResult.rows
    });

  } catch (error) {
    console.error('Usage stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve usage statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
