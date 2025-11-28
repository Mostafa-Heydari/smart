const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

async function updatePassword() {
  const hash = await bcrypt.hash('password', 10);
  console.log('Generated hash:', hash);
  
  const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'smart_room_manager',
    user: 'postgres',
    password: 'postgres',
  });
  
  try {
    const res = await pool.query(
      'UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING email, password_hash',
      [hash, 'test@example.com']
    );
    console.log('✅ Updated user:', res.rows[0].email);
    console.log('Hash stored:', res.rows[0].password_hash);
  } catch (e) {
    console.error('❌ Error:', e.message);
  } finally {
    pool.end();
  }
}

updatePassword();
