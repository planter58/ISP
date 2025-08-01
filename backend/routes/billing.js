const express = require('express');
const { query } = require('../config/database');
const { requireAdmin, requireOwnershipOrAdmin } = require('../middleware/auth');
const PDFDocument = require('pdfkit');

const router = express.Router();

/**
 * Invoice model
 */
class Invoice {
  static async create(invoiceData) {
    const {
      userId,
      subscriptionId,
      invoiceNumber,
      amount,
      dueDate,
      billingPeriodStart,
      billingPeriodEnd,
      usageCharges = 0,
      planCharges,
      taxes = 0,
      totalAmount
    } = invoiceData;

    const result = await query(
      `INSERT INTO invoices 
       (user_id, subscription_id, invoice_number, amount, due_date, 
        billing_period_start, billing_period_end, usage_charges, 
        plan_charges, taxes, total_amount, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
       RETURNING *`,
      [userId, subscriptionId, invoiceNumber, amount, dueDate, 
       billingPeriodStart, billingPeriodEnd, usageCharges, 
       planCharges, taxes, totalAmount]
    );

    return result.rows[0];
  }

  static async findById(id) {
    const result = await query(
      `SELECT i.*, u.first_name, u.last_name, u.email, u.phone, u.address,
              s.plan_id, p.name as plan_name
       FROM invoices i
       JOIN users u ON i.user_id = u.id
       JOIN subscriptions s ON i.subscription_id = s.id
       JOIN plans p ON s.plan_id = p.id
       WHERE i.id = $1`,
      [id]
    );

    return result.rows[0] || null;
  }

  static async getUserInvoices(userId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const countResult = await query(
      'SELECT COUNT(*) FROM invoices WHERE user_id = $1',
      [userId]
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT i.*, p.name as plan_name
       FROM invoices i
       JOIN subscriptions s ON i.subscription_id = s.id
       JOIN plans p ON s.plan_id = p.id
       WHERE i.user_id = $1
       ORDER BY i.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    return {
      invoices: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  static async updateStatus(id, status, paidAt = null) {
    const result = await query(
      `UPDATE invoices 
       SET status = $1, paid_at = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [status, paidAt, id]
    );

    return result.rows[0];
  }

  static async generateInvoiceNumber() {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    
    const result = await query(
      `SELECT COUNT(*) as count 
       FROM invoices 
       WHERE invoice_number LIKE 'INV-${year}-${month}-%'`
    );
    
    const count = parseInt(result.rows[0].count) + 1;
    return `INV-${year}-${month}-${String(count).padStart(3, '0')}`;
  }
}

/**
 * @route   POST /api/billing/generate/:subscriptionId
 * @desc    Generate invoice for subscription (Admin only)
 * @access  Private (Admin)
 */
router.post('/generate/:subscriptionId', requireAdmin, async (req, res) => {
  try {
    const { subscriptionId } = req.params;

    // Get subscription details
    const subResult = await query(
      `SELECT s.*, u.id as user_id, u.first_name, u.last_name, u.email,
              p.name as plan_name, p.price, p.type, p.data_limit
       FROM subscriptions s
       JOIN users u ON s.user_id = u.id
       JOIN plans p ON s.plan_id = p.id
       WHERE s.id = $1`,
      [subscriptionId]
    );

    if (subResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    const subscription = subResult.rows[0];

    // Calculate billing period (current month)
    const now = new Date();
    const billingPeriodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const billingPeriodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const dueDate = new Date(billingPeriodEnd);
    dueDate.setDate(dueDate.getDate() + 7); // 7 days after period end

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
        [subscriptionId, 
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
    const invoiceNumber = await Invoice.generateInvoiceNumber();

    // Create invoice
    const invoice = await Invoice.create({
      userId: subscription.user_id,
      subscriptionId,
      invoiceNumber,
      amount: subtotal,
      dueDate: dueDate.toISOString().split('T')[0],
      billingPeriodStart: billingPeriodStart.toISOString().split('T')[0],
      billingPeriodEnd: billingPeriodEnd.toISOString().split('T')[0],
      usageCharges,
      planCharges,
      taxes,
      totalAmount
    });

    res.status(201).json({
      success: true,
      message: 'Invoice generated successfully',
      invoice
    });

  } catch (error) {
    console.error('Generate invoice error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate invoice',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/billing/invoices/user/:userId
 * @desc    Get user invoices
 * @access  Private (Admin or Owner)
 */
router.get('/invoices/user/:userId', requireOwnershipOrAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await Invoice.getUserInvoices(userId, page, limit);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('Get user invoices error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve invoices',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/billing/invoices/:id
 * @desc    Get invoice details
 * @access  Private (Admin or Owner)
 */
router.get('/invoices/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const invoice = await Invoice.findById(id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Invoice not found'
      });
    }

    // Check ownership or admin access
    if (req.user.role !== 'admin' && req.user.id !== invoice.user_id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      invoice
    });

  } catch (error) {
    console.error('Get invoice error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve invoice',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/billing/invoices/:id/pdf
 * @desc    Download invoice as PDF
 * @access  Private (Admin or Owner)
 */
router.get('/invoices/:id/pdf', async (req, res) => {
  try {
    const { id } = req.params;
    const invoice = await Invoice.findById(id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Invoice not found'
      });
    }

    // Check ownership or admin access
    if (req.user.role !== 'admin' && req.user.id !== invoice.user_id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Generate PDF
    const doc = new PDFDocument();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${invoice.invoice_number}.pdf"`);
    
    // Pipe PDF to response
    doc.pipe(res);

    // PDF content
    doc.fontSize(20).text('JAMII CONNECT ISP', 50, 50);
    doc.fontSize(16).text('INVOICE', 50, 80);
    
    doc.fontSize(12);
    doc.text(`Invoice Number: ${invoice.invoice_number}`, 50, 120);
    doc.text(`Date: ${new Date(invoice.created_at).toLocaleDateString()}`, 50, 140);
    doc.text(`Due Date: ${new Date(invoice.due_date).toLocaleDateString()}`, 50, 160);
    
    // Customer details
    doc.text('Bill To:', 50, 200);
    doc.text(`${invoice.first_name} ${invoice.last_name}`, 50, 220);
    doc.text(`${invoice.email}`, 50, 240);
    doc.text(`${invoice.phone}`, 50, 260);
    doc.text(`${invoice.address}`, 50, 280);
    
    // Billing period
    doc.text(`Billing Period: ${new Date(invoice.billing_period_start).toLocaleDateString()} - ${new Date(invoice.billing_period_end).toLocaleDateString()}`, 50, 320);
    
    // Line items
    doc.text('Description', 50, 360);
    doc.text('Amount', 450, 360);
    doc.text('_'.repeat(80), 50, 375);
    
    let yPos = 395;
    doc.text(`${invoice.plan_name} - Monthly Plan`, 50, yPos);
    doc.text(`KES ${parseFloat(invoice.plan_charges).toFixed(2)}`, 450, yPos);
    
    if (parseFloat(invoice.usage_charges) > 0) {
      yPos += 20;
      doc.text('Data Overage Charges', 50, yPos);
      doc.text(`KES ${parseFloat(invoice.usage_charges).toFixed(2)}`, 450, yPos);
    }
    
    yPos += 30;
    doc.text('_'.repeat(80), 50, yPos);
    
    yPos += 20;
    doc.text('Subtotal:', 350, yPos);
    doc.text(`KES ${parseFloat(invoice.amount).toFixed(2)}`, 450, yPos);
    
    yPos += 20;
    doc.text('VAT (16%):', 350, yPos);
    doc.text(`KES ${parseFloat(invoice.taxes).toFixed(2)}`, 450, yPos);
    
    yPos += 20;
    doc.fontSize(14).text('Total:', 350, yPos);
    doc.text(`KES ${parseFloat(invoice.total_amount).toFixed(2)}`, 450, yPos);
    
    // Payment instructions
    yPos += 60;
    doc.fontSize(12).text('Payment Instructions:', 50, yPos);
    yPos += 20;
    doc.text('Pay via M-Pesa to Till Number: 174379', 50, yPos);
    yPos += 15;
    doc.text('Reference: ' + invoice.invoice_number, 50, yPos);
    
    // Footer
    doc.text('Thank you for choosing Jamii Connect ISP!', 50, 700);
    
    doc.end();

  } catch (error) {
    console.error('Generate PDF error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate PDF',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   PUT /api/billing/invoices/:id/pay
 * @desc    Mark invoice as paid (Admin only)
 * @access  Private (Admin)
 */
router.put('/invoices/:id/pay', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const invoice = await Invoice.findById(id);
    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Invoice not found'
      });
    }

    const updatedInvoice = await Invoice.updateStatus(id, 'paid', new Date());

    res.json({
      success: true,
      message: 'Invoice marked as paid',
      invoice: updatedInvoice
    });

  } catch (error) {
    console.error('Mark invoice paid error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark invoice as paid',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/billing/overdue
 * @desc    Get overdue invoices (Admin only)
 * @access  Private (Admin)
 */
router.get('/overdue', requireAdmin, async (req, res) => {
  try {
    const result = await query(
      `SELECT i.*, u.first_name, u.last_name, u.email, u.phone
       FROM invoices i
       JOIN users u ON i.user_id = u.id
       WHERE i.status = 'pending' AND i.due_date < CURRENT_DATE
       ORDER BY i.due_date ASC`
    );

    res.json({
      success: true,
      overdueInvoices: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('Get overdue invoices error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve overdue invoices',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
