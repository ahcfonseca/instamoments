# Local PostgreSQL and Prisma 8

Run these commands from the repository root after installing dependencies.
For a fresh database, copy the root `.env.example` to `.env` and replace the
password placeholder with a unique local password. Leave backend DATABASE_URL
unset until setup generates it. Keep all local environment files private.

```sh
docker compose up -d --wait db
pnpm --filter backend run db:setup
pnpm --filter backend exec prisma db init --no-interactive
pnpm --filter backend run db:permissions
pnpm --filter backend exec prisma db verify
```

Run setup only once per new volume. It creates two login roles and stores
DATABASE_URL in `backend/.env` and MIGRATION_DATABASE_URL in
`backend/.env.migrations`. The CLI uses the migrator. NestJS uses the runtime
role, which can read the contract signature and perform CRUD on future public
tables created by the migrator. Review grants before adding restricted tables.

For an existing setup, start Compose and run `pnpm --filter backend dev`.
Keep both credential files when restarting or replacing containers.

Edit `backend/src/database/contract.prisma` and run
`pnpm --filter backend exec prisma contract emit` to regenerate the JSON and
TypeScript contract. Commit both outputs and migration history. Emitting a
contract does not apply schema changes.
