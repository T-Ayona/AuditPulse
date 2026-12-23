const db = require('../config/db');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  WidthType,
  BorderStyle,
} = require('docx');

const SEV_ORDER = { critical: 1, major: 2, minor: 3, observation: 4 };
const SEV_COLORS = {
  critical: '#DC2626',
  major: '#EA580C',
  minor: '#CA8A04',
  observation: '#2563EB',
};
const SEV_BG = {
  critical: '#FEE2E2',
  major: '#FFEDD5',
  minor: '#FEF9C3',
  observation: '#DBEAFE',
};
const STATUS_LABELS = {
  draft: 'Draft',
  in_progress: 'In Progress',
  completed: 'Completed',
  closed: 'Closed',
  open: 'Open',
  capa_created: 'CAPA Created',
  pending_review: 'Pending Review',
  resubmit_required: 'Resubmit Required',
};

const fmtDate = (d) => {
  if (!d) return 'N/A';
  const parsed = new Date(d);
  if (isNaN(parsed.getTime())) return String(d);
  return parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const safeParseAI = (raw) => {
  if (!raw) return null;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (_) {
    return null;
  }
};

const sanitizeFileName = (name) =>
  String(name || 'report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50) || 'report';

const exportAuditPDF = async (req, res, next) => {
  try {
    const auditRes = await db.query(
      `SELECT a.*, d.name as department_name, u.name as auditor_name, u.email as auditor_email,
              t.name as template_name
       FROM audits a
       JOIN departments d ON a.department_id = d.id
       JOIN users u ON a.auditor_id = u.id
       LEFT JOIN audit_templates t ON a.template_id = t.id
       WHERE a.id = $1`,
      [req.params.id]
    );
    if (!auditRes.rows[0]) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Audit not found' } });
    }
    const a = auditRes.rows[0];

    const findingsRes = await db.query(
      `SELECT f.*, u.name as confirmed_by_name
       FROM findings f
       LEFT JOIN users u ON f.confirmed_by = u.id
       WHERE f.audit_id = $1`,
      [req.params.id]
    );
    const findings = [...findingsRes.rows].sort(
      (x, y) => (SEV_ORDER[x.severity] || 9) - (SEV_ORDER[y.severity] || 9)
    );

    const capasRes = await db.query(
      `SELECT c.*, u.name as assigned_to_name, f.title as finding_title,
              (SELECT COUNT(*)::int FROM capa_evidence ce WHERE ce.capa_id = c.id) as evidence_count
       FROM capas c
       JOIN findings f ON c.finding_id = f.id
       LEFT JOIN users u ON c.assigned_to = u.id
       WHERE f.audit_id = $1
       ORDER BY c.due_date ASC`,
      [req.params.id]
    );
    const capas = capasRes.rows;

    const docsRes = await db.query(
      `SELECT file_name, file_type, file_size_bytes, gemini_analyzed, uploaded_at
       FROM audit_documents WHERE audit_id = $1 ORDER BY uploaded_at ASC`,
      [req.params.id]
    );
    const docs = docsRes.rows;

    const counts = {
      critical: findings.filter((f) => f.severity === 'critical').length,
      major: findings.filter((f) => f.severity === 'major').length,
      minor: findings.filter((f) => f.severity === 'minor').length,
      observation: findings.filter((f) => f.severity === 'observation').length,
    };

    const doc = new PDFDocument({ margin: 45, size: 'A4', bufferPages: true });
    const fileSlug = sanitizeFileName(a.title);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="audit-report-${fileSlug}.pdf"`);
    doc.pipe(res);

    const pageW = doc.page.width;
    const pageH = doc.page.height;
    const margin = 45;
    const contentW = pageW - margin * 2;

    const ensureSpace = (needed = 90) => {
      if (doc.y + needed > pageH - 55) {
        doc.addPage();
        doc.y = 45;
      }
    };

    // ── Header Banner ──────────────────────────────────────
    doc.rect(0, 0, pageW, 118).fill('#0F172A');
    doc.rect(0, 114, pageW, 4).fill('#3B82F6');

    doc.fontSize(9).font('Helvetica-Bold').fillColor('#60A5FA')
      .text('ENGINEERING AUDIT & CAPA MANAGEMENT SYSTEM', margin, 26, { characterSpacing: 1.5 });
    doc.fontSize(20).font('Helvetica-Bold').fillColor('#FFFFFF')
      .text(a.title, margin, 44, { width: contentW - 110 });
    doc.fontSize(9).font('Helvetica').fillColor('#94A3B8')
      .text(`Report Ref: ${String(a.id).slice(0, 8).toUpperCase()}  ·  Generated ${fmtDate(new Date())}`, margin, 90);

    // Status pill in banner
    const stText = (STATUS_LABELS[a.status] || a.status).toUpperCase();
    doc.roundedRect(pageW - margin - 96, 44, 96, 24, 12).fill('#1E293B');
    doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#38BDF8')
      .text(stText, pageW - margin - 96, 51, { width: 96, align: 'center' });

    doc.y = 138;

    // ── Audit Metadata Card ────────────────────────────────
    doc.roundedRect(margin, doc.y, contentW, 84, 8).fill('#F8FAFC').stroke('#E2E8F0');
    const metaTop = doc.y + 14;
    const col1 = margin + 16;
    const col2 = margin + contentW / 2 + 8;

    const drawMeta = (label, value, x, y) => {
      doc.fontSize(7.5).font('Helvetica-Bold').fillColor('#64748B').text(label.toUpperCase(), x, y);
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#0F172A').text(value || '—', x, y + 11, { width: contentW / 2 - 28 });
    };

    drawMeta('Department', a.department_name, col1, metaTop);
    drawMeta('Lead Auditor', a.auditor_name, col2, metaTop);
    drawMeta('Audit Date', fmtDate(a.audit_date), col1, metaTop + 34);
    drawMeta('Checklist Template', a.template_name || 'General Engineering Audit', col2, metaTop + 34);

    doc.y = metaTop + 82;

    if (a.notes) {
      ensureSpace(50);
      doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#475569').text('AUDIT SCOPE & NOTES', margin, doc.y);
      doc.moveDown(0.25);
      doc.fontSize(9.5).font('Helvetica').fillColor('#334155').text(a.notes, margin, doc.y, { width: contentW, lineGap: 2 });
      doc.moveDown(1);
    }

    // ── KPI Summary Strip ──────────────────────────────────
    ensureSpace(80);
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#0F172A').text('Executive Summary', margin, doc.y);
    doc.moveDown(0.5);

    const kpis = [
      { label: 'Total Findings', val: findings.length, color: '#0F172A', bg: '#F1F5F9' },
      { label: 'Critical', val: counts.critical, color: '#DC2626', bg: '#FEE2E2' },
      { label: 'Major', val: counts.major, color: '#EA580C', bg: '#FFEDD5' },
      { label: 'Minor', val: counts.minor, color: '#CA8A04', bg: '#FEF9C3' },
      { label: 'Observations', val: counts.observation, color: '#2563EB', bg: '#DBEAFE' },
      { label: 'Linked CAPAs', val: capas.length, color: '#4F46E5', bg: '#E0E7FF' },
    ];
    const gap = 8;
    const cardW = (contentW - gap * (kpis.length - 1)) / kpis.length;
    const kpiY = doc.y;

    kpis.forEach((k, idx) => {
      const x = margin + idx * (cardW + gap);
      doc.roundedRect(x, kpiY, cardW, 52, 6).fill(k.bg);
      doc.fontSize(17).font('Helvetica-Bold').fillColor(k.color)
        .text(String(k.val), x, kpiY + 10, { width: cardW, align: 'center' });
      doc.fontSize(7.2).font('Helvetica-Bold').fillColor('#475569')
        .text(k.label.toUpperCase(), x, kpiY + 34, { width: cardW, align: 'center' });
    });

    doc.y = kpiY + 68;

    // ── Severity Distribution Bar ──────────────────────────
    if (findings.length > 0) {
      const barY = doc.y;
      const barH = 12;
      let curX = margin;
      ['critical', 'major', 'minor', 'observation'].forEach((sev) => {
        if (counts[sev] > 0) {
          const w = (counts[sev] / findings.length) * contentW;
          doc.rect(curX, barY, w, barH).fill(SEV_COLORS[sev]);
          curX += w;
        }
      });
      doc.fontSize(7.5).font('Helvetica').fillColor('#64748B')
        .text(
          `Severity distribution across ${findings.length} recorded finding(s) · ${docs.filter(d => d.gemini_analyzed).length}/${docs.length} document(s) AI-scanned`,
          margin,
          barY + 16
        );
      doc.y = barY + 36;
    }

    // ── Findings Section ───────────────────────────────────
    ensureSpace(60);
    doc.fontSize(12).font('Helvetica-Bold').fillColor('#0F172A')
      .text(`Detailed Findings (${findings.length})`, margin, doc.y);
    doc.moveTo(margin, doc.y + 4).lineTo(pageW - margin, doc.y + 4).strokeColor('#CBD5E1').lineWidth(0.75).stroke();
    doc.y += 14;

    if (findings.length === 0) {
      doc.fontSize(10).font('Helvetica-Oblique').fillColor('#64748B')
        .text('No findings have been recorded for this audit yet.', margin, doc.y);
      doc.moveDown(1);
    } else {
      findings.forEach((f, idx) => {
        const ai = safeParseAI(f.ai_raw_output);
        const descH = doc.heightOfString(f.description || '', { width: contentW - 28, fontSize: 9.2 });
        const actionText = ai?.suggested_action || '';
        const actionH = actionText ? doc.heightOfString(`Recommended Action: ${actionText}`, { width: contentW - 28, fontSize: 8.5 }) + 8 : 0;
        const cardH = Math.max(72, 46 + descH + actionH);

        ensureSpace(cardH + 12);
        const startY = doc.y;
        const sevColor = SEV_COLORS[f.severity] || '#64748B';
        const sevBg = SEV_BG[f.severity] || '#F1F5F9';

        doc.roundedRect(margin, startY, contentW, cardH, 6).fill('#FFFFFF').stroke('#E2E8F0');
        doc.rect(margin, startY, 4.5, cardH).fill(sevColor);

        // Title + Severity badge
        doc.fontSize(10.5).font('Helvetica-Bold').fillColor('#0F172A')
          .text(`${idx + 1}. ${f.title}`, margin + 14, startY + 11, { width: contentW - 108 });

        doc.roundedRect(pageW - margin - 84, startY + 10, 74, 16, 8).fill(sevBg);
        doc.fontSize(7.5).font('Helvetica-Bold').fillColor(sevColor)
          .text((f.severity || '').toUpperCase(), pageW - margin - 84, startY + 14, { width: 74, align: 'center' });

        // Meta line
        const metaParts = [
          `Source: ${f.source === 'ai_suggested' ? 'Gemini AI Scan' : 'Manual Entry'}`,
          `Status: ${STATUS_LABELS[f.status] || f.status}`,
        ];
        if (f.is_recurring) metaParts.push('RECURRING');
        if (f.confirmed_by_name) metaParts.push(`Confirmed by ${f.confirmed_by_name}`);
        doc.fontSize(7.5).font('Helvetica').fillColor('#64748B')
          .text(metaParts.join('  ·  '), margin + 14, startY + 27, { width: contentW - 28 });

        // Description
        doc.fontSize(9.2).font('Helvetica').fillColor('#334155')
          .text(f.description || '', margin + 14, startY + 40, { width: contentW - 28, lineGap: 1.5 });

        if (actionText) {
          const ay = startY + 44 + descH;
          doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#1D4ED8')
            .text('Recommended Action: ', margin + 14, ay, { continued: true, width: contentW - 28 })
            .font('Helvetica').fillColor('#334155').text(actionText);
        }

        doc.y = startY + cardH + 10;
      });
    }

    // ── Linked CAPAs Section ───────────────────────────────
    if (capas.length > 0) {
      ensureSpace(90);
      doc.moveDown(0.5);
      doc.fontSize(12).font('Helvetica-Bold').fillColor('#0F172A')
        .text(`Corrective & Preventive Actions (${capas.length})`, margin, doc.y);
      doc.moveTo(margin, doc.y + 4).lineTo(pageW - margin, doc.y + 4).strokeColor('#CBD5E1').lineWidth(0.75).stroke();
      doc.y += 14;

      capas.forEach((c, i) => {
        ensureSpace(58);
        const y = doc.y;
        doc.roundedRect(margin, y, contentW, 48, 5).fill('#F8FAFC').stroke('#E2E8F0');
        doc.fontSize(9.5).font('Helvetica-Bold').fillColor('#0F172A')
          .text(`${i + 1}. ${c.title}`, margin + 12, y + 9, { width: contentW - 115 });
        doc.fontSize(8).font('Helvetica').fillColor('#475569')
          .text(
            `Owner: ${c.assigned_to_name || 'Unassigned'}  ·  Due: ${fmtDate(c.due_date)}  ·  Evidence: ${c.evidence_count} file(s)`,
            margin + 12,
            y + 26,
            { width: contentW - 115 }
          );
        doc.roundedRect(pageW - margin - 94, y + 14, 84, 18, 9).fill('#E0E7FF');
        doc.fontSize(7.2).font('Helvetica-Bold').fillColor('#4338CA')
          .text((STATUS_LABELS[c.status] || c.status).toUpperCase(), pageW - margin - 94, y + 19, { width: 84, align: 'center' });
        doc.y = y + 56;
      });
    }

    // ── Documents Appendix ─────────────────────────────────
    if (docs.length > 0) {
      ensureSpace(80);
      doc.moveDown(0.5);
      doc.fontSize(12).font('Helvetica-Bold').fillColor('#0F172A')
        .text(`Supporting Documents (${docs.length})`, margin, doc.y);
      doc.moveTo(margin, doc.y + 4).lineTo(pageW - margin, doc.y + 4).strokeColor('#CBD5E1').lineWidth(0.75).stroke();
      doc.y += 12;

      docs.forEach((d, idx) => {
        ensureSpace(24);
        const kb = d.file_size_bytes ? `${(Number(d.file_size_bytes) / 1024).toFixed(1)} KB` : '—';
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#1E293B')
          .text(`${idx + 1}. ${d.file_name}`, margin + 6, doc.y, { continued: true, width: contentW })
          .font('Helvetica').fillColor('#64748B')
          .text(`  (${kb})  ·  ${d.gemini_analyzed ? 'Scanned by Gemini AI' : 'Pending AI Scan'}  ·  Uploaded ${fmtDate(d.uploaded_at)}`);
        doc.moveDown(0.35);
      });
    }

    // ── Footers on Every Page ──────────────────────────────
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const footerY = pageH - 34;
      doc.moveTo(margin, footerY - 6).lineTo(pageW - margin, footerY - 6).strokeColor('#E2E8F0').lineWidth(0.5).stroke();
      doc.fontSize(7.5).font('Helvetica').fillColor('#94A3B8')
        .text(`Audit & CAPA System  ·  Confidential Engineering Compliance Report`, margin, footerY);
      doc.fontSize(7.5).font('Helvetica-Bold').fillColor('#64748B')
        .text(`Page ${i + 1} of ${range.count}`, pageW - margin - 80, footerY, { width: 80, align: 'right' });
    }

    doc.end();
  } catch (err) {
    next(err);
  }
};

const exportAuditXLSX = async (req, res, next) => {
  try {
    const auditRes = await db.query(
      `SELECT a.*, d.name as department_name, u.name as auditor_name, t.name as template_name
       FROM audits a
       JOIN departments d ON a.department_id = d.id
       JOIN users u ON a.auditor_id = u.id
       LEFT JOIN audit_templates t ON a.template_id = t.id
       WHERE a.id = $1`,
      [req.params.id]
    );
    if (!auditRes.rows[0]) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Audit not found' } });
    }
    const a = auditRes.rows[0];

    const findingsRes = await db.query(
      `SELECT f.*, u.name as confirmed_by_name
       FROM findings f
       LEFT JOIN users u ON f.confirmed_by = u.id
       WHERE f.audit_id = $1`,
      [req.params.id]
    );
    const findings = [...findingsRes.rows].sort(
      (x, y) => (SEV_ORDER[x.severity] || 9) - (SEV_ORDER[y.severity] || 9)
    );

    const capasRes = await db.query(
      `SELECT c.*, u.name as assigned_to_name, f.title as finding_title
       FROM capas c
       JOIN findings f ON c.finding_id = f.id
       LEFT JOIN users u ON c.assigned_to = u.id
       WHERE f.audit_id = $1
       ORDER BY c.due_date ASC`,
      [req.params.id]
    );

    const docsRes = await db.query(
      `SELECT file_name, file_type, file_size_bytes, gemini_analyzed, uploaded_at
       FROM audit_documents WHERE audit_id = $1 ORDER BY uploaded_at ASC`,
      [req.params.id]
    );

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Audit & CAPA Management System';
    workbook.created = new Date();

    const styleHeader = (row) => {
      row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      row.alignment = { vertical: 'middle', horizontal: 'left' };
      row.height = 24;
    };

    // Sheet 1: Executive Summary
    const summary = workbook.addWorksheet('Executive Summary');
    summary.columns = [
      { header: 'Field', key: 'field', width: 28 },
      { header: 'Value', key: 'value', width: 52 },
    ];
    styleHeader(summary.getRow(1));
    [
      ['Audit Title', a.title],
      ['Department', a.department_name],
      ['Lead Auditor', a.auditor_name],
      ['Audit Date', fmtDate(a.audit_date)],
      ['Status', STATUS_LABELS[a.status] || a.status],
      ['Checklist Template', a.template_name || 'None'],
      ['Total Findings', findings.length],
      ['Critical Findings', findings.filter((f) => f.severity === 'critical').length],
      ['Major Findings', findings.filter((f) => f.severity === 'major').length],
      ['Minor Findings', findings.filter((f) => f.severity === 'minor').length],
      ['Observations', findings.filter((f) => f.severity === 'observation').length],
      ['Linked CAPAs', capasRes.rows.length],
      ['Documents Uploaded', docsRes.rows.length],
      ['Documents AI-Scanned', docsRes.rows.filter((d) => d.gemini_analyzed).length],
      ['Notes', a.notes || '—'],
      ['Report Generated', fmtDate(new Date())],
    ].forEach(([field, value]) => summary.addRow({ field, value }));

    // Sheet 2: Findings
    const fSheet = workbook.addWorksheet('Findings');
    fSheet.columns = [
      { header: 'Title', key: 'title', width: 34 },
      { header: 'Description', key: 'description', width: 52 },
      { header: 'Severity', key: 'severity', width: 14 },
      { header: 'Source', key: 'source', width: 16 },
      { header: 'Status', key: 'status', width: 16 },
      { header: 'Confirmed By', key: 'confirmed_by_name', width: 20 },
      { header: 'Recurring', key: 'recurring', width: 12 },
      { header: 'Recommended Action', key: 'suggested_action', width: 42 },
      { header: 'Created At', key: 'created_at', width: 18 },
    ];
    styleHeader(fSheet.getRow(1));
    fSheet.autoFilter = 'A1:I1';

    findings.forEach((f) => {
      const ai = safeParseAI(f.ai_raw_output);
      const row = fSheet.addRow({
        title: f.title,
        description: f.description,
        severity: String(f.severity || '').toUpperCase(),
        source: f.source === 'ai_suggested' ? 'Gemini AI' : 'Manual',
        status: STATUS_LABELS[f.status] || f.status,
        confirmed_by_name: f.confirmed_by_name || 'Pending',
        recurring: f.is_recurring ? 'Yes' : 'No',
        suggested_action: ai?.suggested_action || '',
        created_at: fmtDate(f.created_at),
      });
      row.alignment = { wrapText: true, vertical: 'top' };
      const sevArgbs = { critical: 'FFFEE2E2', major: 'FFFFEDD5', minor: 'FFFEF9C3', observation: 'FFDBEAFE' };
      row.getCell('severity').fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: sevArgbs[f.severity] || 'FFFFFFFF' },
      };
      row.getCell('severity').font = { bold: true };
    });

    // Sheet 3: CAPAs
    const cSheet = workbook.addWorksheet('CAPAs');
    cSheet.columns = [
      { header: 'CAPA Title', key: 'title', width: 34 },
      { header: 'Linked Finding', key: 'finding_title', width: 30 },
      { header: 'Required Action', key: 'required_action', width: 44 },
      { header: 'Assigned To', key: 'assigned_to_name', width: 22 },
      { header: 'Severity', key: 'severity', width: 14 },
      { header: 'Status', key: 'status', width: 18 },
      { header: 'Due Date', key: 'due_date', width: 16 },
    ];
    styleHeader(cSheet.getRow(1));
    capasRes.rows.forEach((c) => {
      const r = cSheet.addRow({
        title: c.title,
        finding_title: c.finding_title,
        required_action: c.required_action,
        assigned_to_name: c.assigned_to_name || 'Unassigned',
        severity: String(c.severity || '').toUpperCase(),
        status: STATUS_LABELS[c.status] || c.status,
        due_date: fmtDate(c.due_date),
      });
      r.alignment = { wrapText: true, vertical: 'top' };
    });

    // Sheet 4: Documents
    const dSheet = workbook.addWorksheet('Documents');
    dSheet.columns = [
      { header: 'File Name', key: 'file_name', width: 36 },
      { header: 'MIME Type', key: 'file_type', width: 30 },
      { header: 'Size (KB)', key: 'size_kb', width: 14 },
      { header: 'AI Scanned', key: 'scanned', width: 14 },
      { header: 'Uploaded At', key: 'uploaded_at', width: 18 },
    ];
    styleHeader(dSheet.getRow(1));
    docsRes.rows.forEach((d) => {
      dSheet.addRow({
        file_name: d.file_name,
        file_type: d.file_type,
        size_kb: d.file_size_bytes ? Number((Number(d.file_size_bytes) / 1024).toFixed(1)) : 0,
        scanned: d.gemini_analyzed ? 'Yes' : 'No',
        uploaded_at: fmtDate(d.uploaded_at),
      });
    });

    const fileSlug = sanitizeFileName(a.title);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="audit-report-${fileSlug}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
};

const exportCapasCSV = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = `SELECT c.title, c.description, c.required_action, c.severity, c.status, c.due_date, c.created_at,
                        d.name as department_name, u1.name as assigned_to, u2.name as created_by
                 FROM capas c
                 LEFT JOIN findings f ON c.finding_id = f.id
                 LEFT JOIN audits a ON f.audit_id = a.id
                 LEFT JOIN departments d ON a.department_id = d.id
                 LEFT JOIN users u1 ON c.assigned_to = u1.id
                 LEFT JOIN users u2 ON c.created_by = u2.id
                 WHERE 1=1`;
    const params = [];
    if (status) {
      params.push(status);
      query += ` AND c.status=$${params.length}`;
    }
    query += ' ORDER BY c.created_at DESC';

    const result = await db.query(query, params);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="capas-export.csv"');

    const headers = ['Title', 'Description', 'Required Action', 'Severity', 'Status', 'Due Date', 'Department', 'Assigned To', 'Created By', 'Created At'];
    const rows = result.rows.map((r) =>
      [
        r.title,
        r.description,
        r.required_action,
        r.severity,
        r.status,
        fmtDate(r.due_date),
        r.department_name,
        r.assigned_to,
        r.created_by,
        fmtDate(r.created_at),
      ]
        .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
        .join(',')
    );
    res.send([headers.join(','), ...rows].join('\n'));
  } catch (err) {
    next(err);
  }
};

const exportAuditDOCX = async (req, res, next) => {
  try {
    const auditRes = await db.query(
      `SELECT a.*, d.name as department_name, u.name as auditor_name, t.name as template_name
       FROM audits a
       JOIN departments d ON a.department_id = d.id
       JOIN users u ON a.auditor_id = u.id
       LEFT JOIN audit_templates t ON a.template_id = t.id
       WHERE a.id = $1`,
      [req.params.id]
    );
    if (!auditRes.rows[0]) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Audit not found' } });
    }
    const a = auditRes.rows[0];

    const findingsRes = await db.query(
      `SELECT f.*, u.name as confirmed_by_name
       FROM findings f
       LEFT JOIN users u ON f.confirmed_by = u.id
       WHERE f.audit_id = $1`,
      [req.params.id]
    );
    const findings = [...findingsRes.rows].sort(
      (x, y) => (SEV_ORDER[x.severity] || 9) - (SEV_ORDER[y.severity] || 9)
    );

    const capasRes = await db.query(
      `SELECT c.*, u.name as assigned_to_name, f.title as finding_title
       FROM capas c
       JOIN findings f ON c.finding_id = f.id
       LEFT JOIN users u ON c.assigned_to = u.id
       WHERE f.audit_id = $1
       ORDER BY c.due_date ASC`,
      [req.params.id]
    );

    const docsRes = await db.query(
      `SELECT file_name, file_size_bytes, gemini_analyzed, uploaded_at
       FROM audit_documents WHERE audit_id = $1 ORDER BY uploaded_at ASC`,
      [req.params.id]
    );

    const makeCell = (text, bold = false) =>
      new TableCell({
        children: [new Paragraph({ children: [new TextRun({ text: String(text || '—'), bold, size: 20 })] })],
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
      });

    const metaTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
        bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
        left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
        right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
        insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
      },
      rows: [
        new TableRow({ children: [makeCell('Department', true), makeCell(a.department_name)] }),
        new TableRow({ children: [makeCell('Lead Auditor', true), makeCell(a.auditor_name)] }),
        new TableRow({ children: [makeCell('Audit Date', true), makeCell(fmtDate(a.audit_date))] }),
        new TableRow({ children: [makeCell('Status', true), makeCell(STATUS_LABELS[a.status] || a.status)] }),
        new TableRow({ children: [makeCell('Template', true), makeCell(a.template_name || 'Standard Engineering Audit')] }),
        new TableRow({ children: [makeCell('Total Findings', true), makeCell(findings.length)] }),
      ],
    });

    const children = [
      new Paragraph({
        text: 'ENGINEERING AUDIT & CAPA REPORT',
        heading: HeadingLevel.HEADING_3,
      }),
      new Paragraph({
        text: a.title,
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 200 },
      }),
      metaTable,
      new Paragraph({ text: '', spacing: { after: 200 } }),
    ];

    if (a.notes) {
      children.push(
        new Paragraph({ text: 'Audit Scope & Notes', heading: HeadingLevel.HEADING_2 }),
        new Paragraph({ text: a.notes, spacing: { after: 200 } })
      );
    }

    children.push(new Paragraph({ text: `Detailed Findings (${findings.length})`, heading: HeadingLevel.HEADING_2 }));
    if (findings.length === 0) {
      children.push(new Paragraph({ text: 'No findings recorded for this audit.', spacing: { after: 200 } }));
    } else {
      findings.forEach((f, idx) => {
        const ai = safeParseAI(f.ai_raw_output);
        children.push(
          new Paragraph({
            spacing: { before: 160, after: 60 },
            children: [
              new TextRun({ text: `${idx + 1}. ${f.title} `, bold: true, size: 24 }),
              new TextRun({ text: `[${String(f.severity || '').toUpperCase()}]`, bold: true, color: 'DC2626', size: 20 }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: `Source: ${f.source === 'ai_suggested' ? 'Gemini AI' : 'Manual'} | Status: ${STATUS_LABELS[f.status] || f.status}${f.confirmed_by_name ? ` | Confirmed by ${f.confirmed_by_name}` : ''}`,
                italics: true,
                color: '64748B',
                size: 18,
              }),
            ],
          }),
          new Paragraph({ text: f.description || '', spacing: { after: 80 } })
        );
        if (ai?.suggested_action) {
          children.push(
            new Paragraph({
              spacing: { after: 120 },
              children: [
                new TextRun({ text: 'Recommended Action: ', bold: true, color: '1D4ED8' }),
                new TextRun({ text: ai.suggested_action }),
              ],
            })
          );
        }
      });
    }

    if (capasRes.rows.length > 0) {
      children.push(new Paragraph({ text: `Linked CAPAs (${capasRes.rows.length})`, heading: HeadingLevel.HEADING_2, spacing: { before: 200 } }));
      capasRes.rows.forEach((c, i) => {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 80 },
            children: [
              new TextRun({ text: `${i + 1}. ${c.title} `, bold: true }),
              new TextRun({ text: `— Owner: ${c.assigned_to_name || 'Unassigned'} | Due: ${fmtDate(c.due_date)} | Status: ${STATUS_LABELS[c.status] || c.status}` }),
            ],
          })
        );
      });
    }

    if (docsRes.rows.length > 0) {
      children.push(new Paragraph({ text: `Supporting Documents (${docsRes.rows.length})`, heading: HeadingLevel.HEADING_2, spacing: { before: 200 } }));
      docsRes.rows.forEach((d, i) => {
        const kb = d.file_size_bytes ? `${(Number(d.file_size_bytes) / 1024).toFixed(1)} KB` : '—';
        children.push(
          new Paragraph({
            text: `${i + 1}. ${d.file_name} (${kb}) — ${d.gemini_analyzed ? 'AI Scanned' : 'Pending Scan'}`,
            spacing: { after: 60 },
          })
        );
      });
    }

    const wordDoc = new Document({
      sections: [{ properties: {}, children }],
    });

    const buffer = await Packer.toBuffer(wordDoc);
    const fileSlug = sanitizeFileName(a.title);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="audit-report-${fileSlug}.docx"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
};

module.exports = { exportAuditPDF, exportAuditDOCX, exportAuditXLSX, exportCapasCSV };
