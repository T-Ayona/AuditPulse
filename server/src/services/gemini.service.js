const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = [
  PRIMARY_MODEL,
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite-preview',
].filter((v, i, a) => a.indexOf(v) === i);

const VALID_SEVERITIES = new Set(['critical', 'major', 'minor', 'observation']);

// Simple rate limiter: max 100 requests per hour in memory
const rateLimiter = { count: 0, resetAt: Date.now() + 3600000 };

const checkRateLimit = () => {
  if (Date.now() > rateLimiter.resetAt) {
    rateLimiter.count = 0;
    rateLimiter.resetAt = Date.now() + 3600000;
  }
  if (rateLimiter.count >= 100) {
    const err = new Error('AI rate limit exceeded. Please try again later.');
    err.status = 429;
    err.code = 'RATE_LIMIT';
    throw err;
  }
  rateLimiter.count++;
};

const ANALYZE_PROMPT = fs.readFileSync(path.join(__dirname, '../prompts/analyze_document.txt'), 'utf-8');

const normalizeSeverity = (sev) => {
  const s = String(sev || '').trim().toLowerCase();
  if (VALID_SEVERITIES.has(s)) return s;
  if (s.includes('crit') || s.includes('severe') || s.includes('high')) return 'critical';
  if (s.includes('maj') || s.includes('med')) return 'major';
  if (s.includes('obs') || s.includes('info') || s.includes('low')) return 'observation';
  return 'minor';
};

const parseJsonFromResponse = (text, expectArray = false) => {
  if (!text) return null;
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch (_) {
    const pattern = expectArray ? /\[[\s\S]*\]/ : /\{[\s\S]*\}/;
    const match = cleaned.match(pattern);
    if (!match) return null;
    return JSON.parse(match[0]);
  }
};

const runWithFallback = async (contents, jsonMode = false, maxOutputTokens = 1200) => {
  let lastErr;
  for (const modelName of FALLBACK_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens,
          ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
      });
      const result = await model.generateContent(contents);
      return result.response.text();
    } catch (err) {
      lastErr = err;
      console.warn(`Gemini model ${modelName} failed: ${err.message}`);
    }
  }
  throw lastErr || new Error('All Gemini Flash-Lite models failed');
};

const sanitizeAnalysis = (parsed) => {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure returned by Gemini');
  }
  const findings = Array.isArray(parsed.findings) ? parsed.findings : [];
  return {
    summary: parsed.summary || 'Document analyzed successfully.',
    recurring_flags: Array.isArray(parsed.recurring_flags) ? parsed.recurring_flags : [],
    findings: findings
      .filter((f) => f && (f.title || f.description))
      .map((f) => ({
        title: String(f.title || 'Untitled Finding').slice(0, 290),
        description: String(f.description || f.title || '').trim(),
        severity: normalizeSeverity(f.severity),
        suggested_action: f.suggested_action ? String(f.suggested_action).trim() : '',
        investigation_questions: Array.isArray(f.investigation_questions)
          ? f.investigation_questions.map(String)
          : [],
      })),
  };
};

/**
 * Analyze extracted text content using Gemini
 */
const analyzeText = async (textContent) => {
  checkRateLimit();
  // Cap input to ~24k chars (~6k tokens) to stay well within free-tier TPM limits
  const truncated = String(textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24000);
  const prompt = `${ANALYZE_PROMPT}\n\n${truncated}`;

  try {
    const text = await runWithFallback(prompt, true, 1500);
    const parsed = parseJsonFromResponse(text, false);
    return sanitizeAnalysis(parsed);
  } catch (err) {
    console.error('Gemini text analysis error:', err.message);
    throw new Error(`AI analysis failed: ${err.message}`);
  }
};

/**
 * Analyze image or scanned PDF file directly using Gemini multimodal vision
 */
const analyzeFileMultimodal = async (filePath, mimeType) => {
  checkRateLimit();
  const fileData = fs.readFileSync(filePath);
  const base64 = fileData.toString('base64');

  try {
    const text = await runWithFallback(
      [
        ANALYZE_PROMPT,
        {
          inlineData: {
            mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
            data: base64,
          },
        },
      ],
      true
    );
    const parsed = parseJsonFromResponse(text, false);
    return sanitizeAnalysis(parsed);
  } catch (err) {
    console.error('Gemini multimodal analysis error:', err.message);
    throw new Error(`AI multimodal analysis failed: ${err.message}`);
  }
};

/**
 * Backwards-compatible alias for image analysis
 */
const analyzeImage = analyzeFileMultimodal;

/**
 * Check if a finding is recurring based on historical findings
 */
const checkRecurring = async (findingTitle, findingDescription, historicalFindings) => {
  checkRateLimit();
  if (!historicalFindings || historicalFindings.length === 0) {
    return { is_recurring: false, matching_ids: [], confidence: 'low', reason: 'No historical findings to compare.' };
  }

  const historicalText = historicalFindings
    .map((f, i) => `${i + 1}. [${f.id}] ${f.title}: ${f.description}`)
    .join('\n');

  const prompt = `You are an audit analysis assistant. Determine if the new finding below is recurring (appears in the historical findings list).

New Finding:
Title: ${findingTitle}
Description: ${findingDescription}

Historical Findings (last 50):
${historicalText}

Return ONLY a valid JSON object with no markdown:
{
  "is_recurring": true|false,
  "matching_ids": ["uuid1", "uuid2"],
  "confidence": "high|medium|low",
  "reason": "Brief explanation"
}`;

  try {
    const text = await runWithFallback(prompt, true);
    const parsed = parseJsonFromResponse(text, false);
    return parsed || { is_recurring: false, matching_ids: [], confidence: 'low', reason: '' };
  } catch (err) {
    console.error('Recurring check error:', err.message);
    return { is_recurring: false, matching_ids: [], confidence: 'low', reason: '' };
  }
};

/**
 * Generate investigation questions for a finding
 */
const generateInvestigationQuestions = async (findingTitle, findingDescription) => {
  checkRateLimit();

  const prompt = `You are an expert engineering auditor. Generate 5-7 structured investigation questions for the following finding to guide root cause analysis (e.g. 5-Whys, process controls, training, verification).

Finding Title: ${findingTitle}
Finding Description: ${findingDescription}

Return ONLY a valid JSON array of strings with no markdown:
["Question 1", "Question 2", "Question 3", "Question 4", "Question 5"]`;

  try {
    const text = await runWithFallback(prompt, true);
    const parsed = parseJsonFromResponse(text, true);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch (err) {
    console.error('Question generation error:', err.message);
    return [];
  }
};

/**
 * Summarize an audit into an executive paragraph
 */
const summarizeAudit = async (auditData) => {
  checkRateLimit();
  const findings = (auditData.findings || []).filter((f) => f && f.title);
  const findingsList = findings
    .map((f, i) => `${i + 1}. [${String(f.severity || 'minor').toUpperCase()}] ${f.title}`)
    .join('\n');

  const prompt = `Write a crisp, executive-ready engineering audit summary paragraph (4-5 sentences) highlighting overall risk posture, key findings, and immediate priorities.

Audit: ${auditData.title}
Department: ${auditData.department_name}
Date: ${auditData.audit_date}
Status: ${auditData.status}
Total Findings: ${findings.length}
Critical: ${findings.filter((f) => f.severity === 'critical').length}
Major: ${findings.filter((f) => f.severity === 'major').length}
Minor: ${findings.filter((f) => f.severity === 'minor').length}
Observations: ${findings.filter((f) => f.severity === 'observation').length}

Findings:
${findingsList || 'None recorded yet.'}

Return ONLY plain summary prose, no JSON, no markdown headings.`;

  try {
    const text = await runWithFallback(prompt, false);
    return text.trim();
  } catch (err) {
    console.error('Audit summary error:', err.message);
    return 'Executive summary could not be generated right now. Please try again shortly.';
  }
};

/**
 * Answer a user question grounded in the uploaded audit documents & findings
 */
const answerDocumentQuestion = async (question, auditTitle, documents = [], findings = []) => {
  checkRateLimit();

  const docsContext = documents
    .map((d, i) => {
      const content = (d.text_content || '').replace(/\s+/g, ' ').trim();
      const snippet = content ? content.slice(0, 10000) : '[No extracted text — image or unscanned file]';
      return `Doc ${i + 1} (${d.file_name}):\n${snippet}`;
    })
    .join('\n\n')
    .slice(0, 28000);

  const findingsContext = findings.length
    ? findings.map((f, i) => `${i + 1}. [${String(f.severity || 'minor').toUpperCase()}] ${f.title}: ${f.description}`).join('\n')
    : 'No findings recorded yet.';

  const prompt = `You are an expert engineering & compliance auditor assistant.
Answer the user's question based ONLY on the uploaded audit documents and recorded findings below.
If the answer is not present in the documents, state that clearly. Cite the document name(s) you used.

Audit: ${auditTitle}

Uploaded Documents:
${docsContext || 'No documents uploaded.'}

Recorded Findings:
${findingsContext}

User Question: ${question}

Return a clear, well-structured answer (plain text, concise paragraphs or bullet points).`;

  const text = await runWithFallback(prompt, false, 800);
  return text.trim();
};

/**
 * Draft a professional email based on audit findings & report
 */
const draftAuditEmail = async (auditData, tone = 'formal') => {
  checkRateLimit();
  const findings = (auditData.findings || []).filter((f) => f && f.title);
  const findingsText = findings
    .map((f, i) => `${i + 1}. [${String(f.severity || 'minor').toUpperCase()}] ${f.title} — ${f.description}`)
    .join('\n');

  const prompt = `Draft a professional ${tone} email summarizing an engineering audit report and its findings.

Audit Title: ${auditData.title}
Department: ${auditData.department_name}
Auditor: ${auditData.auditor_name}
Date: ${auditData.audit_date}
Status: ${auditData.status}
Total Findings: ${findings.length}

Findings:
${findingsText || 'No findings recorded.'}

Return ONLY a valid JSON object with no markdown:
{
  "subject": "Clear, professional email subject line",
  "body": "Well-structured plain-text email body with greeting, summary, key findings, recommended next steps, and sign-off"
}`;

  const text = await runWithFallback(prompt, true);
  const parsed = parseJsonFromResponse(text, false);
  if (!parsed || !parsed.subject || !parsed.body) {
    throw new Error('Could not parse drafted email from Gemini');
  }
  return { subject: String(parsed.subject).trim(), body: String(parsed.body).trim() };
};

module.exports = {
  analyzeText,
  analyzeImage,
  analyzeFileMultimodal,
  checkRecurring,
  generateInvestigationQuestions,
  summarizeAudit,
  answerDocumentQuestion,
  draftAuditEmail,
};
