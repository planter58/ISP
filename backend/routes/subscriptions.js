const express = require('express');
const { body, validationResult } = require('express-validator');
const Subscription = require('../models/Subscription');
const Plan = require('../models/Plan');
const { requireAdmin, requireOwnershipOrAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   POST /api/subscriptions
 * @desc    Create new subscription
 * @access  Private
 */
router.post('/', [
  body('planId')
    .isInt({ min: 1 })
    .withMessage('Valid plan ID is required'),
  body('months')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Months must be between 1 and 12')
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

    const { planId, months = 1 } = req.body;
    const userId = req.user.id;

    // Check if plan exists
    const plan = await Plan.findById(planId);
    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }

    // Check if user has an active subscription
    const activeSubscription = await Subscription.getActiveByUserId(userId);
    if (activeSubscription) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active subscription'
      });
    }

    // Calculate subscription dates
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + months);

    const subscription = await Subscription.create({
      userId,
      planId,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    });

    res.status(201).json({
      success: true,
      message: 'Subscription created successfully',
      subscription
    });
  } catch (error) {
    console.error('Create subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create subscription',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/subscriptions/user/:userId
 * @desc    Get user's subscription history
 * @access  Private (Admin or Owner)
 */
router.get('/user/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await Subscription.getUserHistory(userId, page, limit);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error('Get subscription history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve subscription history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/subscriptions/active
 * @desc    Get user's active subscription
 * @access  Private
 */
router.get('/active', async (req, res) => {
  try {
    const userId = req.user.id;
    const subscription = await Subscription.getActiveByUserId(userId);

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'No active subscription found'
      });
    }

    res.json({
      success: true,
      subscription
    });
  } catch (error) {
    console.error('Get active subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve active subscription',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   PUT /api/subscriptions/:id/status
 * @desc    Update subscription status (Admin only)
 * @access  Private (Admin)
 */
router.put('/:id/status', [
  requireAdmin,
  body('status')
    .isIn(['active', 'suspended', 'cancelled', 'expired'])
    .withMessage('Invalid status')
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

    const { id } = req.params;
    const { status } = req.body;

    // Check if subscription exists
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    const updatedSubscription = await Subscription.updateStatus(id, status);

    res.json({
      success: true,
      message: 'Subscription status updated successfully',
      subscription: updatedSubscription
    });
  } catch (error) {
    console.error('Update subscription status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update subscription status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   PUT /api/subscriptions/:id/extend
 * @desc    Extend subscription
 * @access  Private (Admin or Owner)
 */
router.put('/:id/extend', [
  body('months')
    .isInt({ min: 1, max: 12 })
    .withMessage('Months must be between 1 and 12')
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

    const { id } = req.params;
    const { months } = req.body;

    // Check if subscription exists
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    // Check ownership or admin access
    if (req.user.role !== 'admin' && req.user.id !== subscription.user_id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Calculate new end date
    const currentEndDate = new Date(subscription.end_date);
    const newEndDate = new Date(currentEndDate);
    newEndDate.setMonth(newEndDate.getMonth() + months);

    const updatedSubscription = await Subscription.extend(id, newEndDate);

    res.json({
      success: true,
      message: 'Subscription extended successfully',
      subscription: updatedSubscription
    });
  } catch (error) {
    console.error('Extend subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to extend subscription',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   DELETE /api/subscriptions/:id
 * @desc    Cancel subscription
 * @access  Private (Admin or Owner)
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if subscription exists
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    // Check ownership or admin access
    if (req.user.role !== 'admin' && req.user.id !== subscription.user_id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const cancelledSubscription = await Subscription.cancel(id);

    res.json({
      success: true,
      message: 'Subscription cancelled successfully',
      subscription: cancelledSubscription
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel subscription',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/subscriptions/expiring
 * @desc    Get expiring subscriptions (Admin only)
 * @access  Private (Admin)
 */
router.get('/admin/expiring', requireAdmin, async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const subscriptions = await Subscription.getExpiring(days);

    res.json({
      success: true,
      subscriptions,
      count: subscriptions.length
    });
  } catch (error) {
    console.error('Get expiring subscriptions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve expiring subscriptions',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/subscriptions/expired
 * @desc    Get expired subscriptions (Admin only)
 * @access  Private (Admin)
 */
router.get('/admin/expired', requireAdmin, async (req, res) => {
  try {
    const subscriptions = await Subscription.getExpired();

    res.json({
      success: true,
      subscriptions,
      count: subscriptions.length
    });
  } catch (error) {
    console.error('Get expired subscriptions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve expired subscriptions',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/subscriptions/stats
 * @desc    Get subscription statistics (Admin only)
 * @access  Private (Admin)
 */
router.get('/admin/stats', requireAdmin, async (req, res) => {
  try {
    const stats = await Subscription.getStats();

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Subscription stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve subscription statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
