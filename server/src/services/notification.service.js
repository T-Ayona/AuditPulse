const db = require('../config/db');

const create = async (userId, type, title, message, relatedId = null, relatedType = null) => {
  if (!userId) return;
  try {
    await db.query(
      `INSERT INTO notifications (user_id, type, title, message, related_id, related_type) VALUES ($1,$2,$3,$4,$5,$6)`,
      [userId, type, title, message, relatedId, relatedType]
    );
  } catch (err) {
    console.error('Notification create error:', err.message);
  }
};

module.exports = { create };
