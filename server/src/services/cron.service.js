const cron = require('node-cron');
const db = require('../config/db');
const emailService = require('./email.service');

const startCronJobs = () => {
  // Daily at 08:00 — check approaching deadlines and overdue CAPAs
  cron.schedule('0 8 * * *', async () => {
    console.log('[CRON] Running daily CAPA deadline checks...');

    try {
      // 1. Approaching deadline (due in 3 days)
      const approaching = await db.query(`
        SELECT c.*, u.email, u.name
        FROM capas c JOIN users u ON c.assigned_to = u.id
        WHERE c.due_date = CURRENT_DATE + INTERVAL '3 days'
          AND c.status NOT IN ('closed', 'pending_review')
      `);
      for (const capa of approaching.rows) {
        try {
          await emailService.sendDeadlineApproaching(capa.email, capa.name, capa);
          console.log(`[CRON] Deadline approaching email sent to ${capa.email}`);
        } catch (e) { console.error('[CRON] Email error:', e.message); }
      }

      // 2. Overdue CAPAs
      const overdue = await db.query(`
        SELECT c.*, u.email, u.name
        FROM capas c JOIN users u ON c.assigned_to = u.id
        WHERE c.due_date < CURRENT_DATE
          AND c.status NOT IN ('closed', 'pending_review')
      `);
      for (const capa of overdue.rows) {
        try {
          // Update is_overdue flag
          await db.query('UPDATE capas SET is_overdue = true WHERE id = $1', [capa.id]);
          await emailService.sendOverdue(capa.email, capa.name, capa);
          console.log(`[CRON] Overdue email sent to ${capa.email}`);
        } catch (e) { console.error('[CRON] Email error:', e.message); }
      }

      // Also notify managers for their overdue CAPAs
      const managerOverdue = await db.query(`
        SELECT DISTINCT mgr.email, mgr.name, COUNT(c.id) as overdue_count
        FROM capas c
        JOIN findings f ON c.finding_id = f.id
        JOIN audits a ON f.audit_id = a.id
        JOIN departments d ON a.department_id = d.id
        JOIN users mgr ON d.manager_id = mgr.id
        WHERE c.due_date < CURRENT_DATE AND c.status NOT IN ('closed', 'pending_review')
        GROUP BY mgr.email, mgr.name
      `);
      for (const mgr of managerOverdue.rows) {
        try {
          await emailService.sendOverdue(mgr.email, mgr.name, { title: `${mgr.overdue_count} CAPAs are overdue in your department`, due_date: 'Past due', severity: 'critical' });
        } catch (e) { console.error('[CRON] Manager notify error:', e.message); }
      }

      console.log(`[CRON] Done. Approaching: ${approaching.rows.length}, Overdue: ${overdue.rows.length}`);
    } catch (err) {
      console.error('[CRON] Fatal error:', err.message);
    }
  });

  console.log('✅ Cron jobs started (daily deadline/overdue checks at 08:00)');
};

module.exports = { startCronJobs };
