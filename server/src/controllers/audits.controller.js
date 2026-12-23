const db = require('../config/db');
const emailService = require('../services/email.service');
const notificationService = require('../services/notification.service');
const { extractText, isImage } = require('../utils/fileParser');
const path = require('path');
const fs = require('fs');

const list = async (req, res, next) => {
  try {
    const { status, department_id } = req.query;
    let query = `SELECT a.*, d.name as department_name, u.name as auditor_name,
                        COUNT(DISTINCT f.id) as finding_count,
                        COUNT(DISTINCT ad.id) as document_count
                 FROM audits a
                 JOIN departments d ON a.department_id = d.id
                 JOIN users u ON a.auditor_id = u.id
                 LEFT JOIN findings f ON f.audit_id = a.id
                 LEFT JOIN audit_documents ad ON ad.audit_id = a.id
                 WHERE 1=1`;
    const params = [];

    if (req.user.role === 'auditor') {
      params.push(req.user.id);
      query += ` AND a.auditor_id = $${params.length}`;
    } else if (req.user.role === 'manager') {
      params.push(req.user.department_id);
      query += ` AND a.department_id = $${params.length}`;
    } else if (req.user.role === 'employee') {
      return res.json({ success: true, data: [] });
    }

    if (status) { params.push(status); query += ` AND a.status = $${params.length}`; }
    if (department_id && req.user.role === 'admin') { params.push(department_id); query += ` AND a.department_id = $${params.length}`; }

    query += ` GROUP BY a.id, d.name, u.name ORDER BY a.created_at DESC`;
    const result = await db.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { title, department_id, template_id, audit_date, notes } = req.body;
    if (!title || !department_id || !audit_date) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'title, department_id, and audit_date are required' } });
    }
    const result = await db.query(
      `INSERT INTO audits (title, department_id, template_id, auditor_id, audit_date, notes, status)
       VALUES ($1,$2,$3,$4,$5,$6,'draft') RETURNING *`,
      [title, department_id, template_id || null, req.user.id, audit_date, notes || null]
    );
    notificationService.create(
      req.user.id,
      'audit_created',
      'Audit Created',
      `Audit "${title}" has been created.`,
      result.rows[0].id,
      'audit'
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const auditResult = await db.query(
      `SELECT a.*, d.name as department_name, u.name as auditor_name, t.name as template_name,
              t.checklist_items
       FROM audits a
       JOIN departments d ON a.department_id = d.id
       JOIN users u ON a.auditor_id = u.id
       LEFT JOIN audit_templates t ON a.template_id = t.id
       WHERE a.id = $1`,
      [req.params.id]
    );
    if (!auditResult.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Audit not found' } });

    const docs = await db.query('SELECT * FROM audit_documents WHERE audit_id = $1 ORDER BY uploaded_at DESC', [req.params.id]);
    const findings = await db.query(
      `SELECT f.*, u.name as confirmed_by_name FROM findings f
       LEFT JOIN users u ON f.confirmed_by = u.id
       WHERE f.audit_id = $1 ORDER BY f.created_at DESC`,
      [req.params.id]
    );
    const checklist = await db.query('SELECT * FROM audit_checklist_responses WHERE audit_id = $1', [req.params.id]);

    res.json({
      success: true,
      data: {
        ...auditResult.rows[0],
        documents: docs.rows,
        findings: findings.rows,
        checklist_responses: checklist.rows,
      }
    });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const { title, audit_date, notes, template_id } = req.body;
    const result = await db.query(
      `UPDATE audits SET title=COALESCE($1,title), audit_date=COALESCE($2,audit_date),
       notes=COALESCE($3,notes), template_id=COALESCE($4,template_id)
       WHERE id=$5 AND (auditor_id=$6 OR $7='admin') RETURNING *`,
      [title, audit_date, notes, template_id, req.params.id, req.user.id, req.user.role]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Audit not found or not authorized' } });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const complete = async (req, res, next) => {
  try {
    const findingCount = await db.query(
      `SELECT COUNT(*) FROM findings WHERE audit_id = $1 AND status != 'open' OR (audit_id = $1 AND confirmed_by IS NOT NULL)`,
      [req.params.id]
    );
    const total = await db.query('SELECT COUNT(*) FROM findings WHERE audit_id = $1', [req.params.id]);

    if (parseInt(total.rows[0].count) === 0) {
      return res.status(422).json({ success: false, error: { code: 'BUSINESS_RULE', message: 'Cannot complete audit with zero findings' } });
    }

    const audit = await db.query(
      `UPDATE audits SET status = $1 WHERE id = $2 AND (auditor_id = $3 OR $4 = 'admin')
       RETURNING *, (SELECT name FROM departments WHERE id = department_id) as dept_name`,
      ['completed', req.params.id, req.user.id, req.user.role]
    );
    if (!audit.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Audit not found or not authorized' } });

    // Notify department manager
    try {
      const mgr = await db.query(
        'SELECT u.id, u.email, u.name FROM users u JOIN departments d ON d.manager_id = u.id WHERE d.id = $1',
        [audit.rows[0].department_id]
      );
      if (mgr.rows[0]) {
        await emailService.sendAuditCompleted(mgr.rows[0].email, mgr.rows[0].name, audit.rows[0]);
        await notificationService.create(mgr.rows[0].id, 'audit_completed', 'Audit Completed — Findings Ready',
          `Audit "${audit.rows[0].title}" has been completed. ${total.rows[0].count} finding(s) require your attention.`, audit.rows[0].id, 'audit');
      }
    } catch (e) { console.error('Notify error:', e.message); }

    res.json({ success: true, data: audit.rows[0] });
  } catch (err) { next(err); }
};

const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: { code: 'NO_FILE', message: 'No file uploaded' } });
    const audit_id = req.params.id;

    const auditCheck = await db.query('SELECT id FROM audits WHERE id = $1', [audit_id]);
    if (!auditCheck.rows[0]) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Audit not found' } });
    }

    const filePath = req.file.path.replace(/\\/g, '/');

    // Pre-extract text so scanning is fast & previewable
    let textContent = null;
    if (!isImage(req.file.mimetype, filePath)) {
      textContent = await extractText(filePath, req.file.mimetype);
    }

    const result = await db.query(
      `INSERT INTO audit_documents (audit_id, file_name, file_path, file_type, file_size_bytes, text_content, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [audit_id, req.file.originalname, filePath, req.file.mimetype, req.file.size, textContent, req.user.id]
    );
    // Update audit status to in_progress if draft
    await db.query(`UPDATE audits SET status = 'in_progress' WHERE id = $1 AND status = 'draft'`, [audit_id]);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const deleteDocument = async (req, res, next) => {
  try {
    const doc = await db.query('SELECT * FROM audit_documents WHERE id = $1 AND audit_id = $2', [req.params.docId, req.params.id]);
    if (!doc.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Document not found' } });
    // Delete file from disk
    try { if (fs.existsSync(doc.rows[0].file_path)) fs.unlinkSync(doc.rows[0].file_path); } catch (e) {}
    await db.query('DELETE FROM audit_documents WHERE id = $1', [req.params.docId]);
    res.json({ success: true, message: 'Document deleted' });
  } catch (err) { next(err); }
};

const submitChecklist = async (req, res, next) => {
  try {
    const { responses } = req.body; // array of { checklist_item_id, response, comment }
    if (!responses || !Array.isArray(responses)) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'responses array is required' } });
    }
    // Delete existing responses for this audit
    await db.query('DELETE FROM audit_checklist_responses WHERE audit_id = $1', [req.params.id]);
    for (const r of responses) {
      await db.query(
        'INSERT INTO audit_checklist_responses (audit_id, checklist_item_id, response, comment) VALUES ($1,$2,$3,$4)',
        [req.params.id, r.checklist_item_id, r.response, r.comment || null]
      );
    }
    res.json({ success: true, message: 'Checklist responses saved' });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update, complete, uploadDocument, deleteDocument, submitChecklist };
