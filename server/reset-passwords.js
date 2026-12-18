require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./src/config/db');

async function resetPasswords() {
  const password = 'Password123';
  const hash = await bcrypt.hash(password, 12);
  
  const result = await db.query(
    `UPDATE users SET password_hash = $1, force_password_change = false RETURNING name, email, role`,
    [hash]
  );
  
  console.log(`\n✅ Reset passwords for ${result.rows.length} users:\n`);
  result.rows.forEach(u => {
    console.log(`   ${u.role.padEnd(10)} | ${u.email.padEnd(30)} | Password123`);
  });
  
  await db.end();
  console.log('\n✅ Done! All users can now log in with password: Password123\n');
}

resetPasswords().catch(e => {
  console.error('❌ Error:', e.message);
  process.exit(1);
});
