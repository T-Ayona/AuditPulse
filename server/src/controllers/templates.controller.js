const db = require('../config/db');

const list = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT t.*, u.name as created_by_name FROM audit_templates t
       LEFT JOIN users u ON t.created_by = u.id ORDER BY t.created_at DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { name, audit_type, checklist_items } = req.body;
    if (!name || !audit_type || !checklist_items) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'name, audit_type, and checklist_items are required' } });
    }
    const result = await db.query(
      'INSERT INTO audit_templates (name, audit_type, checklist_items, created_by) VALUES ($1,$2,$3,$4) RETURNING *',
      [name, audit_type, JSON.stringify(checklist_items), req.user.id]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const result = await db.query('SELECT * FROM audit_templates WHERE id = $1', [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Template not found' } });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const { name, audit_type, checklist_items } = req.body;
    const result = await db.query(
      `UPDATE audit_templates SET name=COALESCE($1,name), audit_type=COALESCE($2,audit_type),
       checklist_items=COALESCE($3,checklist_items) WHERE id=$4 RETURNING *`,
      [name, audit_type, checklist_items ? JSON.stringify(checklist_items) : null, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Template not found' } });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const deactivate = async (req, res, next) => {
  try {
    await db.query('UPDATE audit_templates SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Template deactivated' });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update, deactivate };
