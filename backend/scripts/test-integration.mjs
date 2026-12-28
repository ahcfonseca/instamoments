import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { Client } from 'pg';

const secret = () => randomBytes(24).toString('hex');
const ownerPassword = secret();
const appPassword = secret();
const project = 'instamoments-test-' + randomBytes(6).toString('hex');

function compose(...args) {
  return execFileSync(
    'docker',
    ['compose', '-f', 'compose.test.yaml', '-p', project, ...args],
    {
      encoding: 'utf8',
      env: { ...process.env, TEST_DB_PASSWORD: ownerPassword },
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  ).trim();
}

try {
  compose('up', '-d', '--wait', '--wait-timeout', '60', 'db');
  const address = compose('port', 'db', '5432');
  if (!/^127\.0\.0\.1:\d+$/.test(address))
    throw new Error('Unexpected test endpoint');
  const target = '@' + address + '/instamoments_test';
  const owner = 'postgresql://test_owner:' + ownerPassword + target;
  const app = 'postgresql://test_app:' + appPassword + target;
  execFileSync(
    process.execPath,
    ['node_modules/prisma/dist/prisma.js', 'db', 'migrate', '--no-interactive'],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        MIGRATION_DATABASE_URL: owner,
        DATABASE_URL: owner,
        DO_NOT_TRACK: '1',
      },
    },
  );

  const client = new Client({ connectionString: owner });
  await client.connect();
  try {
    // The test-only check forces the second INSERT to fail after creating the user.
    await client.query(`
      CREATE ROLE test_app LOGIN PASSWORD '${appPassword}';
      GRANT USAGE ON SCHEMA public, prisma TO test_app;
      GRANT SELECT ON prisma.signatures TO test_app;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO test_app;
      ALTER TABLE password_credentials ADD CONSTRAINT simulate_credential_failure
        CHECK (password_hash <> 'reject-this-test-hash');
    `);
  } finally {
    await client.end();
  }

  execFileSync(
    process.execPath,
    [
      'node_modules/vitest/vitest.mjs',
      'run',
      '--config',
      'vitest.config.integration.ts',
    ],
    {
      stdio: 'inherit',
      env: { ...process.env, DATABASE_URL: app, TEST_DATABASE_URL: app },
    },
  );
} finally {
  compose('down');
}
