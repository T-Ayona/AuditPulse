const multer = require('multer');
const path = require('path');
const fs = require('fs');

const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
  'text/plain',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.doc', '.xlsx', '.xls', '.csv', '.txt', '.jpg', '.jpeg', '.png', '.webp'];

const MAX_SIZE = 20 * 1024 * 1024; // 20 MB

const createStorage = (subfolder) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, '../../uploads', subfolder);
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const timestamp = Date.now();
      const clean = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, `${req.user?.id || 'unknown'}_${timestamp}_${clean}`);
    },
  });

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ALLOWED_TYPES.includes(file.mimetype) || ALLOWED_EXTENSIONS.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`File type not allowed: ${file.mimetype} (${ext || 'unknown ext'})`), false);
  }
};

const auditDocUpload = multer({
  storage: createStorage('audit-documents'),
  fileFilter,
  limits: { fileSize: MAX_SIZE },
});

const evidenceUpload = multer({
  storage: createStorage('capa-evidence'),
  fileFilter,
  limits: { fileSize: MAX_SIZE },
});

module.exports = { auditDocUpload, evidenceUpload };
