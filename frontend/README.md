# Instamoments frontend

Run these commands from the repository root after installing the workspace dependencies.

```sh
pnpm --filter frontend dev
```

Open http://localhost:3000. Edit `frontend/src/app/page.tsx` to change the home page.

## Validation

```sh
pnpm --filter frontend lint
pnpm --filter frontend typecheck
pnpm --filter frontend format:check
pnpm --filter frontend build
```

Type checking generates Next.js route types first. Use `pnpm --filter frontend format` to apply Prettier fixes.

ESLint 9 is a temporary compatibility pin for the import, React and JSX accessibility plugins. Revisit it when their peer ranges support ESLint 10.
