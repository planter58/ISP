const { query } = require('../config/database');

/**
 * Subscription model for managing customer plan subscriptions
 */
class Subscription {
  /**
   * Create a new subscription
   * @param {Object} subscriptionData - Subscription details
   * @returns {Promise<Object>} Created subscription object
   */
  static async create(subscriptionData) {
    const {
      userId,
      planId,
      startDate,
      endDate,
      status = 'active',
      autoRenew = true
    } = subscriptionData;

    const result = await query(
      `INSERT INTO subscriptions 
       (user_id, plan_id, start_date, end_date, status, auto_renew, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING *`,
      [userId, planId, startDate, endDate, status, autoRenew]
    );

    return result.rows[0];
  }

  /**
   * Get user's active subscription
   * @param {number} userId - User ID
   * @returns {Promise<Object|null>} Active subscription or null
   */
  static async getActiveByUserId(userId) {
    const result = await query(
      `SELECT s.*, p.name as plan_name, p.type, p.speed, p.data_limit, p.price
       FROM subscriptions s
       JOIN plans p ON s.plan_id = p.id
       WHERE s.user_id = $1 AND s.status = 'active' AND s.end_date > NOW()
       ORDER BY s.created_at DESC
       LIMIT 1`,
      [userId]
    );

    return result.rows[0] || null;
  }

  /**
   * Get subscription by ID
   * @param {number} id - Subscription ID
   * @returns {Promise<Object|null>} Subscription object or null
   */
  static async findById(id) {
    const result = await query(
      `SELECT s.*, p.name as plan_name, p.type, p.speed, p.data_limit, p.price,
              u.first_name, u.last_name, u.email
       FROM subscriptions s
       JOIN plans p ON s.plan_id = p.id
       JOIN users u ON s.user_id = u.id
       WHERE s.id = $1`,
      [id]
    );

    return result.rows[0] || null;
  }

  /**
   * Get user's subscription history
   * @param {number} userId - User ID
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Paginated subscription history
   */
  static async getUserHistory(userId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const countResult = await query(
      'SELECT COUNT(*) FROM subscriptions WHERE user_id = $1',
      [userId]
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT s.*, p.name as plan_name, p.type, p.speed, p.price
       FROM subscriptions s
       JOIN plans p ON s.plan_id = p.id
       WHERE s.user_id = $1
       ORDER BY s.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    return {
      subscriptions: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Update subscription status
   * @param {number} id - Subscription ID
   * @param {string} status - New status
   * @returns {Promise<Object>} Updated subscription
   */
  static async updateStatus(id, status) {
    const result = await query(
      `UPDATE subscriptions 
       SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    return result.rows[0];
  }

  /**
   * Extend subscription
   * @param {number} id - Subscription ID
   * @param {Date} newEndDate - New end date
   * @returns {Promise<Object>} Updated subscription
   */
  static async extend(id, newEndDate) {
    const result = await query(
      `UPDATE subscriptions 
       SET end_date = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [newEndDate, id]
    );

    return result.rows[0];
  }

  /**
   * Get expiring subscriptions
   * @param {number} days - Days ahead to check
   * @returns {Promise<Array>} List of expiring subscriptions
   */
  static async getExpiring(days = 7) {
    const result = await query(
      `SELECT s.*, p.name as plan_name, p.price,
              u.first_name, u.last_name, u.email, u.phone
       FROM subscriptions s
       JOIN plans p ON s.plan_id = p.id
       JOIN users u ON s.user_id = u.id
       WHERE s.status = 'active' 
       AND s.end_date <= NOW() + INTERVAL '${days} days'
       AND s.end_date > NOW()
       ORDER BY s.end_date ASC`
    );

    return result.rows;
  }

  /**
   * Get expired subscriptions
   * @returns {Promise<Array>} List of expired subscriptions
   */
  static async getExpired() {
    const result = await query(
      `SELECT s.*, p.name as plan_name, p.price,
              u.first_name, u.last_name, u.email, u.phone
       FROM subscriptions s
       JOIN plans p ON s.plan_id = p.id
       JOIN users u ON s.user_id = u.id
       WHERE s.status = 'active' AND s.end_date <= NOW()
       ORDER BY s.end_date ASC`
    );

    return result.rows;
  }

  /**
   * Get subscription statistics
   * @returns {Promise<Object>} Subscription statistics
   */
  static async getStats() {
    const result = await query(`
      SELECT 
        COUNT(*) as total_subscriptions,
        COUNT(*) FILTER (WHERE status = 'active') as active_subscriptions,
        COUNT(*) FILTER (WHERE status = 'suspended') as suspended_subscriptions,
        COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled_subscriptions,
        COUNT(*) FILTER (WHERE end_date <= NOW() AND status = 'active') as expired_subscriptions
      FROM subscriptions
    `);

    return result.rows[0];
  }

  /**
   * Cancel subscription
   * @param {number} id - Subscription ID
   * @returns {Promise<Object>} Updated subscription
   */
  static async cancel(id) {
    const result = await query(
      `UPDATE subscriptions 
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    return result.rows[0];
  }
}

module.exports = Subscription;
