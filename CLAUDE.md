@AGENTS.md

# Novelle

A web app for reading and publishing novels in Burmese. Next.js (App Router) on Cloudflare Workers through OpenNext, Prisma on Cloudflare D1. `novel-translator/` is a separate command-line tool with its own [CLAUDE.md](novel-translator/CLAUDE.md).

## Commands

```bash
npm run dev            # http://localhost:3000
npx vitest run tests   # app tests
npx tsc --noEmit       # typecheck
npm run build          # production build
npm run deploy         # build the Worker and deploy to Cloudflare (ask first)
```

- Use `npx vitest run tests`, not `npm test`. The latter also picks up the translator's tests, which use `node:test` and fail under Vitest.
- Database tests write to `data/test.sqlite`. Create `data/` if it is missing.
- `npm run build` rewrites `next-env.d.ts`. Do not commit that change by accident.

## Databases

**The remote D1 database holds real data.** Check which database a command targets before running it.

- `npm run dev`: set by `remoteBindings` in `next.config.ts`. `false` uses the local D1 in `.wrangler/`. `true` uses the remote database and needs `npx wrangler login`.
- `npm run seed` and `npm run admin -- <email>`: **remote by default**, whatever `next.config.ts` says. They use a local file only when `DATABASE_URL` starts with `file:`. Seeding deletes and recreates the sample novels.

Point the scripts at the local D1 (PowerShell):

```powershell
$env:DATABASE_URL = "file:" + (Get-ChildItem .wrangler\state\v3\d1\miniflare-D1DatabaseObject\*.sqlite | Where-Object Name -ne 'metadata.sqlite').FullName
```

Set up an empty local D1 by running each `prisma/migrations/*/migration.sql` in name order:

```bash
npx wrangler d1 execute novels --local --file=<path to migration.sql>
```

`20261127010000_source_import` reports `duplicate column name` on a fresh database because the init migration already has those columns. Then seed. Sample accounts and their password are in `scripts/seed.ts`.

### Changing the schema

1. Edit `prisma/schema.prisma`.
2. Add `prisma/migrations/<timestamp>_<name>/migration.sql`.
3. Add that path to `laterMigrations` in `src/db/file.ts`, or tests and scripts will not apply it.
4. Run `npx prisma generate`. The client goes to `src/generated/` (ignored by git).

## Layout

- `src/app/` routes and components. Signed-in pages are under the `(reader)` route group, including `write/` (authors) and `admin/`.
- `src/controllers/` Server Actions and API handlers: read the request, check access, call a service, revalidate or redirect.
- `src/services/` business logic. Functions take the database as their first argument so tests can pass a SQLite one.
- `src/db/` `client.ts` (D1, for the app), `file.ts` (SQLite, for tests and scripts), `memory-cache.ts`.
- `src/types/` shared types. `tests/` mirrors the services.

## Conventions

- Pages call `requireUser()`. Admin pages also call `forbidden()` unless `role === "admin"`. Roles are `user`, `author` and `admin`; `canWrite()` covers the last two.
- Services return `{ ok: true, ... }` or `{ ok: false, error }` instead of throwing for expected failures.
- Readers only see a novel or chapter that is not `hidden` and has Burmese text (`titleMy`, `bodyMy`).
- The novel catalog and genre list are cached in memory for 60 seconds. A write that changes them must call `forget(libraryCatalogKey)` or `forget(genreListKey)`.
- Database ids and timestamps are `BigInt`. Convert with `Number()` before returning them from a service.
- Styles are plain CSS in `src/app/globals.css`. There is no CSS framework.
- `POST /api/chapters` takes chapters from the translator, authorised by the `PUBLISH_TOKEN` binding.

## Design

The UI follows the "Novels Web App" design canvas. Not built, because each needs backend work: password reset, email verification, Google sign-in, chapter unlocking, daily credit claims, translation review, novel reports and takedowns, the admin dashboard and novels screens, and suspending users.

Do not let sign-up grant the `author` role without the owner's decision, even though the design offers that choice.
