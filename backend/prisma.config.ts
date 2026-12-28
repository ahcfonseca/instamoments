import { defineConfig } from '@prisma/orm-postgres/config';
import { config } from 'dotenv';
import { definePrismaConfig } from 'prisma/config';

config({ path: '.env.migrations', quiet: true });
const connection = process.env.MIGRATION_DATABASE_URL;

export default definePrismaConfig({
  orm: defineConfig({
    contract: './src/database/contract.prisma',
    migrations: { dir: './migrations' },
    db: connection ? { connection } : {},
  }),
});
