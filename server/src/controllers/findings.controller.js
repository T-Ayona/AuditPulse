const db = require('../config/db');
const geminiService = require('../services/gemini.service');
const notificationService = require('../services/notification.service');

const list = async (req, res, next) => {
  try {
    const { audit_id, severity, status, is_recurring } = req.query;
    let query = `SELECT f.*, a.title as audit_title, a.department_id,
                        d.name as department_name,
                        u.name as confirmed_by_name
                 FROM findings f
                 JOIN audits a ON f.audit_id = a.id
                 JOIN departments d ON a.department_id = d.id
                 LEFT JOIN users u ON f.confirmed_by = u.id
                 WHERE 1=1`;
    const params = [];

    if (req.user.role === 'auditor') { params.push(req.user.id); query += ` AND a.auditor_id = $${params.length}`; }
    else if (req.user.role === 'manager') { params.push(req.user.department_id); query += ` AND a.department_id = $${params.length}`; }
    else if (req.user.role === 'employee') { return res.json({ success: true, data: [] }); }

    if (audit_id) { params.push(audit_id); query += ` AND f.audit_id = $${params.length}`; }
    if (severity) { params.push(severity); query += ` AND f.severity = $${params.length}`; }
    if (status) { params.push(status); query += ` AND f.status = $${params.length}`; }
    if (is_recurring !== undefined) { params.push(is_recurring === 'true'); query += ` AND f.is_recurring = $${params.length}`; }

    query += ' ORDER BY f.created_at DESC';
    const result = await db.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { audit_id, title, description, severity } = req.body;
    if (!audit_id || !title || !description || !severity) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'audit_id, title, description, severity required' } });
    }
    const result = await db.query(
      `INSERT INTO findings (audit_id, title, description, severity, source) VALUES ($1,$2,$3,$4,'manual') RETURNING *`,
      [audit_id, title, description, severity]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT f.*, a.title as audit_title, d.name as department_name, u.name as confirmed_by_name
       FROM findings f JOIN audits a ON f.audit_id = a.id JOIN departments d ON a.department_id = d.id
       LEFT JOIN users u ON f.confirmed_by = u.id WHERE f.id = $1`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Finding not found' } });

    // Get associated CAPA if any
    const capa = await db.query('SELECT id, title, status, severity FROM capas WHERE finding_id = $1', [req.params.id]);
    res.json({ success: true, data: { ...result.rows[0], capa: capa.rows[0] || null } });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const { title, description, severity } = req.body;
    const result = await db.query(
      `UPDATE findings SET title=COALESCE($1,title), description=COALESCE($2,description),
       severity=COALESCE($3,severity) WHERE id=$4 RETURNING *`,
      [title, description, severity, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Finding not found' } });
    notificationService.create(
      req.user.id,
      'finding_updated',
      'Finding Updated',
      `Finding "${result.rows[0].title}" was updated.`,
      result.rows[0].audit_id,
      'audit'
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const confirm = async (req, res, next) => {
  try {
    const result = await db.query(
      `UPDATE findings SET confirmed_by=$1, confirmed_at=NOW(), status='open'
       WHERE id=$2 AND confirmed_by IS NULL RETURNING *`,
      [req.user.id, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Finding not found or already confirmed' } });

    // Background recurring check
    db.query('SELECT id, title, description FROM findings WHERE id != $1 ORDER BY created_at DESC LIMIT 50', [req.params.id])
      .then(historical => geminiService.checkRecurring(result.rows[0].title, result.rows[0].description, historical.rows))
      .then(recurResult => {
        if (recurResult.is_recurring) {
          db.query('UPDATE findings SET is_recurring = true WHERE id = $1', [req.params.id]).catch(() => {});
        }
      })
      .catch(() => {});

    notificationService.create(
      req.user.id,
      'finding_confirmed',
      'Finding Confirmed',
      `Finding "${result.rows[0].title}" has been confirmed.`,
      result.rows[0].audit_id,
      'audit'
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const deleteFinding = async (req, res, next) => {
  try {
    const result = await db.query(
      `DELETE FROM findings WHERE id=$1 AND source='ai_suggested' AND confirmed_by IS NULL RETURNING id`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Finding not found or cannot be deleted (already confirmed or manual)' } });
    res.json({ success: true, message: 'Finding deleted' });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update, confirm, deleteFinding };
