const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  connectionTimeout: 8000,
  greetingTimeout: 8000,
  socketTimeout: 10000,
});

const baseTemplate = (title, bodyHtml) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%); color: white; padding: 30px 40px; }
    .header h1 { margin: 0; font-size: 22px; }
    .header p { margin: 4px 0 0; opacity: 0.8; font-size: 13px; }
    .body { padding: 32px 40px; }
    .body h2 { color: #1e3a5f; margin-top: 0; font-size: 20px; }
    table.info { width: 100%; border-collapse: collapse; margin: 20px 0; }
    table.info td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
    table.info td:first-child { font-weight: bold; color: #374151; width: 40%; }
    .btn { display: inline-block; background: #2563eb; color: white; padding: 12px 28px; border-radius: 6px; text-decoration: none; font-weight: bold; margin-top: 20px; }
    .badge-critical { background: #fee2e2; color: #dc2626; padding: 2px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; }
    .badge-major    { background: #ffedd5; color: #ea580c; padding: 2px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; }
    .badge-minor    { background: #fef9c3; color: #ca8a04; padding: 2px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; }
    .badge-obs      { background: #dbeafe; color: #2563eb; padding: 2px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; }
    .footer { background: #f9fafb; padding: 20px 40px; font-size: 12px; color: #9ca3af; text-align: center; border-top: 1px solid #e5e7eb; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔍 Audit &amp; CAPA System</h1>
      <p>Engineering Compliance Management</p>
    </div>
    <div class="body">
      <h2>${title}</h2>
      ${bodyHtml}
    </div>
    <div class="footer">
      This is an automated message from the Audit &amp; CAPA Management System.<br>
      Please do not reply to this email.
    </div>
  </div>
</body>
</html>
`;

const EMAIL_OVERRIDE_TO = process.env.EMAIL_OVERRIDE_TO || 'mendessahwn268@gmail.com';

const sendMail = async (to, subject, html) => {
  const actualTo = EMAIL_OVERRIDE_TO || to;
  const isOverridden = Boolean(EMAIL_OVERRIDE_TO && EMAIL_OVERRIDE_TO !== to);
  const finalSubject = isOverridden ? `[To: ${to}] ${subject}` : subject;
  const finalHtml = isOverridden
    ? `<p style="font-size:12px;color:#6b7280;margin-bottom:12px;">Original recipient: <strong>${to}</strong></p>${html}`
    : html;

  if (process.env.BREVO_API_KEY) {
    const senderEmail = process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_USER || 'auditcapasystem@gmail.com';
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': process.env.BREVO_API_KEY,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'AuditPulse', email: senderEmail },
        to: [{ email: actualTo }],
        subject: finalSubject,
        htmlContent: finalHtml,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Brevo API error (${response.status}): ${errText || response.statusText}`);
    }
    return;
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: actualTo,
    subject: finalSubject,
    html: finalHtml,
  });
};

const severityBadge = (s) => {
  const map = { critical: 'badge-critical', major: 'badge-major', minor: 'badge-minor', observation: 'badge-obs' };
  return `<span class="${map[s] || 'badge-obs'}">${(s || '').toUpperCase()}</span>`;
};

// --- Email templates ---

const sendAccountCreated = async (email, name, tempPassword) => {
  const html = baseTemplate('Your Account is Ready', `
    <p>Hello <strong>${name}</strong>,</p>
    <p>Your account has been created on the Audit &amp; CAPA Management System.</p>
    <table class="info">
      <tr><td>Email</td><td>${email}</td></tr>
      <tr><td>Temporary Password</td><td><code>${tempPassword}</code></td></tr>
    </table>
    <p>Please log in and change your password immediately.</p>
    <a href="${process.env.APP_URL}/login" class="btn">Login Now</a>
  `);
  await sendMail(email, 'Your Audit CAPA System Account is Ready', html);
};

const sendCapaAssigned = async (email, name, capa) => {
  const html = baseTemplate('New Corrective Action Assigned', `
    <p>Hello <strong>${name}</strong>,</p>
    <p>A new corrective action has been assigned to you.</p>
    <table class="info">
      <tr><td>CAPA Title</td><td>${capa.title}</td></tr>
      <tr><td>Severity</td><td>${severityBadge(capa.severity)}</td></tr>
      <tr><td>Due Date</td><td>${capa.due_date}</td></tr>
      <tr><td>Required Action</td><td>${capa.required_action}</td></tr>
    </table>
    <a href="${process.env.APP_URL}/my-capas" class="btn">View My CAPAs</a>
  `);
  await sendMail(email, `New Corrective Action Assigned: ${capa.title}`, html);
};

const sendAuditCompleted = async (email, name, audit) => {
  const html = baseTemplate('Audit Completed — Findings Ready', `
    <p>Hello <strong>${name}</strong>,</p>
    <p>An audit in your department has been completed and findings are ready for review.</p>
    <table class="info">
      <tr><td>Audit Title</td><td>${audit.title}</td></tr>
      <tr><td>Audit Date</td><td>${audit.audit_date}</td></tr>
      <tr><td>Department</td><td>${audit.dept_name || audit.department_name || ''}</td></tr>
    </table>
    <a href="${process.env.APP_URL}/audits/${audit.id}" class="btn">View Audit</a>
  `);
  await sendMail(email, `Audit Completed — ${audit.title}`, html);
};

const sendEvidenceSubmitted = async (email, name, capa, employeeName) => {
  const html = baseTemplate('Evidence Submitted for Review', `
    <p>Hello <strong>${name}</strong>,</p>
    <p><strong>${employeeName}</strong> has submitted evidence for a CAPA that requires your review.</p>
    <table class="info">
      <tr><td>CAPA Title</td><td>${capa.title}</td></tr>
      <tr><td>Severity</td><td>${severityBadge(capa.severity)}</td></tr>
      <tr><td>Submitted By</td><td>${employeeName}</td></tr>
    </table>
    <a href="${process.env.APP_URL}/capas/${capa.id}" class="btn">Review Evidence</a>
  `);
  await sendMail(email, `Evidence Submitted — ${capa.title}`, html);
};

const sendCapaApproved = async (email, name, capa) => {
  const html = baseTemplate('✅ Corrective Action Approved', `
    <p>Hello <strong>${name}</strong>,</p>
    <p>Your corrective action has been reviewed and <strong>approved</strong>. Well done!</p>
    <table class="info">
      <tr><td>CAPA Title</td><td>${capa.title}</td></tr>
      <tr><td>Closed Date</td><td>${new Date().toLocaleDateString()}</td></tr>
      <tr><td>Status</td><td><span class="badge-obs">CLOSED</span></td></tr>
    </table>
    <a href="${process.env.APP_URL}/my-capas" class="btn">View My CAPAs</a>
  `);
  await sendMail(email, `Corrective Action Approved: ${capa.title}`, html);
};

const sendCapaRejected = async (email, name, capa, comment) => {
  const html = baseTemplate('❌ Corrective Action Rejected — Please Resubmit', `
    <p>Hello <strong>${name}</strong>,</p>
    <p>Your corrective action has been reviewed and <strong>rejected</strong>. Please address the feedback and resubmit.</p>
    <table class="info">
      <tr><td>CAPA Title</td><td>${capa.title}</td></tr>
      <tr><td>Rejection Reason</td><td style="color:#dc2626">${comment}</td></tr>
    </table>
    <a href="${process.env.APP_URL}/my-capas" class="btn">Resubmit Evidence</a>
  `);
  await sendMail(email, `CAPA Rejected — Action Required: ${capa.title}`, html);
};

const sendDeadlineApproaching = async (email, name, capa) => {
  const html = baseTemplate('⚠️ CAPA Deadline Approaching', `
    <p>Hello <strong>${name}</strong>,</p>
    <p>A corrective action assigned to you is due in <strong>3 days</strong>.</p>
    <table class="info">
      <tr><td>CAPA Title</td><td>${capa.title}</td></tr>
      <tr><td>Due Date</td><td>${capa.due_date}</td></tr>
      <tr><td>Severity</td><td>${severityBadge(capa.severity)}</td></tr>
    </table>
    <a href="${process.env.APP_URL}/my-capas" class="btn">Take Action Now</a>
  `);
  await sendMail(email, `Deadline Approaching — ${capa.title}`, html);
};

const sendOverdue = async (email, name, capa) => {
  const html = baseTemplate('🚨 OVERDUE: Corrective Action Required', `
    <p>Hello <strong>${name}</strong>,</p>
    <p>A corrective action assigned to you is <strong style="color:#dc2626">OVERDUE</strong>.</p>
    <table class="info">
      <tr><td>CAPA Title</td><td>${capa.title}</td></tr>
      <tr><td>Due Date</td><td style="color:#dc2626">${capa.due_date}</td></tr>
      <tr><td>Severity</td><td>${severityBadge(capa.severity)}</td></tr>
    </table>
    <a href="${process.env.APP_URL}/my-capas" class="btn">Submit Evidence Now</a>
  `);
  await sendMail(email, `OVERDUE — ${capa.title}`, html);
};

const sendCustomAuditReport = async (to, subject, bodyText, audit) => {
  const safeHtmlBody = String(bodyText || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');

  const html = baseTemplate(subject || `Audit Report: ${audit?.title || ''}`, `
    <div style="font-size: 14px; line-height: 1.65; color: #1f2937;">
      ${safeHtmlBody}
    </div>
    ${audit?.id ? `<a href="${process.env.APP_URL}/audits/${audit.id}" class="btn">Open Audit in AuditPulse</a>` : ''}
  `);
  await sendMail(to, subject, html);
};

module.exports = {
  sendAccountCreated,
  sendCapaAssigned,
  sendAuditCompleted,
  sendEvidenceSubmitted,
  sendCapaApproved,
  sendCapaRejected,
  sendDeadlineApproaching,
  sendOverdue,
  sendCustomAuditReport,
};
