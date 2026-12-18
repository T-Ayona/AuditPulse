const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
      }
    : {
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '5432',
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        database: process.env.DB_NAME || 'audit_capa_db',
      }
);

pool.on('connect', () => {
  if (process.env.NODE_ENV !== 'test') {
    console.log('✅ PostgreSQL connected to', process.env.DB_NAME || 'audit_capa_db');
  }
});

pool.on('error', (err) => {
  console.error('❌ PostgreSQL pool error:', err.message);
});

// Test connection on startup
pool.query('SELECT NOW()').then(() => {
  if (process.env.NODE_ENV !== 'test') {
    console.log('✅ Database connection verified');
  }
}).catch((err) => {
  console.error('❌ Database connection failed:', err.message);
  console.error('   Check your PostgreSQL is running and credentials are correct.');
});

module.exports = pool;
