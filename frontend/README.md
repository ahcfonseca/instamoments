# Instamoments frontend

Run these commands from the repository root after installing the workspace dependencies.

```sh
pnpm --filter frontend dev
```

Open http://localhost:3000. Edit `frontend/src/app/page.tsx` to change the home page.

Run `pnpm --filter frontend storybook` to open the [local component catalog](http://127.0.0.1:6006). See [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) for examples and Figma references.

On Windows x64, install the Microsoft Visual C++ Redistributable (x64) if the native Storybook resolver fails to load.

## Validation

```sh
pnpm --filter frontend lint
pnpm --filter frontend typecheck
pnpm --filter frontend format:check
pnpm --filter frontend test
pnpm --filter frontend build
pnpm --filter frontend build-storybook
```

Type checking generates Next.js route types first. Use `pnpm --filter frontend format` to apply Prettier fixes.

ESLint 9 is a temporary compatibility pin for the import, React and JSX accessibility plugins. Revisit it when their peer ranges support ESLint 10.

Component tests use Jest 29 and React Testing Library. The Jest 30 native resolver failed to load on the development Windows machine. Recheck it before upgrading.
