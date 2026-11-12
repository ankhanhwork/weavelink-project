# WeaveLink

Group B · DBIZ3 · VJCBI College, Foreign Trade University.

Read [AGENTS.md](AGENTS.md) before working in this repository.

## Sources and plan

- [Product specifications](docs/spec/README.md): approved module behavior and screens.
- [MVP priorities](docs/prd.md): course release priorities; the full roadmap includes all specified modules.
- [Data package](data/README.md): logical models, SQLite validation and synthetic seed.
- [Development plan](docs/build/development-plan.md): approved stack, architecture, roadmap and current tasks.
- [Build log](docs/build/build-log.md): implementation and verification evidence.

The root `specs/` workflow has been replaced by the consolidated development plan. The current stack is documented in the [development plan](docs/build/development-plan.md). `.specify/` and installed skills remain as reference tooling; do not run their legacy generators to recreate feature folders.

## Local quickstart

Prerequisites: Node.js 24 LTS and npm 11. The lockfile was created with npm 11.12.1. Python/uv are needed only for the existing data tools.

From the repository root:

```sh
npm ci
```

Run each app in a separate terminal:

```sh
npm run dev:storefront
```

```sh
npm run dev:staff
```

Open Storefront at `http://localhost:3000` and Staff CRM at `http://localhost:3001`. Customer sign-in is at `/login`, registration at `/sign-up`, the demo catalog at `/catalog`, and Staff sign-in at `/staff/login`. Most other business routes remain unreleased.

The public pages and tests run without secrets. Successful sign-in needs a configured runtime database connection. Both apps read the root `.env` locally; start with the variable names in `.env.example` and preserve any existing values. `DATABASE_URL` must use the restricted `weavelink_web` login, never `postgres`; do not send the connection string or password in chat. Set `STOREFRONT_ORIGIN` and `STAFF_ORIGIN` to exact origins without a trailing slash. On Vercel, configure these variables separately for each project. Next.js generates ignored `next-env.d.ts` and `.next/` output locally.

## Verification

```sh
npm run typecheck
npm run build
npm test
```

Tests cover the shared security helpers, HTTP contracts with mocked DB transport, and both production servers. Production HTTP checks verify portal isolation, CSRF, unauthenticated sessions, safe dependency failures, logout cookie clearing and unreleased-route 404s. They explicitly clear DATABASE_URL so CI never connects to a developer database. Run `npm run build` before `npm test`: the production HTTP checks start the built servers, and without a build two scaffold tests fail with `ECONNRESET`. GitHub Actions runs the same checks on pull requests and pushes to main. The mocked HTTP tests are not proof of a successful real Supabase login.

To run a production build manually:

```sh
npm run start --workspace=@weavelink/storefront -- --port 3000
npm run start --workspace=@weavelink/staff -- --port 3001
```

Use separate terminals for the two long-running commands.

## Vercel setup

Import the same Git repository as two Vercel projects:

| Project | Root Directory | Framework | Node.js | Build command |
|---|---|---|---|---|
| Storefront | `apps/storefront` | Next.js | 24.x | `npm run build` |
| Staff CRM | `apps/staff` | Next.js | 24.x | `npm run build` |

Use npm workspace detection with the root lockfile. If configuring the install command explicitly from an app root, use `npm ci --prefix ../.. --include=dev`. Keep the Next.js output directory default. Configure a separate domain and environment variables for each project; preview projects have been created; the owner will configure and deploy from GitHub. See [Vercel's monorepo documentation](https://vercel.com/docs/monorepos).

Do not connect preview builds to production data or use production payment callbacks. A later migration must run once through a separate release step, never automatically from both app builds.

## Current limitations

Eleven migrations have been applied to the development Supabase project: private identity/session and verification foundations, and catalog product/version/option tables. SQL tests passed against PostgreSQL 17.11 with rollback-only fixtures; Security Advisor reported no findings. See [the development plan](docs/build/development-plan.md) for exact contracts and verification evidence.

To repeat database tests, run the complete `supabase/tests/identity_session.sql`, `login_limits.sql`, `verification_outbox.sql`, and `customer_verification.sql` files through MCP or the project's SQL Editor as an administrator. Each uses BEGIN/ROLLBACK and leaves no fixture rows. The development plan lists the CLI command and required permissions. These SQL tests are separate from `npm test` and are not yet part of GitHub CI.

The shared backend code implements salted scrypt password verification, secure host-only cookies, exact-origin CSRF protection, allowlisted redirects, session lookup and logout. The development runtime now connects through the confirmed Session pooler using `weavelink_web`, with TLS certificate and hostname verification against the bundled public Supabase CA. Its password lives only in ignored `.env`; activate and provision credentials separately for a new environment. Do not copy development credentials into production.

Two synthetic seed identities are provisioned in the development database: Customer `demo.user07@example.invalid` and SalesAdmin `demo.user01@example.invalid`. Their generated passwords are in local `.env` under `DEMO_CUSTOMER_PASSWORD` and `DEMO_STAFF_PASSWORD`. Seed files remain unchanged. With both local apps running on the configured origins, run `npm run test:auth:live` to verify real HTTP login, session capability, portal isolation, revocation and repeated logout. This explicit check requires those development accounts, leaves revoked session/limiter records, and never runs in the default test suite or CI. It does not test browser cookie handling or the unreleased landing pages.

Registration and verification routes and screens, an outbox delivery worker, and a 10 registrations/IP/hour limit are implemented. Delivery is **not operational** until a protected scheduler calls the Staff worker endpoint and Resend is configured. The Resend test sender is restricted to the account owner; a verified sending domain is needed for other recipients. The worker needs `RESEND_API_KEY`, `RESEND_FROM`, `OUTBOX_WORKER_SECRET`, `AUTH_TOKEN_DERIVATION_KEY`, `DATABASE_URL`, and `STOREFRONT_ORIGIN` in its server environment. Keep values in Vercel environment settings, never Git. Keep the derivation key consistent with the storefront until queued events are handled.

The development database contains six synthetic products, three Published. `/catalog` and `/products/[id]` display Published products and clearly labelled demo illustrations; images are served from the storefront project, not Supabase Storage. Staff catalog management, product lifecycle enforcement, additional filters/search, recovery/reset, invitations, n8n scheduling, and most other modules remain to be built. `python tools/check_catalog_seed.py` produces rollback-only SQL; `--apply-demo` is intended only for a verified empty development catalog. See the development plan before running it. The identity authority is the application's first-party User/Session model, not Supabase Auth.
