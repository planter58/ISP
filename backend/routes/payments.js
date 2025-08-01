const express = require('express');
const { body, validationResult } = require('express-validator');
const mpesaService = require('../services/mpesaService');
const { query } = require('../config/database');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * Payment model for database operations
 */
class Payment {
  static async create(paymentData) {
    const {
      userId,
      subscriptionId,
      amount,
      method,
      status,
      transactionRef,
      checkoutRequestId
    } = paymentData;

    const result = await query(
      `INSERT INTO payments 
       (user_id, subscription_id, amount, method, status, transaction_ref, checkout_request_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING *`,
      [userId, subscriptionId, amount, method, status, transactionRef, checkoutRequestId]
    );

    return result.rows[0];
  }

  static async updateByCheckoutId(checkoutRequestId, updateData) {
    const { status, mpesaReceiptNumber, transactionDate } = updateData;
    
    const result = await query(
      `UPDATE payments 
       SET status = $1, mpesa_receipt_number = $2, transaction_date = $3, updated_at = NOW()
       WHERE checkout_request_id = $4
       RETURNING *`,
      [status, mpesaReceiptNumber, transactionDate, checkoutRequestId]
    );

    return result.rows[0];
  }

  static async findByCheckoutId(checkoutRequestId) {
    const result = await query(
      'SELECT * FROM payments WHERE checkout_request_id = $1',
      [checkoutRequestId]
    );
    return result.rows[0] || null;
  }

  static async getUserPayments(userId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const countResult = await query(
      'SELECT COUNT(*) FROM payments WHERE user_id = $1',
      [userId]
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT p.*, s.plan_id, pl.name as plan_name
       FROM payments p
       LEFT JOIN subscriptions s ON p.subscription_id = s.id
       LEFT JOIN plans pl ON s.plan_id = pl.id
       WHERE p.user_id = $1
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    return {
      payments: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }
}

/**
 * @route   POST /api/payments/mpesa/initiate
 * @desc    Initiate M-Pesa STK Push payment
 * @access  Private
 */
router.post('/mpesa/initiate', [
  body('phoneNumber')
    .custom(value => mpesaService.isValidPhoneNumber(value))
    .withMessage('Invalid phone number format'),
  body('amount')
    .isNumeric()
    .isFloat({ min: 1 })
    .withMessage('Amount must be a positive number'),
  body('subscriptionId')
    .optional()
    .isInt()
    .withMessage('Subscription ID must be an integer'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Description must be less than 50 characters')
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

    const { phoneNumber, amount, subscriptionId, description } = req.body;
    const userId = req.user.id;

    // Create payment record
    const payment = await Payment.create({
      userId,
      subscriptionId: subscriptionId || null,
      amount: mpesaService.formatAmount(amount),
      method: 'mpesa',
      status: 'pending',
      transactionRef: `PAY-${Date.now()}-${userId}`
    });

    // Initiate STK Push
    const stkResponse = await mpesaService.initiateSTKPush({
      phoneNumber,
      amount: mpesaService.formatAmount(amount),
      accountReference: payment.transaction_ref,
      transactionDesc: description || 'ISP Service Payment'
    });

    if (stkResponse.success) {
      // Update payment with checkout request ID
      await query(
        'UPDATE payments SET checkout_request_id = $1 WHERE id = $2',
        [stkResponse.checkoutRequestId, payment.id]
      );

      res.json({
        success: true,
        message: 'Payment initiated successfully',
        paymentId: payment.id,
        checkoutRequestId: stkResponse.checkoutRequestId
      });
    } else {
      // Update payment status to failed
      await query(
        'UPDATE payments SET status = $1 WHERE id = $2',
        ['failed', payment.id]
      );

      res.status(400).json({
        success: false,
        message: 'Failed to initiate payment',
        error: stkResponse.error
      });
    }

  } catch (error) {
    console.error('Payment initiation error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment initiation failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   POST /api/payments/mpesa/callback
 * @desc    Handle M-Pesa payment callback
 * @access  Public (M-Pesa callback)
 */
router.post('/mpesa/callback', async (req, res) => {
  try {
    console.log('M-Pesa callback received:', JSON.stringify(req.body, null, 2));

    const callbackData = mpesaService.processCallback(req.body);
    
    // Find payment by checkout request ID
    const payment = await Payment.findByCheckoutId(callbackData.checkoutRequestId);
    
    if (!payment) {
      console.error('Payment not found for checkout request:', callbackData.checkoutRequestId);
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Update payment based on result code
    if (callbackData.resultCode === 0) {
      // Payment successful
      await Payment.updateByCheckoutId(callbackData.checkoutRequestId, {
        status: 'completed',
        mpesaReceiptNumber: callbackData.paymentDetails.mpesaReceiptNumber,
        transactionDate: callbackData.paymentDetails.transactionDate
      });

      // If this is a subscription payment, extend the subscription
      if (payment.subscription_id) {
        // TODO: Implement subscription extension logic
        console.log('Extending subscription:', payment.subscription_id);
      }

      console.log('Payment completed successfully:', callbackData.paymentDetails.mpesaReceiptNumber);
    } else {
      // Payment failed
      await Payment.updateByCheckoutId(callbackData.checkoutRequestId, {
        status: 'failed'
      });

      console.log('Payment failed:', callbackData.resultDesc);
    }

    // Always respond with success to M-Pesa
    res.json({ ResultCode: 0, ResultDesc: 'Success' });

  } catch (error) {
    console.error('Callback processing error:', error);
    res.status(500).json({ 
      ResultCode: 1, 
      ResultDesc: 'Internal server error' 
    });
  }
});

/**
 * @route   GET /api/payments/status/:checkoutRequestId
 * @desc    Check payment status
 * @access  Private
 */
router.get('/status/:checkoutRequestId', async (req, res) => {
  try {
    const { checkoutRequestId } = req.params;

    // Query M-Pesa API for status
    const statusResponse = await mpesaService.querySTKPush(checkoutRequestId);
    
    // Also get local payment record
    const payment = await Payment.findByCheckoutId(checkoutRequestId);

    res.json({
      success: true,
      localStatus: payment ? payment.status : 'not_found',
      mpesaStatus: statusResponse.data,
      payment
    });

  } catch (error) {
    console.error('Payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check payment status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/payments/user/:userId
 * @desc    Get user payment history
 * @access  Private (Admin or Owner)
 */
router.get('/user/:userId', require('../middleware/auth').requireOwnershipOrAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await Payment.getUserPayments(userId, page, limit);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve payments',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/payments/stats
 * @desc    Get payment statistics
 * @access  Private (Admin only)
 */
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        COUNT(*) as total_payments,
        COUNT(*) FILTER (WHERE status = 'completed') as successful_payments,
        COUNT(*) FILTER (WHERE status = 'pending') as pending_payments,
        COUNT(*) FILTER (WHERE status = 'failed') as failed_payments,
        COALESCE(SUM(amount) FILTER (WHERE status = 'completed'), 0) as total_revenue,
        COALESCE(AVG(amount) FILTER (WHERE status = 'completed'), 0) as average_payment
      FROM payments
      WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
    `);

    res.json({
      success: true,
      stats: result.rows[0]
    });

  } catch (error) {
    console.error('Payment stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve payment statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
