# Instamoments

Instamoments is a photo-sharing social network in early development. People will be able to follow accounts, publish photos and filter a chronological feed by vibe. Each photo will have one vibe from six categories — Food, Travel, Nature, Pets, Cars or Architecture.

## Project status

The repository contains a pnpm workspace, a shared strict TypeScript configuration and contribution guidelines. The Next.js frontend is ready for local development. The API is planned. No database, running containers or environment variables are required to verify the workspace.

## Getting started

Use Node.js 24 and pnpm 12.30.1, as specified in [package.json](./package.json). Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm list -r --depth -1
pnpm exec tsc --version
```

The workspace lists `instamoments` and `frontend`. The compiler should report `Version 5.9.3`. See the [frontend guide](./frontend/README.md) for development and validation commands.

## Planned architecture

| Component | Responsibility |
| --- | --- |
| `frontend/` | Next.js and React will render the interface. Apollo Client will manage interactive feed data. |
| `backend/` | A modular NestJS application will expose a GraphQL API and enforce business rules and permissions. |
| PostgreSQL | Prisma will provide access to accounts, relationships, posts and interactions. |
| Private object storage | An S3-compatible service will store photos and processed image variants. |

The [workspace configuration](./pnpm-workspace.yaml) reserves both application paths. The frontend inherits the [shared TypeScript settings](./tsconfig.base.json).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for naming conventions, code organization, testing and commit guidelines. Keep local credentials out of Git. Document new infrastructure settings in [.env.example](./.env.example) using placeholders.
