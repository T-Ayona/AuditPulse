const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const emailService = require('../services/email.service');

const listUsers = async (req, res, next) => {
  try {
    const { role, department_id, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let query = `SELECT u.id, u.name, u.email, u.role, u.department_id, u.is_active, u.created_at, d.name as department_name
                 FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE 1=1`;
    const params = [];
    if (role) { params.push(role); query += ` AND u.role = $${params.length}`; }
    if (department_id) { params.push(department_id); query += ` AND u.department_id = $${params.length}`; }
    params.push(limit, offset);
    query += ` ORDER BY u.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;
    const result = await db.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const createUser = async (req, res, next) => {
  try {
    const { name, email, role, department_id } = req.body;
    if (!name || !email || !role) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Name, email, and role are required' } });
    }
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Email already exists' } });
    }
    const tempPassword = uuidv4().replace(/-/g, '').substring(0, 6) + 'Aa1!';
    const hash = await bcrypt.hash(tempPassword, 12);
    const result = await db.query(
      `INSERT INTO users (name, email, password_hash, role, department_id, force_password_change)
       VALUES ($1,$2,$3,$4,$5,true) RETURNING id, name, email, role, department_id, is_active, created_at`,
      [name, email.toLowerCase(), hash, role, department_id || null]
    );
    try {
      await emailService.sendAccountCreated(email, name, tempPassword);
    } catch (emailErr) {
      console.error('Email failed:', emailErr.message);
    }
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const getUser = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.name, u.email, u.role, u.department_id, u.is_active, u.created_at, d.name as department_name
       FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE u.id = $1`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, department_id } = req.body;
    const result = await db.query(
      `UPDATE users SET name=COALESCE($1,name), email=COALESCE($2,email), role=COALESCE($3::user_role,role), department_id=COALESCE($4,department_id)
       WHERE id=$5 RETURNING id, name, email, role, department_id, is_active`,
      [name, email?.toLowerCase(), role, department_id, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const deactivateUser = async (req, res, next) => {
  try {
    await db.query('UPDATE users SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) { next(err); }
};

const reactivateUser = async (req, res, next) => {
  try {
    await db.query('UPDATE users SET is_active = true WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'User reactivated' });
  } catch (err) { next(err); }
};

module.exports = { listUsers, createUser, getUser, updateUser, deactivateUser, reactivateUser };
