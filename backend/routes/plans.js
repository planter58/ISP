const express = require('express');
const { body, validationResult } = require('express-validator');
const Plan = require('../models/Plan');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/plans
 * @desc    Get all active plans
 * @access  Private
 */
router.get('/', async (req, res) => {
  try {
    const type = req.query.type; // Optional filter by type
    
    let plans;
    if (type && ['prepaid', 'postpaid'].includes(type)) {
      plans = await Plan.getByType(type);
    } else {
      plans = await Plan.getAll();
    }

    res.json({
      success: true,
      plans
    });
  } catch (error) {
    console.error('Get plans error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve plans',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/plans/:id
 * @desc    Get plan by ID
 * @access  Private
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const plan = await Plan.findById(id);

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }

    res.json({
      success: true,
      plan
    });
  } catch (error) {
    console.error('Get plan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve plan',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   POST /api/plans
 * @desc    Create new plan (Admin only)
 * @access  Private (Admin)
 */
router.post('/', [
  requireAdmin,
  body('name')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Plan name must be 3-100 characters long'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must be less than 500 characters'),
  body('type')
    .isIn(['prepaid', 'postpaid'])
    .withMessage('Type must be either prepaid or postpaid'),
  body('speed')
    .isInt({ min: 1 })
    .withMessage('Speed must be a positive integer (Mbps)'),
  body('dataLimit')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Data limit must be a positive integer (GB)'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('setupFee')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Setup fee must be a positive number')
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

    const plan = await Plan.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Plan created successfully',
      plan
    });
  } catch (error) {
    console.error('Create plan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create plan',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   PUT /api/plans/:id
 * @desc    Update plan (Admin only)
 * @access  Private (Admin)
 */
router.put('/:id', [
  requireAdmin,
  body('name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Plan name must be 3-100 characters long'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must be less than 500 characters'),
  body('speed')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Speed must be a positive integer (Mbps)'),
  body('dataLimit')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Data limit must be a positive integer (GB)'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('setupFee')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Setup fee must be a positive number'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean')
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
    
    // Check if plan exists
    const existingPlan = await Plan.findById(id);
    if (!existingPlan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }

    const updatedPlan = await Plan.update(id, req.body);

    res.json({
      success: true,
      message: 'Plan updated successfully',
      plan: updatedPlan
    });
  } catch (error) {
    console.error('Update plan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update plan',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   DELETE /api/plans/:id
 * @desc    Delete plan (Admin only)
 * @access  Private (Admin)
 */
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if plan exists
    const existingPlan = await Plan.findById(id);
    if (!existingPlan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }

    const deleted = await Plan.delete(id);

    if (deleted) {
      res.json({
        success: true,
        message: 'Plan deleted successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to delete plan'
      });
    }
  } catch (error) {
    console.error('Delete plan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete plan',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/plans/stats
 * @desc    Get plan statistics (Admin only)
 * @access  Private (Admin)
 */
router.get('/admin/stats', requireAdmin, async (req, res) => {
  try {
    const stats = await Plan.getStats();

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Plan stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve plan statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
