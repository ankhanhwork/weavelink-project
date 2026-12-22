# WeaveLink

**Group B · DBIZ3 · VJCBI College, Foreign Trade University**

WeaveLink is a made-to-order garment platform for Dony. Businesses and individual buyers can explore garment bases, customize artwork, request design help and follow their orders. Dony staff use a separate CRM to manage leads, quotes, contracts, production and reporting. The project demonstrates the handoff from a customer design to a staff-managed order using classroom demo data and simulated payments.

## Production and demo

| Entry point | Link |
| --- | --- |
| Customer Storefront | [Open Storefront](https://weavelink-storefront.vercel.app/) |
| Staff CRM | [Open Staff sign-in](https://weavelink-staff.vercel.app/staff/login) |
| User guide and grading accounts | [WeaveLink user guide](docs/weavelink-guideline.md) |
| Team demo videos | [Video directory](docs/video.md) |

## Run locally

Prerequisites are **Node.js 24 LTS** and **npm 11**. Run these commands from the repository root. On Windows, clone with `git clone -c core.longpaths=true` because some test evidence paths are long.

```sh
npm ci
```

Install, type check, build and tests run without a database. Without one, only the static public pages open: the catalogue list, sign-in and orders need it. To grade those flows, use the Production links and grading accounts above.

For database-backed flows, copy `.env.example` to a root `.env` and populate the variables for the authorized classroom or development environment. Use the restricted `weavelink_web` runtime database login. Configure Supabase Auth, the runtime database and the exact local origins.

```dotenv
STOREFRONT_ORIGIN=http://localhost:3000
STAFF_ORIGIN=http://localhost:3001
```

Use [the data package](data/README.md), [Supabase migrations](supabase/migrations/) and the [current development plan](docs/build/development-plan.md) when provisioning a separate database. Verify seed compatibility with the migration baseline before importing. Product AI uses separately configured n8n workflows. Email delivery depends on the environment settings.

Start each app in its own terminal.

```sh
npm run dev:storefront
```

```sh
npm run dev:staff
```

Open [Storefront on port 3000](http://localhost:3000) and [Staff CRM on port 3001](http://localhost:3001/staff/login). For the already configured deployments and grading accounts, use the [user guide](docs/weavelink-guideline.md).

## Verify the code

```sh
npm run typecheck
npm run build
npm test
```

Run the build before the test suite. The HTTP smoke tests start both built apps. For browser journeys, integration tests, test data and known open cases, see the [test plan](docs/testing/test_plan.md) and [system test report](docs/testing/test_report.md).

## Repository structure

| Path | Purpose |
| --- | --- |
| `apps/storefront` | Customer-facing Next.js app |
| `apps/staff` | Staff CRM Next.js app |
| `packages/auth`, `packages/domain` | Shared authentication and business logic |
| `supabase`, `data` | PostgreSQL migrations, migration-backed data checks, ERD and synthetic seed |
| `integrations/n8n` | Portable product AI workflows and setup instructions |
| `tests`, `docs/testing` | Automated tests, case registers and verification evidence |

Storefront and Staff deploy as separate Vercel projects. Automatic deployments run from `main`. Refer to the [current architecture and task list](docs/build/development-plan.md) for the release configuration and boundaries.

## How the spec and the code relate

The specification came first (`docs/spec/`, 24 September 2026) and the first application code followed (28 October 2026). On 22 December 2026 the specs were synced to the released website with the lecturer's and the owner's permission. Differences, questions and owner answers are recorded in [spec-sync](docs/build/spec-sync.md).

## Final submission

| Item | Evidence |
| --- | --- |
| Product scope | [PRD and MVP priorities](docs/prd.md) |
| Specification and screens | [Spec Document](docs/spec/README.md) · [Screen catalogue](docs/spec/docs/screen-list.md) |
| Data model and ERD | [Data package](data/README.md) · [ERD source](data/03-erd.mmd) |
| AI-native process and traceability | [Agent instructions](AGENTS.md) · [Constitution](.specify/memory/constitution.md) · [Development plan, tasks and requirement coverage](docs/build/development-plan.md) · [Build log](docs/build/build-log.md) |
| Testing and validation | [Test plan](docs/testing/test_plan.md) · [System test report](docs/testing/test_report.md) · [User feedback](docs/testing/test_report.md#exploratory-feedback-from-users) |
| AI usage and contributions | [Final AI usage log](docs/ai-usage-log.md) · [Team sheet](docs/team-sheet.md) |
| Demo and instructions | [User guide](docs/weavelink-guideline.md) · [Demo videos](docs/video.md) |
