# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

An AI-assisted helpdesk: support emails become tickets, Claude classifies them and drafts replies, and agents handle the rest. Only the scaffolding, sign-in and an empty home page exist so far. The planning documents describe what is intended, not what is built, so check the code before assuming a library or feature is present.

- `project-scope.md`: features, what is out of scope, and the 8 build phases
- `tech-stack.md`: chosen libraries, and the phase that introduces each one
- `implementation-plan.md`: numbered tasks per phase, "done when" checks, and open questions

These three share the same phases. When a decision changes one, update the others.

## Library documentation: always use Context7

Before writing or changing code, configuration or commands that use a library, framework, SDK or CLI tool, fetch its current documentation with the Context7 MCP tools. Do this even for familiar libraries: this project uses recent major versions (React 19, Vite 8, Express 5, TypeScript 7) whose APIs differ from older examples.

1. Check the installed version in the relevant `package.json`.
2. Call `resolve-library-id`, then `query-docs` with that version and one specific topic per query.
3. Follow the fetched documentation over memory. If Context7 is unavailable or has no match, say so instead of guessing silently.

Not needed for plain TypeScript logic, or for edits that only reuse library APIs already in the code.

## Commands

Run from the repository root:

```sh
bun install
bun run dev         # client on :5173, API on :3000
bun run typecheck   # all workspaces
bun run lint        # client only (oxlint)
bun run build       # type check, then build the client
bun run start       # API only; does not serve the built client
```

For one workspace: `bun run --filter server typecheck`. To add a dependency, run `bun add <package>` inside that workspace's folder, not at the root.

**Always use the `playwright-test-writer` agent to write, change or fix end-to-end tests.** When the user asks for one, start that agent with the Agent tool instead of writing the test yourself; no further permission is needed. Its file, `.claude/agents/playwright-test-writer.md`, holds the testing instructions. Vitest, for logic and API tests, is planned.

## Architecture

Bun workspaces: `client` (React + Vite), `server` (Express), `shared` (types used by both, imported as `shared`) and `e2e` (Playwright).

- **Bun is only the package manager and script runner; Node.js (24.12+) runs the server.** Do not use Bun runtime APIs such as `Bun.serve`.
- **Node runs the server's `.ts` files directly, with no build step.** In `server` and `shared`, relative imports need the `.ts` extension, type-only imports need `import type`, and non-erasable syntax (enums, parameter properties, namespaces) is not allowed. `shared` exports its TypeScript source, so the same limits apply there.
- **API routes live under `/api`.** In development the client calls relative URLs such as `/api/health`, and Vite forwards them to port 3000. If the server's `PORT` changes, change the proxy in `client/vite.config.ts` too.
- **Server settings** come from `server/.env` (see `server/.env.example`). `CLIENT_ORIGIN` is the one origin CORS allows.
- **Authentication**: Better Auth with email and password, configured in `server/src/auth.ts` and mounted at `/api/auth` in `server/src/index.ts`. Its handler must stay above any body parser such as `express.json()`. Sessions are stored in the database. Public sign-up is disabled; `bun run db:seed` in `server` creates one user, the admin, from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. Roles are the Prisma `Role` enum (`ADMIN`, `AGENT`; default `AGENT`), imported from `server/src/prisma/generated/enums.ts`; `Role` in `shared` must match it. Users cannot set their own role through the auth API. Better Auth limits sign-in attempts per client address in production only; `setClientIp` (`server/src/middleware/client-ip.ts`) supplies that address and must stay above the auth handler. Behind a proxy, `TRUSTED_IP_HEADER` must name the header the proxy overwrites.
- **Client pages**: React Router in declarative mode, with routes in `client/src/App.tsx` and one file per page in `client/src/pages`. Put signed-in pages inside the `AppLayout` route, which shows the navbar and redirects signed-out visitors to `/login`. Put admin-only pages inside the `AdminRoute` route within it, which sends agents to `/`. This is for convenience only; `requireAuth` on the server is what protects data.
- **Client session**: use `authClient` from `client/src/lib/auth-client.ts`. Sign-in and sign-out redirects follow `useSession()`; do not call `navigate` after them, because the session may not have updated yet. Do not hide pages on `isPending`: when signed out it turns true again on every refetch (such as window focus), which would clear forms. `App` already waits for the first check.
- **Client styling**: Tailwind CSS 4 (no config file; the theme is in `client/src/index.css`) and shadcn/ui on Base UI, light mode only. Add components with `bunx shadcn@latest add <name>` in `client`; they are generated into `client/src/components/ui`. `@/` is an alias for `client/src/`, set in both `vite.config.ts` and the tsconfig files.
- **Protected API routes**: `requireAuth` (`server/src/middleware/require-auth.ts`) guards every `/api` route registered below it in `server/src/index.ts`; signed-out requests get a 401. Add new routes below that line, and only public ones above it. Read the user from `res.locals.user`, typing the response as `Response<Body, AuthLocals>`.
- **Database**: PostgreSQL through Prisma 7 (pinned to v7: do not upgrade to v8, whose API is different). Models live in `server/src/prisma/schema.prisma`, migrations in `server/src/prisma/migrations` (committed). The client in `server/src/prisma/generated` is git-ignored and generated by `bun install`. Import the client from `server/src/prisma/db.ts`. After changing models, run `bun run db:migrate --name <name>` and then `bun run db:generate` in `server`; v7 does not generate the client on migrate. The server checks the connection at startup and needs `DATABASE_URL`.
****