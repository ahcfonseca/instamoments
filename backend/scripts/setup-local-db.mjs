import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { Client } from 'pg';

const root = parseEnv(readFileSync('../.env', 'utf8'));
const port = Number(root.POSTGRES_PORT || 5433);
if (root.POSTGRES_DB !== 'instamoments' || !root.POSTGRES_PASSWORD) {
  throw new Error('Check the local Compose settings in ../.env');
}

function localUrl(file, key, role) {
  const prefix = 'postgresql://' + role + ':';
  const suffix = '@127.0.0.1:' + port + '/instamoments';
  const settings = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
  const url =
    settings[key] ?? prefix + randomBytes(24).toString('hex') + suffix;
  const password = url.slice(prefix.length, -suffix.length);
  if (url !== prefix + password + suffix || !/^[a-f0-9]{48}$/.test(password)) {
    throw new Error('Unexpected local configuration for ' + key);
  }
  if (!(key in settings)) {
    appendFileSync(file, '\n' + key + '=' + url + '\n', { mode: 0o600 });
  }
  return password;
}

const admin = new Client({
  host: '127.0.0.1',
  port,
  user: root.POSTGRES_USER,
  password: root.POSTGRES_PASSWORD,
  database: 'instamoments',
  connectionTimeoutMillis: 5000,
});

try {
  await admin.connect();
  await admin.query('BEGIN');
  for (const [role, file, key] of [
    ['instamoments_migrator', '.env.migrations', 'MIGRATION_DATABASE_URL'],
    ['instamoments_app', '.env', 'DATABASE_URL'],
  ]) {
    const existing = await admin.query(
      'SELECT 1 FROM pg_roles WHERE rolname = $1',
      [role],
    );
    if (existing.rowCount) {
      throw new Error('Role already exists. No permissions changed.');
    }
    const password = localUrl(file, key, role);
    // Role names are fixed above and passwords are restricted to hexadecimal.
    await admin.query(`CREATE ROLE ${role} LOGIN PASSWORD '${password}'`);
  }
  await admin.query(`
    GRANT CREATE ON DATABASE instamoments TO instamoments_migrator;
    GRANT USAGE, CREATE ON SCHEMA public TO instamoments_migrator;
    GRANT USAGE ON SCHEMA public TO instamoments_app;
    ALTER DEFAULT PRIVILEGES FOR ROLE instamoments_migrator IN SCHEMA public
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO instamoments_app;
    ALTER DEFAULT PRIVILEGES FOR ROLE instamoments_migrator IN SCHEMA public
      GRANT USAGE ON SEQUENCES TO instamoments_app;
  `);
  await admin.query('COMMIT');
  console.log('Local database roles created.');
} catch (error) {
  await admin.query('ROLLBACK').catch(() => {});
  throw new Error(
    error.code ? 'Database setup failed: ' + error.code : error.message,
  );
} finally {
  await admin.end();
}
