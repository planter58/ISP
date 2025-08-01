const express = require('express');
const User = require('../models/User');
const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const { query } = require('../config/database');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/customers
 * @desc    Get all customers with pagination (Admin only)
 * @access  Private (Admin)
 */
router.get('/', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await User.getCustomers(page, limit);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve customers',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/customers/:id
 * @desc    Get customer details (Admin only)
 * @access  Private (Admin)
 */
router.get('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user || user.role !== 'customer') {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Get customer's active subscription
    const activeSubscription = await Subscription.getActiveByUserId(id);

    // Get customer's subscription history
    const subscriptionHistory = await Subscription.getUserHistory(id, 1, 5);

    res.json({
      success: true,
      customer: user,
      activeSubscription,
      recentSubscriptions: subscriptionHistory.subscriptions
    });
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve customer',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   PUT /api/customers/:id
 * @desc    Update customer details (Admin only)
 * @access  Private (Admin)
 */
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, phone, address } = req.body;

    // Check if customer exists
    const user = await User.findById(id);
    if (!user || user.role !== 'customer') {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const updateData = {};
    if (firstName) updateData.first_name = firstName;
    if (lastName) updateData.last_name = lastName;
    if (phone) updateData.phone = phone;
    if (address) updateData.address = address;

    const updatedUser = await User.update(id, updateData);

    res.json({
      success: true,
      message: 'Customer updated successfully',
      customer: updatedUser
    });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update customer',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   DELETE /api/customers/:id
 * @desc    Deactivate customer account (Admin only)
 * @access  Private (Admin)
 */
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if customer exists
    const user = await User.findById(id);
    if (!user || user.role !== 'customer') {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const deactivated = await User.deactivate(id);

    if (deactivated) {
      res.json({
        success: true,
        message: 'Customer account deactivated successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to deactivate customer account'
      });
    }
  } catch (error) {
    console.error('Deactivate customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to deactivate customer account',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/customers/:id/usage
 * @desc    Get customer usage statistics (Admin only)
 * @access  Private (Admin)
 */
router.get('/:id/usage', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const days = parseInt(req.query.days) || 30;

    const result = await query(
      `SELECT 
         DATE(date) as usage_date,
         SUM(data_used) as total_data_used,
         SUM(session_duration) as total_session_duration,
         COUNT(*) as session_count
       FROM usage_logs 
       WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '${days} days'
       GROUP BY DATE(date)
       ORDER BY usage_date DESC`,
      [id]
    );

    const summaryResult = await query(
      `SELECT 
         SUM(data_used) as total_data_used,
         SUM(session_duration) as total_session_duration,
         COUNT(*) as total_sessions,
         AVG(data_used) as average_daily_usage
       FROM usage_logs 
       WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '${days} days'`,
      [id]
    );

    res.json({
      success: true,
      dailyUsage: result.rows,
      summary: summaryResult.rows[0]
    });
  } catch (error) {
    console.error('Get customer usage error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve customer usage',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
