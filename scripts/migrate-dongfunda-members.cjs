const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { neon } = require('@neondatabase/serverless');

async function migrate() {
  if (process.env.VERCEL_ENV !== 'production' || process.env.DONGFUNDA_MEMBERS_ENABLED !== 'true') return;

  const { DATABASE_URL, DONGFUNDA_RESEND_API_KEY, DONGFUNDA_EMAIL_FROM } = process.env;
  if (!DATABASE_URL || !DONGFUNDA_RESEND_API_KEY || !DONGFUNDA_EMAIL_FROM) {
    throw new Error('DongFunda membership production settings are incomplete.');
  }
  const db = neon(DATABASE_URL);
  const migration = readFileSync(join(__dirname, '../db/migrations/dongfunda-membership.sql'), 'utf8');
  const statements = migration.split(';').map(statement => statement.trim()).filter(Boolean);
  await db.transaction([
    db`SELECT pg_advisory_xact_lock(hashtext('dongfunda_membership_schema'))`,
    ...statements.map(statement => db.query(statement)),
  ]);
  console.log('DongFunda membership schema is ready.');
}

migrate().catch(error => {
  console.error('DongFunda migration failed.', error.code ?? error.name);
  process.exitCode = 1;
});
