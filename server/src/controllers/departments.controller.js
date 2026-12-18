const db = require('../config/db');

const list = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT d.*, u.name as manager_name,
              COUNT(DISTINCT us.id) as user_count
       FROM departments d
       LEFT JOIN users u ON d.manager_id = u.id
       LEFT JOIN users us ON us.department_id = d.id AND us.is_active = true
       GROUP BY d.id, u.name ORDER BY d.name`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { name, description, manager_id } = req.body;
    if (!name) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Name is required' } });
    const result = await db.query(
      'INSERT INTO departments (name, description, manager_id) VALUES ($1,$2,$3) RETURNING *',
      [name, description || null, manager_id || null]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT d.*, u.name as manager_name FROM departments d LEFT JOIN users u ON d.manager_id = u.id WHERE d.id = $1`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Department not found' } });
    const users = await db.query(
      'SELECT id, name, email, role FROM users WHERE department_id = $1 AND is_active = true ORDER BY name',
      [req.params.id]
    );
    res.json({ success: true, data: { ...result.rows[0], users: users.rows } });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const { name, description, manager_id } = req.body;
    const result = await db.query(
      'UPDATE departments SET name=COALESCE($1,name), description=COALESCE($2,description), manager_id=COALESCE($3,manager_id) WHERE id=$4 RETURNING *',
      [name, description, manager_id, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Department not found' } });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update };
