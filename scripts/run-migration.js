/**
 * Run migration SQL against Supabase via the service_role client.
 * Usage: node scripts/run-migration.js
 */
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', 'apps', 'api', '.env') });

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function runSQL(sql, label) {
  const { data, error } = await supabase.rpc('', undefined).then(() => null).catch(() => null);
  // supabase-js doesn't have raw SQL. Use the pg REST approach.
  // We'll run statements one at a time via fetch to the Supabase SQL endpoint.

  const res = await fetch(`${process.env.SUPABASE_URL}/pg`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
    body: JSON.stringify({ query: sql }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${label}: ${res.status} ${text}`);
  }

  return await res.json();
}

async function main() {
  console.log('Running migration...');

  const migrationSQL = fs.readFileSync(
    path.join(__dirname, '..', 'apps', 'api', 'supabase', 'migrations', '001_initial_schema.sql'),
    'utf-8'
  );

  try {
    const result = await runSQL(migrationSQL, 'migration');
    console.log('Migration completed successfully');
  } catch (err) {
    console.error('Migration failed:', err.message);
    console.log('\n--- FALLBACK ---');
    console.log('Copy the SQL below and paste it into Supabase SQL Editor:');
    console.log('Dashboard > SQL Editor > New query > Paste > Run');
    console.log('\n' + '='.repeat(60));
    console.log(migrationSQL);
    console.log('='.repeat(60));
  }

  console.log('\nRunning seed...');
  const seedSQL = fs.readFileSync(
    path.join(__dirname, '..', 'apps', 'api', 'supabase', 'seed.sql'),
    'utf-8'
  );

  try {
    const result = await runSQL(seedSQL, 'seed');
    console.log('Seed completed successfully');
  } catch (err) {
    console.error('Seed failed:', err.message);
    console.log('\nAlso paste this seed SQL into the SQL Editor after the migration:');
    console.log('\n' + '='.repeat(60));
    console.log(seedSQL);
    console.log('='.repeat(60));
  }
}

main();
