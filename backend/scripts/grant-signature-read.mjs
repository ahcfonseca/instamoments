import { Client } from 'pg';

const url = new URL(process.env.MIGRATION_DATABASE_URL);
if (url.hostname !== '127.0.0.1' || url.pathname !== '/instamoments') {
  throw new Error('Expected the local Instamoments database.');
}

const client = new Client({ connectionString: url.href });
await client.connect();
try {
  await client.query(`
    GRANT USAGE ON SCHEMA prisma TO instamoments_app;
    GRANT SELECT ON prisma.signatures TO instamoments_app;
  `);
} finally {
  await client.end();
}
