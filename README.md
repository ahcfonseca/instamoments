# Instamoments

Instamoments is a photo-sharing social network in early development. People will be able to follow accounts, publish photos and filter a chronological feed by vibe. Each photo will have one vibe from six categories — Food, Travel, Nature, Pets, Cars or Architecture.

## Project status

The repository contains a pnpm workspace, a shared strict TypeScript configuration and contribution guidelines. The web app and API have not been scaffolded yet. No database, running containers or environment variables are required to verify the workspace.

## Getting started

Use Node.js 24 and pnpm 12.30.1, as specified in [package.json](./package.json). Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm list -r --depth -1
pnpm exec tsc --version
pnpm exec tsc --showConfig -p tsconfig.base.json
```

The workspace listing currently shows only the private root package, `instamoments`. The lockfile resolves TypeScript 7.0.2. The last command prints the shared compiler settings, including `"strict": true`. It does not type-check application code.

## Planned architecture

| Component | Responsibility |
| --- | --- |
| `frontend/` | Next.js and React will render the interface. Apollo Client will manage interactive feed data. |
| `backend/` | A modular NestJS application will expose a GraphQL API and enforce business rules and permissions. |
| PostgreSQL | Prisma will provide access to accounts, relationships, posts and interactions. |
| Private object storage | An S3-compatible service will store photos and processed image variants. |

The [workspace configuration](./pnpm-workspace.yaml) reserves both application paths. Each application will inherit the [shared TypeScript settings](./tsconfig.base.json).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for naming conventions, code organization, testing and commit guidelines. Keep local credentials out of Git. Document new infrastructure settings in [.env.example](./.env.example) using placeholders.
