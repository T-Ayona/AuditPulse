const fs = require('fs');
const path = require('path');

const MIME_BY_EXT = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.csv': 'text/csv',
  '.txt': 'text/plain',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const resolveMimeType = (filePath, mimeType) => {
  if (mimeType && mimeType !== 'application/octet-stream') return mimeType.toLowerCase();
  const ext = path.extname(filePath || '').toLowerCase();
  return MIME_BY_EXT[ext] || mimeType || 'application/octet-stream';
};

/**
 * Safely convert an ExcelJS cell value to readable text
 */
const cellToText = (val) => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (val instanceof Date) return val.toISOString().split('T')[0];
  if (Array.isArray(val.richText)) return val.richText.map((r) => r.text).join('');
  if (val.text) return String(val.text);
  if (val.result !== undefined) return String(val.result);
  return '';
};

/**
 * Extract text from PDF using pdf-parse v2 (PDFParse class) with v1 fallback
 */
const extractPDF = async (filePath) => {
  let parser;
  try {
    const pdfParseModule = require('pdf-parse');
    const buffer = fs.readFileSync(filePath);

    if (typeof pdfParseModule.PDFParse === 'function') {
      parser = new pdfParseModule.PDFParse({ data: buffer });
      const result = await parser.getText();
      return (result?.text || '').trim();
    }

    if (typeof pdfParseModule === 'function') {
      const data = await pdfParseModule(buffer);
      return (data?.text || '').trim();
    }

    throw new Error('Unsupported pdf-parse module format');
  } catch (err) {
    console.error('PDF extraction error:', err.message);
    return null;
  } finally {
    if (parser && typeof parser.destroy === 'function') {
      try { await parser.destroy(); } catch (_) {}
    }
  }
};

/**
 * Extract text from DOCX using mammoth
 */
const extractDOCX = async (filePath) => {
  try {
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ path: filePath });
    return (result?.value || '').trim();
  } catch (err) {
    console.error('DOCX extraction error:', err.message);
    return null;
  }
};

/**
 * Extract text from XLSX using exceljs
 */
const extractXLSX = async (filePath) => {
  try {
    const ExcelJS = require('exceljs');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);
    const lines = [];
    workbook.eachSheet((sheet) => {
      lines.push(`=== Sheet: ${sheet.name} ===`);
      sheet.eachRow((row) => {
        const vals = [];
        row.eachCell({ includeEmpty: false }, (cell) => {
          const text = cellToText(cell.value).trim();
          if (text) vals.push(text);
        });
        if (vals.length > 0) lines.push(vals.join(' | '));
      });
    });
    return lines.join('\n').trim();
  } catch (err) {
    console.error('XLSX extraction error:', err.message);
    return null;
  }
};

/**
 * Extract text from CSV / TXT
 */
const extractPlainText = async (filePath) => {
  try {
    return fs.readFileSync(filePath, 'utf-8').trim();
  } catch (err) {
    console.error('Plain text extraction error:', err.message);
    return null;
  }
};

/**
 * Main extraction dispatcher based on MIME type (with file extension fallback)
 */
const extractText = async (filePath, mimeType) => {
  const resolved = resolveMimeType(filePath, mimeType);
  const ext = path.extname(filePath || '').toLowerCase();

  if (resolved === 'application/pdf' || ext === '.pdf') return extractPDF(filePath);
  if (
    resolved === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    resolved === 'application/msword' ||
    ext === '.docx'
  ) return extractDOCX(filePath);
  if (
    resolved === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    resolved === 'application/vnd.ms-excel' ||
    ext === '.xlsx' ||
    ext === '.xls'
  ) {
    if (ext === '.csv') return extractPlainText(filePath);
    return extractXLSX(filePath);
  }
  if (resolved === 'text/csv' || resolved === 'text/plain' || ext === '.csv' || ext === '.txt') {
    return extractPlainText(filePath);
  }
  return null; // Images are analyzed via Gemini Vision
};

const isImage = (mimeType, filePath = '') => {
  const resolved = resolveMimeType(filePath, mimeType);
  return ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(resolved);
};

const isPDF = (mimeType, filePath = '') => {
  const resolved = resolveMimeType(filePath, mimeType);
  return resolved === 'application/pdf' || path.extname(filePath || '').toLowerCase() === '.pdf';
};

module.exports = { extractText, isImage, isPDF, resolveMimeType };
