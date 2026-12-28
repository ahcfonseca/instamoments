# Contributing to Instamoments

Instamoments uses a pnpm workspace. Create directories as features need them. The paths below describe where new code belongs.

## Local setup

Use Node.js 24 and the pnpm version specified by `packageManager` in [package.json](./package.json). Install dependencies from the repository root.

```sh
pnpm install --frozen-lockfile
```

Use pnpm to change dependencies. Commit `pnpm-lock.yaml` with the affected manifests. Document configuration with placeholders in `.env.example`. Keep credentials in ignored local files or the deployment environment's secret manager.

## Shared validation

Keep portable input rules in `packages/validation`. Both applications import the private workspace package `@instamoments/validation`. It exports erasable TypeScript source for Node.js 24 and the frontend bundler. Keep server configuration, authorization, reserved names and database lookups in the backend.

Infer input types from Zod and use strict objects for write operations. Attach the schema explicitly to each NestJS input. A type annotation alone does not trigger the global pipe. For example, the test-only HTTP controller in `backend/test/e2e/users/validation.e2e-spec.ts` uses `@Body({ schema: createUserSchema })`. Verify GraphQL argument validation separately when implementing the resolver.

Run `pnpm --filter @instamoments/validation test` for schema behavior and `pnpm --filter backend test:e2e` for NestJS integration.

## Language and naming

Write all project files and content in English, including documentation, code, comments, tests, fixtures, commit messages and interface text. Use the English message catalog for UI copy. Preserve user submissions in their original language.

| Item | Convention | Example |
| --- | --- | --- |
| Variables and functions | camelCase | `currentUser`, `createPost()` |
| Classes, interfaces, types and enums | PascalCase | `PostsService`, `Post`, `CreatePostInput`, `PostVisibility` |
| Global constants and environment variables | UPPER_SNAKE_CASE | `MAX_UPLOAD_SIZE`, `DATABASE_URL` |
| Directories | kebab-case | `user-profile/` |
| React components | PascalCase | `PostCard.tsx` |
| Hooks | camelCase with a `use` prefix | `useFeed.ts` |
| Backend files | kebab-case with a role suffix | `create-post.dto.ts`, `posts.service.ts` |
| SQL tables and columns | snake_case | `user_sessions`, `created_at` |

Follow framework conventions for routes and special files such as `page.tsx`, `(protected)/` and `[id]/`.

## Code organization

Both applications inherit [tsconfig.base.json](./tsconfig.base.json). Configure ESLint and Prettier when scaffolding each application. Favor composition, avoid circular dependencies and introduce abstractions only when they have a clear responsibility.

### Frontend

- Use `frontend/src/app/` for routes, layouts and page composition.
- Group components, hooks, GraphQL operations and validation by feature under `frontend/src/features/`. A post card belongs in `features/posts/components/PostCard.tsx`.
- Keep reusable elements in `components/ui/` and `components/layout/`. Shared code must remain independent of individual features.
- Use React for local state, the URL for the active vibe filter and Apollo Client for interactive feed data. Check keyboard navigation and loading, error and empty states.

### Backend

Organize the modular monolith by domain under `backend/src/modules/`. Keep startup code in `main.ts` and module composition in `app.module.ts`.

| Example file | Responsibility |
| --- | --- |
| `users.module.ts` | Register dependencies and export only the services other modules need |
| `dto/create-user.dto.ts` | Define the input contract and validation rules |
| `users.resolver.ts` | Receive GraphQL operations, check access context and delegate to the service |
| `users.service.ts` | Enforce business rules, authorization and transaction boundaries |
| `users.repository.ts` | Encapsulate queries or mappings when the separation adds value |

Simple services may use the database provider directly. Access other domains through their public module interfaces. Check permissions on the server for every protected operation.

## Testing

Cover behavior changes, relevant failures and access restrictions from the first implementation. Organize integration and end-to-end tests by feature.

| Test type | Location |
| --- | --- |
| Backend unit | `*.spec.ts` beside the implementation |
| Frontend unit or component | `*.test.ts` or `*.test.tsx` beside the implementation |
| Backend integration | `backend/test/integration/<domain>/` |
| API end-to-end | `backend/test/e2e/<domain>/` |
| Frontend integration | `frontend/tests/integration/<feature>/` |
| Browser end-to-end | `frontend/tests/e2e/<feature>/` |

Use synthetic data and isolated environments for integration tests. Run affected suites before committing and record any checks you could not complete.

## Commits

Follow Conventional Commits. Group related changes and describe their effect in English.

```text
feat: add post creation
fix: prevent duplicate likes
refactor: extract feed pagination
test: cover user registration
docs: document local development
chore: configure pnpm workspace
```
