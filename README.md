# Bookshelf

A small reading list for books to read, books in progress, and finished books.
Books have a status and optional rating. Each book can have its own notes with
an optional page number. Books and notes can be added, edited, and deleted;
deleting a book also deletes its notes.

The app uses Next.js Server Components for reads and Server Actions for writes.
Both paths call the same `LibraryRepository` contract. The production
implementation uses `pg` to query Heroku Postgres, and `DATABASE_URL` stays on
the server.

## Requirements

- Node.js 22
- npm 10
- A PostgreSQL database for running the app

Install the locked dependencies:

```bash
npm ci
```

## Local database setup

Copy the environment template and set `DATABASE_URL` in `.env.local`:

```bash
cp .env.example .env.local
```

Use a URL in this form, replacing the placeholders with local values:

```text
postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=disable
```

`sslmode=disable` is useful for a local server without TLS. Do not use that
option for Heroku Postgres; the app enables the TLS settings expected by Heroku
when it is absent.

Create the schema and, if the library is empty, insert the synthetic books and
notes:

```bash
npm run db:setup
npm run dev
```

Open http://localhost:3000. The seed step is optional and never replaces an
existing library. To run only the schema migrations, use `npm run db:migrate`;
to run only the seed, use `npm run db:seed`.

## Schema and data access

Versioned SQL files live in `db/migrations`. The migration runner:

- records each applied filename and SHA-256 checksum in `schema_migrations`;
- applies new files in filename order inside a transaction;
- takes a Postgres advisory lock so concurrent releases cannot migrate together;
- skips applied migrations and rejects changes to an already applied file.

`db/seed.sql` contains four synthetic books and three related notes with fixed
timestamps. The seed transaction runs only when both tables are empty and moves
both identity sequences past the seeded ids.

The schema enforces valid statuses, ratings, and page numbers. `notes.book_id`
is a required foreign key to `books.id` with `ON DELETE CASCADE`.

The main implementation files are:

- `lib/library.ts` — record types, input validation, and repository contract
- `lib/repositories/postgres.ts` — SQL implementation used by the app
- `lib/repositories/memory.ts` — in-memory implementation of the same contract
- `lib/server.ts` — the shared server-side Postgres pool and repository
- `app/page.tsx` and `app/books/[id]/page.tsx` — request-time database reads
- `app/actions.ts` — validated database writes and route refreshes

## Heroku deployment

`app.json` declares the Heroku Postgres add-on and the Node.js buildpack. For a
manual deployment, create an app, provision Heroku Postgres, and push the app:

```bash
heroku create
heroku addons:create heroku-postgresql
git push heroku main
```

The add-on supplies `DATABASE_URL`; no database credential belongs in the
repository or in a public environment variable. The root `Procfile` defines:

- `release: npm run db:migrate` so a release cannot finish with a failed or
  partially applied migration;
- `web: npm start` for the Next.js server.

The `postdeploy` script in `app.json` seeds an empty database after the first
successful deployment of review apps and app setups that use that manifest.
For another empty deployed database, run `heroku run npm run db:seed`.

## Offline checks

No Heroku credentials or network connection are needed:

```bash
npm run test:offline
npm run check:offline
```

`test:offline` applies the real migrations to an embedded Postgres database and
runs the same CRUD and relationship contract against both the SQL and in-memory
repositories. It also checks migration reruns, deterministic seeds, sequence
advancement, foreign-key rejection, cascade deletion, database constraints, and
connection-environment selection.

`check:offline` runs ESLint, TypeScript, all offline tests, and a production
build with no database connection. `.github/workflows/check.yml` runs that
command with `DATABASE_URL` explicitly empty. Heroku CI is configured to run the
same command through `app.json`.

Checks run on this working tree:

```bash
npm run check:offline
npm audit
```

The audit completed with no known vulnerabilities. The offline suite does not
open a managed Heroku connection. Heroku add-on provisioning, managed TLS and
network behavior, the release-phase command, and browser CRUD on a deployed
dyno remain untested in this environment and should be checked on deployment.
