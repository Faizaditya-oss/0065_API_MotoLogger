require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/db');

async function runMigration() {
  const migrationPath = path.join(__dirname, 'migrations', '002_customer_deactivation.sql');
  try {
    await pool.query(fs.readFileSync(migrationPath, 'utf8'));
    console.log('Customer deactivation migration applied.');
  } catch (error) {
    console.error('Customer deactivation migration failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

runMigration();
