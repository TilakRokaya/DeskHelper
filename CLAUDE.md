# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

An AI-assisted helpdesk: support emails become tickets, Claude classifies them and drafts replies, and agents handle the rest. Only the scaffolding and a health check exist so far. The planning documents describe what is intended, not what is built, so check the code before assuming a library or feature is present.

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

There is no test runner yet. Vitest and Playwright are planned.

## Architecture

Bun workspaces: `client` (React + Vite), `server` (Express) and `shared` (types used by both, imported as `shared`).

- **Bun is only the package manager and script runner; Node.js (24.12+) runs the server.** Do not use Bun runtime APIs such as `Bun.serve`.
- **Node runs the server's `.ts` files directly, with no build step.** In `server` and `shared`, relative imports need the `.ts` extension, type-only imports need `import type`, and non-erasable syntax (enums, parameter properties, namespaces) is not allowed. `shared` exports its TypeScript source, so the same limits apply there.
- **API routes live under `/api`.** In development the client calls relative URLs such as `/api/health`, and Vite forwards them to port 3000. If the server's `PORT` changes, change the proxy in `client/vite.config.ts` too.
- **Server settings** come from `server/.env` (see `server/.env.example`). `CLIENT_ORIGIN` is the one origin CORS allows.
- **Database**: PostgreSQL through Prisma 8, whose API differs a lot from v7 and earlier. Models live in `server/src/prisma/contract.prisma`; `contract.json` and `contract.d.ts` are generated from it and committed. Import the client from `server/src/prisma/db.ts`. After changing models, run `db:emit`, `db:plan --name <name>` and `db:migrate` in `server`. The server checks the connection at startup and needs `DATABASE_URL`.
****