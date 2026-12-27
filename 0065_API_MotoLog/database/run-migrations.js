require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/db');

async function runMigrations() {
  const migrationPath = path.join(__dirname, 'migrations', '001_customer_registration.sql');
  try {
    await pool.query(fs.readFileSync(migrationPath, 'utf8'));
    console.log('Customer registration migration applied.');
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

runMigrations();
