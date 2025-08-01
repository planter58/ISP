const { query } = require('../config/database');

/**
 * Internet plan model for managing different subscription packages
 */
class Plan {
  /**
   * Create a new internet plan
   * @param {Object} planData - Plan details
   * @returns {Promise<Object>} Created plan object
   */
  static async create(planData) {
    const {
      name,
      description,
      type, // 'prepaid' or 'postpaid'
      speed, // in Mbps
      dataLimit, // in GB, null for unlimited
      price, // monthly price in KES
      setupFee,
      isActive = true
    } = planData;

    const result = await query(
      `INSERT INTO plans 
       (name, description, type, speed, data_limit, price, setup_fee, is_active, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       RETURNING *`,
      [name, description, type, speed, dataLimit, price, setupFee, isActive]
    );

    return result.rows[0];
  }

  /**
   * Get all active plans
   * @returns {Promise<Array>} List of active plans
   */
  static async getAll() {
    const result = await query(
      'SELECT * FROM plans WHERE is_active = true ORDER BY price ASC'
    );
    return result.rows;
  }

  /**
   * Get plan by ID
   * @param {number} id - Plan ID
   * @returns {Promise<Object|null>} Plan object or null
   */
  static async findById(id) {
    const result = await query(
      'SELECT * FROM plans WHERE id = $1 AND is_active = true',
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Update plan details
   * @param {number} id - Plan ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated plan object
   */
  static async update(id, updateData) {
    const allowedFields = [
      'name', 'description', 'speed', 'data_limit', 
      'price', 'setup_fee', 'is_active'
    ];
    
    const updates = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updateData)) {
      if (allowedFields.includes(key) && value !== undefined) {
        updates.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updates.length === 0) {
      throw new Error('No valid fields to update');
    }

    updates.push(`updated_at = NOW()`);
    values.push(id);

    const result = await query(
      `UPDATE plans SET ${updates.join(', ')} 
       WHERE id = $${paramCount}
       RETURNING *`,
      values
    );

    return result.rows[0];
  }

  /**
   * Get plans by type
   * @param {string} type - Plan type ('prepaid' or 'postpaid')
   * @returns {Promise<Array>} List of plans
   */
  static async getByType(type) {
    const result = await query(
      'SELECT * FROM plans WHERE type = $1 AND is_active = true ORDER BY price ASC',
      [type]
    );
    return result.rows;
  }

  /**
   * Delete plan (soft delete)
   * @param {number} id - Plan ID
   * @returns {Promise<boolean>} Success status
   */
  static async delete(id) {
    const result = await query(
      'UPDATE plans SET is_active = false, updated_at = NOW() WHERE id = $1',
      [id]
    );
    return result.rowCount > 0;
  }

  /**
   * Get plan statistics
   * @returns {Promise<Object>} Plan statistics
   */
  static async getStats() {
    const result = await query(`
      SELECT 
        COUNT(*) as total_plans,
        COUNT(*) FILTER (WHERE type = 'prepaid') as prepaid_plans,
        COUNT(*) FILTER (WHERE type = 'postpaid') as postpaid_plans,
        AVG(price) as average_price,
        MIN(price) as min_price,
        MAX(price) as max_price
      FROM plans 
      WHERE is_active = true
    `);

    return result.rows[0];
  }
}

module.exports = Plan;
