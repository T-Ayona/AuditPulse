const db = require('../config/db');
const geminiService = require('../services/gemini.service');
const { extractText, isImage, isPDF, resolveMimeType } = require('../utils/fileParser');
const fs = require('fs');

/**
 * POST /api/v1/audits/:id/analyze
 * Trigger Gemini AI analysis on unanalyzed documents (or force re-scan / single doc via body)
 */
const analyzeAudit = async (req, res, next) => {
  try {
    const { id: audit_id } = req.params;
    const { force = false, document_id = null } = req.body || {};

    let query = 'SELECT * FROM audit_documents WHERE audit_id = $1';
    const params = [audit_id];

    if (document_id) {
      params.push(document_id);
      query += ` AND id = $${params.length}`;
    } else if (!force) {
      query += ' AND gemini_analyzed = false';
    }
    query += ' ORDER BY uploaded_at ASC';

    const docsResult = await db.query(query, params);

    if (docsResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_DOCUMENTS',
          message: force
            ? 'No documents uploaded for this audit yet.'
            : 'All uploaded documents have already been analyzed. Use Re-scan to analyze them again.',
        },
      });
    }

    const allFindings = [];
    const summaries = [];
    const recurringFlags = [];
    const errors = [];
    let documentsScanned = 0;

    for (const doc of docsResult.rows) {
      try {
        if (!fs.existsSync(doc.file_path)) {
          errors.push({ file: doc.file_name, error: 'Uploaded file is missing on server disk' });
          continue;
        }

        let analysisResult;
        let scanMode = 'text';
        const resolvedMime = resolveMimeType(doc.file_path, doc.file_type);

        if (isImage(resolvedMime, doc.file_path)) {
          scanMode = 'vision_image';
          analysisResult = await geminiService.analyzeFileMultimodal(doc.file_path, resolvedMime);
        } else {
          let textContent = doc.text_content;
          if (!textContent || textContent.trim().length < 20) {
            textContent = await extractText(doc.file_path, resolvedMime);
            if (textContent) {
              await db.query('UPDATE audit_documents SET text_content = $1 WHERE id = $2', [textContent, doc.id]);
            }
          }

          if (textContent && textContent.trim().length >= 30) {
            scanMode = 'text';
            analysisResult = await geminiService.analyzeText(textContent);
          } else if (isPDF(resolvedMime, doc.file_path)) {
            // Scanned / image-based PDF fallback: send directly to Gemini multimodal
            scanMode = 'vision_pdf';
            analysisResult = await geminiService.analyzeFileMultimodal(doc.file_path, 'application/pdf');
          } else {
            errors.push({
              file: doc.file_name,
              error: 'Could not extract sufficient text from this document. Try uploading a PDF, DOCX, XLSX, CSV, TXT, or clear image.',
            });
            continue;
          }
        }

        if (analysisResult?.summary) {
          summaries.push({ file: doc.file_name, mode: scanMode, summary: analysisResult.summary });
        }
        if (Array.isArray(analysisResult?.recurring_flags)) {
          recurringFlags.push(...analysisResult.recurring_flags);
        }

        if (analysisResult?.findings?.length) {
          for (const f of analysisResult.findings) {
            const payloadToStore = {
              summary: analysisResult.summary,
              source_file: doc.file_name,
              scan_mode: scanMode,
              suggested_action: f.suggested_action || '',
              investigation_questions: f.investigation_questions || [],
              recurring_flags: analysisResult.recurring_flags || [],
            };

            const inserted = await db.query(
              `INSERT INTO findings (audit_id, title, description, severity, source, ai_raw_output)
               VALUES ($1, $2, $3, $4::finding_severity, 'ai_suggested', $5) RETURNING *`,
              [audit_id, f.title, f.description, f.severity || 'minor', JSON.stringify(payloadToStore)]
            );
            allFindings.push({
              ...inserted.rows[0],
              source_file: doc.file_name,
              scan_mode: scanMode,
              suggested_action: f.suggested_action,
              investigation_questions: f.investigation_questions,
            });
          }
        }

        await db.query('UPDATE audit_documents SET gemini_analyzed = true WHERE id = $1', [doc.id]);
        documentsScanned++;
      } catch (docErr) {
        console.error(`Failed scanning ${doc.file_name}:`, docErr.message);
        errors.push({ file: doc.file_name, error: docErr.message });
      }
    }

    if (documentsScanned === 0 && errors.length > 0) {
      return res.status(422).json({
        success: false,
        error: {
          code: 'SCAN_FAILED',
          message: errors.map((e) => `${e.file}: ${e.error}`).join(' | '),
          details: errors,
        },
      });
    }

    res.json({
      success: true,
      data: {
        documents_scanned: documentsScanned,
        findings_created: allFindings.length,
        findings: allFindings,
        summaries,
        recurring_flags: [...new Set(recurringFlags)],
        errors: errors.length > 0 ? errors : undefined,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/ai/suggest-questions
 */
const suggestQuestions = async (req, res, next) => {
  try {
    const { finding_title, finding_description } = req.body;
    if (!finding_title || !finding_description) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'finding_title and finding_description are required' },
      });
    }
    const questions = await geminiService.generateInvestigationQuestions(finding_title, finding_description);
    res.json({ success: true, data: { questions } });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/ai/summarize-audit
 */
const summarizeAudit = async (req, res, next) => {
  try {
    const { audit_id } = req.body;
    const auditResult = await db.query(
      `SELECT a.*, d.name as department_name,
              COALESCE(
                json_agg(json_build_object('title', f.title, 'severity', f.severity))
                FILTER (WHERE f.id IS NOT NULL),
                '[]'::json
              ) as findings
       FROM audits a
       JOIN departments d ON a.department_id = d.id
       LEFT JOIN findings f ON f.audit_id = a.id
       WHERE a.id = $1
       GROUP BY a.id, d.name`,
      [audit_id]
    );
    if (!auditResult.rows[0]) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Audit not found' } });
    }
    const summary = await geminiService.summarizeAudit(auditResult.rows[0]);
    res.json({ success: true, data: { summary } });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/ai/recurring-check
 */
const recurringCheck = async (req, res, next) => {
  try {
    const { finding_id } = req.body;
    const finding = await db.query('SELECT * FROM findings WHERE id = $1', [finding_id]);
    if (!finding.rows[0]) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Finding not found' } });
    }

    const historical = await db.query(
      `SELECT id, title, description FROM findings WHERE id != $1 ORDER BY created_at DESC LIMIT 50`,
      [finding_id]
    );

    const result = await geminiService.checkRecurring(
      finding.rows[0].title,
      finding.rows[0].description,
      historical.rows
    );

    if (result.is_recurring) {
      await db.query('UPDATE findings SET is_recurring = true WHERE id = $1', [finding_id]);
    }

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

module.exports = { analyzeAudit, suggestQuestions, summarizeAudit, recurringCheck };
