const { query } = require('../config/database');
const bcrypt = require('bcryptjs');

/**
 * User model for handling customer and admin accounts
 */
class User {
  /**
   * Create a new user account
   * @param {Object} userData - User registration data
   * @returns {Promise<Object>} Created user object
   */
  static async create(userData) {
    const { 
      email, 
      password, 
      firstName, 
      lastName, 
      phone, 
      idNumber, 
      address, 
      role = 'customer' 
    } = userData;

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const result = await query(
      `INSERT INTO users 
       (email, password, first_name, last_name, phone, id_number, address, role, created_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) 
       RETURNING id, email, first_name, last_name, phone, role, created_at`,
      [email, hashedPassword, firstName, lastName, phone, idNumber, address, role]
    );

    return result.rows[0];
  }

  /**
   * Find user by email
   * @param {string} email - User email
   * @returns {Promise<Object|null>} User object or null
   */
    static async findByEmail(email) {
      console.log('🔍 Looking for email:', email);  // 👈 This now works
      const result = await query(
        'SELECT * FROM users WHERE LOWER(email) = LOWER($1) AND is_active = true',
        [email]
      );
      console.log("📥 DB result:", result.rows[0]);  // Add this
      return result.rows[0] || null;
    }

  /**
   * Find user by ID
   * @param {number} id - User ID
   * @returns {Promise<Object|null>} User object or null
   */
  static async findById(id) {
    const result = await query(
      `SELECT id, email, first_name, last_name, phone, id_number, 
              address, role, is_active, created_at, updated_at 
       FROM users WHERE id = $1 AND is_active = true`,
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Verify user password
   * @param {string} password - Plain text password
   * @param {string} hashedPassword - Hashed password from database
   * @returns {Promise<boolean>} Password match result
   */
   static async verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Update user profile
   * @param {number} id - User ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated user object
   */
  static async update(id, updateData) {
    const allowedFields = ['first_name', 'last_name', 'phone', 'address'];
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
      `UPDATE users SET ${updates.join(', ')} 
       WHERE id = $${paramCount} AND is_active = true
       RETURNING id, email, first_name, last_name, phone, address, role, updated_at`,
      values
    );

    return result.rows[0];
  }

  /**
   * Get all customers with pagination
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Paginated customer list
   */
  static async getCustomers(page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const countResult = await query(
      "SELECT COUNT(*) FROM users WHERE role = 'customer' AND is_active = true"
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT id, email, first_name, last_name, phone, address, created_at
       FROM users 
       WHERE role = 'customer' AND is_active = true
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    return {
      customers: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Deactivate user account
   * @param {number} id - User ID
   * @returns {Promise<boolean>} Success status
   */
  static async deactivate(id) {
    const result = await query(
      'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1',
      [id]
    );
    return result.rowCount > 0;
  }
}

module.exports = User;
