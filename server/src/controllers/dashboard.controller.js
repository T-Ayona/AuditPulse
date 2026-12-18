const db = require('../config/db');

const stats = async (req, res, next) => {
  try {
    let deptFilter = '';
    const params = [];

    if (req.user.role === 'manager') {
      params.push(req.user.department_id);
      deptFilter = `AND a.department_id = $${params.length}`;
    } else if (req.user.role === 'auditor') {
      params.push(req.user.id);
      deptFilter = `AND a.auditor_id = $${params.length}`;
    }

    const [totalAudits, openFindings, criticalFindings, openCapas, overdueCapas, closedThisMonth] = await Promise.all([
      db.query(`SELECT COUNT(*) FROM audits a WHERE 1=1 ${deptFilter}`, params),
      db.query(`SELECT COUNT(*) FROM findings f JOIN audits a ON f.audit_id = a.id WHERE f.status = 'open' ${deptFilter}`, params),
      db.query(`SELECT COUNT(*) FROM findings f JOIN audits a ON f.audit_id = a.id WHERE f.severity = 'critical' AND f.status = 'open' ${deptFilter}`, params),
      db.query(`SELECT COUNT(*) FROM capas c LEFT JOIN findings f ON c.finding_id = f.id LEFT JOIN audits a ON f.audit_id = a.id WHERE c.status != 'closed' ${deptFilter}`, params),
      db.query(`SELECT COUNT(*) FROM capas c LEFT JOIN findings f ON c.finding_id = f.id LEFT JOIN audits a ON f.audit_id = a.id WHERE c.due_date < CURRENT_DATE AND c.status != 'closed' ${deptFilter}`, params),
      db.query(`SELECT COUNT(*) FROM capas c LEFT JOIN findings f ON c.finding_id = f.id LEFT JOIN audits a ON f.audit_id = a.id WHERE c.status = 'closed' AND c.closed_at >= date_trunc('month', CURRENT_DATE) ${deptFilter}`, params),
    ]);

    if (req.user.role === 'employee') {
      const [myOpen, myOverdue, myPending, myClosed] = await Promise.all([
        db.query(`SELECT COUNT(*) FROM capas WHERE assigned_to=$1 AND status='open'`, [req.user.id]),
        db.query(`SELECT COUNT(*) FROM capas WHERE assigned_to=$1 AND due_date < CURRENT_DATE AND status!='closed'`, [req.user.id]),
        db.query(`SELECT COUNT(*) FROM capas WHERE assigned_to=$1 AND status='pending_review'`, [req.user.id]),
        db.query(`SELECT COUNT(*) FROM capas WHERE assigned_to=$1 AND status='closed'`, [req.user.id]),
      ]);
      return res.json({
        success: true,
        data: {
          my_open_capas: parseInt(myOpen.rows[0].count),
          my_overdue_capas: parseInt(myOverdue.rows[0].count),
          my_pending_capas: parseInt(myPending.rows[0].count),
          my_closed_capas: parseInt(myClosed.rows[0].count),
        }
      });
    }

    res.json({
      success: true,
      data: {
        total_audits: parseInt(totalAudits.rows[0].count),
        open_findings: parseInt(openFindings.rows[0].count),
        critical_findings: parseInt(criticalFindings.rows[0].count),
        open_capas: parseInt(openCapas.rows[0].count),
        overdue_capas: parseInt(overdueCapas.rows[0].count),
        closed_this_month: parseInt(closedThisMonth.rows[0].count),
      }
    });
  } catch (err) { next(err); }
};

const findingsByDept = async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT d.name as department, COUNT(f.id) as count,
             COUNT(CASE WHEN f.severity='critical' THEN 1 END) as critical,
             COUNT(CASE WHEN f.severity='major' THEN 1 END) as major,
             COUNT(CASE WHEN f.severity='minor' THEN 1 END) as minor,
             COUNT(CASE WHEN f.severity='observation' THEN 1 END) as observation
      FROM departments d
      LEFT JOIN audits a ON a.department_id = d.id
      LEFT JOIN findings f ON f.audit_id = a.id
      GROUP BY d.name ORDER BY count DESC
    `);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const capaStatusDist = async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT status, COUNT(*) as count FROM capas GROUP BY status
    `);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const auditsOverTime = async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') as month,
             DATE_TRUNC('month', created_at) as month_date,
             COUNT(*) as count
      FROM audits
      WHERE created_at >= NOW() - INTERVAL '12 months'
      GROUP BY month_date, month ORDER BY month_date
    `);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const overdueCapas = async (req, res, next) => {
  try {
    let query = `
      SELECT c.id, c.title, c.due_date, c.severity, c.status,
             u.name as employee_name, d.name as department_name,
             CURRENT_DATE - c.due_date as days_overdue
      FROM capas c
      JOIN users u ON c.assigned_to = u.id
      LEFT JOIN findings f ON c.finding_id = f.id
      LEFT JOIN audits a ON f.audit_id = a.id
      LEFT JOIN departments d ON a.department_id = d.id
      WHERE c.due_date < CURRENT_DATE AND c.status != 'closed'`;
    const params = [];
    if (req.user.role === 'manager') { params.push(req.user.department_id); query += ` AND a.department_id = $${params.length}`; }
    query += ' ORDER BY c.due_date ASC LIMIT 20';
    const result = await db.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const recurringFindings = async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT f.*, a.title as audit_title, d.name as department_name
      FROM findings f
      JOIN audits a ON f.audit_id = a.id
      JOIN departments d ON a.department_id = d.id
      WHERE f.is_recurring = true
      ORDER BY f.created_at DESC LIMIT 20
    `);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const severityBreakdown = async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT severity, COUNT(*) as count FROM findings GROUP BY severity
    `);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

module.exports = { stats, findingsByDept, capaStatusDist, auditsOverTime, overdueCapas, recurringFindings, severityBreakdown };
