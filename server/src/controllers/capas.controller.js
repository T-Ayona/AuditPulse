const db = require('../config/db');
const emailService = require('../services/email.service');
const notificationService = require('../services/notification.service');

const list = async (req, res, next) => {
  try {
    const { status, assigned_to, overdue } = req.query;
    let query = `SELECT c.*, f.title as finding_title, f.audit_id,
                        u1.name as created_by_name, u2.name as assigned_to_name, u2.email as assigned_to_email,
                        d.name as department_name, a.department_id
                 FROM capas c
                 LEFT JOIN findings f ON c.finding_id = f.id
                 LEFT JOIN audits a ON f.audit_id = a.id
                 LEFT JOIN departments d ON a.department_id = d.id
                 LEFT JOIN users u1 ON c.created_by = u1.id
                 LEFT JOIN users u2 ON c.assigned_to = u2.id
                 WHERE 1=1`;
    const params = [];

    if (req.user.role === 'manager') {
      params.push(req.user.department_id);
      query += ` AND a.department_id = $${params.length}`;
    } else if (req.user.role === 'employee') {
      params.push(req.user.id);
      query += ` AND c.assigned_to = $${params.length}`;
    }

    if (status) { params.push(status); query += ` AND c.status = $${params.length}`; }
    if (assigned_to) { params.push(assigned_to); query += ` AND c.assigned_to = $${params.length}`; }
    if (overdue === 'true') query += ` AND c.due_date < CURRENT_DATE AND c.status != 'closed'`;

    query += ' ORDER BY c.created_at DESC';
    const result = await db.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { finding_id, title, description, required_action, severity, assigned_to, due_date } = req.body;
    if (!title || !description || !required_action || !severity || !assigned_to || !due_date) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'All fields required' } });
    }

    const result = await db.query(
      `INSERT INTO capas (finding_id, title, description, required_action, severity, assigned_to, created_by, due_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [finding_id || null, title, description, required_action, severity, assigned_to, req.user.id, due_date]
    );
    const capa = result.rows[0];

    // Mark finding as capa_created
    if (finding_id) {
      await db.query(`UPDATE findings SET status = 'capa_created' WHERE id = $1`, [finding_id]);
    }

    // Get employee details
    const emp = await db.query('SELECT name, email FROM users WHERE id = $1', [assigned_to]);
    if (emp.rows[0]) {
      emailService.sendCapaAssigned(emp.rows[0].email, emp.rows[0].name, capa)
        .catch((e) => console.error('Email error:', e.message));
      try {
        await notificationService.create(assigned_to, 'capa_assigned', 'New CAPA Assigned to You',
          `You have been assigned: "${title}". Due: ${due_date}. Severity: ${severity.toUpperCase()}.`, capa.id, 'capa');
      } catch (e) { console.error('Notification error:', e.message); }
    }

    res.status(201).json({ success: true, data: capa });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT c.*, f.title as finding_title, f.description as finding_description, f.audit_id,
              a.title as audit_title, d.name as department_name, a.department_id,
              u1.name as created_by_name, u2.name as assigned_to_name, u2.email as assigned_to_email
       FROM capas c
       LEFT JOIN findings f ON c.finding_id = f.id
       LEFT JOIN audits a ON f.audit_id = a.id
       LEFT JOIN departments d ON a.department_id = d.id
       LEFT JOIN users u1 ON c.created_by = u1.id
       LEFT JOIN users u2 ON c.assigned_to = u2.id
       WHERE c.id = $1`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'CAPA not found' } });

    // Access check
    const capa = result.rows[0];
    if (req.user.role === 'employee' && capa.assigned_to !== req.user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Access denied' } });
    }

    const evidence = await db.query(
      'SELECT ce.*, u.name as uploaded_by_name FROM capa_evidence ce LEFT JOIN users u ON ce.uploaded_by = u.id WHERE ce.capa_id = $1 ORDER BY ce.uploaded_at DESC',
      [req.params.id]
    );

    res.json({ success: true, data: { ...capa, evidence: evidence.rows } });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const { title, description, required_action, severity, due_date } = req.body;
    const result = await db.query(
      `UPDATE capas SET title=COALESCE($1,title), description=COALESCE($2,description),
       required_action=COALESCE($3,required_action), severity=COALESCE($4,severity), due_date=COALESCE($5,due_date)
       WHERE id=$6 AND status='open' RETURNING *`,
      [title, description, required_action, severity, due_date, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'CAPA not found or not editable' } });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const uploadEvidence = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: { code: 'NO_FILE', message: 'No file uploaded' } });
    const { description } = req.body;
    const result = await db.query(
      `INSERT INTO capa_evidence (capa_id, file_name, file_path, file_type, description, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.params.id, req.file.originalname, req.file.path.replace(/\\/g, '/'), req.file.mimetype, description || null, req.user.id]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const submit = async (req, res, next) => {
  try {
    const capa = await db.query('SELECT * FROM capas WHERE id = $1 AND assigned_to = $2', [req.params.id, req.user.id]);
    if (!capa.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'CAPA not found or not assigned to you' } });

    const evidenceCount = await db.query('SELECT COUNT(*) FROM capa_evidence WHERE capa_id = $1', [req.params.id]);
    if (parseInt(evidenceCount.rows[0].count) === 0) {
      return res.status(422).json({ success: false, error: { code: 'BUSINESS_RULE', message: 'Please upload at least one evidence file before submitting' } });
    }

    const result = await db.query(
      `UPDATE capas SET status='pending_review', completed_at=NOW() WHERE id=$1 RETURNING *`,
      [req.params.id]
    );

    // Notify manager
    try {
      const mgr = await db.query(
        `SELECT u.email, u.name, u.id FROM capas c
         LEFT JOIN findings f ON c.finding_id = f.id
         LEFT JOIN audits a ON f.audit_id = a.id
         LEFT JOIN departments d ON a.department_id = d.id
         LEFT JOIN users u ON d.manager_id = u.id
         WHERE c.id = $1`, [req.params.id]
      );
      if (mgr.rows[0]?.email) {
        await emailService.sendEvidenceSubmitted(mgr.rows[0].email, mgr.rows[0].name, result.rows[0], req.user.name);
        await notificationService.create(mgr.rows[0].id, 'evidence_submitted', 'Evidence Submitted for Review',
          `${req.user.name} submitted evidence for CAPA: "${result.rows[0].title}". Please review.`, req.params.id, 'capa');
      }
    } catch (e) { console.error('Notify error:', e.message); }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const approve = async (req, res, next) => {
  try {
    const result = await db.query(
      `UPDATE capas SET status='closed', closed_at=NOW() WHERE id=$1 AND status='pending_review' RETURNING *`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'CAPA not found or not pending review' } });

    // Mark finding as closed
    if (result.rows[0].finding_id) {
      await db.query(`UPDATE findings SET status='closed' WHERE id=$1`, [result.rows[0].finding_id]);
    }

    try {
      const emp = await db.query('SELECT email, name FROM users WHERE id = $1', [result.rows[0].assigned_to]);
      if (emp.rows[0]) {
        await emailService.sendCapaApproved(emp.rows[0].email, emp.rows[0].name, result.rows[0]);
        await notificationService.create(result.rows[0].assigned_to, 'capa_approved', 'Corrective Action Approved ✓',
          `Your CAPA "${result.rows[0].title}" has been approved and closed.`, req.params.id, 'capa');
      }
    } catch (e) { console.error('Notify error:', e.message); }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const reject = async (req, res, next) => {
  try {
    const { comment } = req.body;
    if (!comment) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Rejection comment required' } });

    const result = await db.query(
      `UPDATE capas SET status='resubmit_required', rejection_comment=$1 WHERE id=$2 AND status='pending_review' RETURNING *`,
      [comment, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'CAPA not found or not pending review' } });

    try {
      const emp = await db.query('SELECT email, name FROM users WHERE id = $1', [result.rows[0].assigned_to]);
      if (emp.rows[0]) {
        await emailService.sendCapaRejected(emp.rows[0].email, emp.rows[0].name, result.rows[0], comment);
        await notificationService.create(result.rows[0].assigned_to, 'capa_rejected', 'Corrective Action Rejected — Please Resubmit',
          `Your CAPA "${result.rows[0].title}" was rejected. Reason: ${comment}`, req.params.id, 'capa');
      }
    } catch (e) { console.error('Notify error:', e.message); }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const myCapas = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT c.*, u.name as created_by_name FROM capas c
       LEFT JOIN users u ON c.created_by = u.id
       WHERE c.assigned_to = $1 ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update, uploadEvidence, submit, approve, reject, myCapas };
