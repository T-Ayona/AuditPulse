require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

// Validate required env vars
const required = ['DATABASE_URL', 'JWT_SECRET', 'GEMINI_API_KEY', 'EMAIL_USER', 'EMAIL_PASS'];
const missing = required.filter(k => !process.env[k]);
if (missing.length > 0) {
  console.error('❌ Missing required environment variables:', missing.join(', '));
  process.exit(1);
}

const app = express();

const normalizeOrigin = (url) => (url ? url.trim().replace(/\/+$/, '') : '');
const allowedOrigins = [
  normalizeOrigin(process.env.APP_URL),
  'https://audit-pulse-nine.vercel.app',
  'http://localhost:5173',
].filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);

    const normalized = normalizeOrigin(origin);
    const isVercelPreview = /^https:\/\/audit-pulse[a-z0-9-]*\.vercel\.app$/i.test(normalized);

    if (allowedOrigins.includes(normalized) || isVercelPreview) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
};

// CORS & Security (placed before all routes)
app.use(cors(corsOptions));
app.options('/{*splat}', cors(corsOptions));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Auth rate limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, error: { code: 'RATE_LIMIT', message: 'Too many requests' } },
});

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'Audit CAPA System API is running', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/v1/auth', authLimiter, require('./routes/auth.routes'));
app.use('/api/v1/users', require('./routes/users.routes'));
app.use('/api/v1/departments', require('./routes/departments.routes'));
app.use('/api/v1/templates', require('./routes/templates.routes'));
app.use('/api/v1/audits', require('./routes/audits.routes'));
app.use('/api/v1/findings', require('./routes/findings.routes'));
app.use('/api/v1/capas', require('./routes/capas.routes'));
app.use('/api/v1/ai', require('./routes/ai.routes'));
app.use('/api/v1/dashboard', require('./routes/dashboard.routes'));
app.use('/api/v1/notifications', require('./routes/notifications.routes'));
app.use('/api/v1/export', require('./routes/export.routes'));

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` } });
});

// Global error handler
app.use(require('./middleware/errorHandler'));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 API base: http://localhost:${PORT}/api/v1`);

  // Start cron jobs
  try {
    require('./services/cron.service').startCronJobs();
  } catch (e) {
    console.error('Cron startup error:', e.message);
  }
});

module.exports = app;
