# AGENTS.md

Instructions for every AI coding agent working in this repository
(Claude Code, Codex, and Antigravity). Humans: keep this file short, factual,
and current.

Read this file first at the start of every task. Before doing the requested work, always read `docs/build/development-plan.md` (current handoff, roadmap and active tasks), then the newest entries and relevant checkpoints in `docs/build/build-log.md`. Identify the current project step, verified work, open gates and next authorized slice before editing code; do not rely on chat memory or an older checkpoint. After completing an important step, append its results, checks and remaining work to the build log and update the development plan when status, decisions or next steps change.

Infer and carry out the best approach within the requested scope, following the written project documents. Continue through implementation and necessary verification, then report what changed. Stop and ask only when a necessary decision cannot safely be inferred, required access or authorization is missing, or business requirements conflict or leave essential behavior undefined. The team studies business and is not expected to make coding decisions: resolve routine technical choices yourself and explain necessary questions in plain language, focusing on business behavior and impact.

For every request to write or change code, read `.agents/skills/ponytail/SKILL.md` before coding and apply it (default: full). Do not rely only on a previous chat or a globally installed copy; this repository copy is shared with every member.

## 1. Project

- Product: `WeaveLink`, team `Group B`, course DBIZ3, VJCBI College, Foreign Trade University.
- Current step: R0–R9 are built; R10 (integration, regression and handover) is in progress. Payment is internally simulated; the only business emails are order placed and delivery verified. Read the current handoff in `docs/build/development-plan.md` before choosing the next slice.
- Source of truth for approved product requirements: `docs/prd.md` (MVP scope) and `docs/spec/` (Spec Document from Session 4).
- Implementation stack, roadmap, current tasks and evidence belong in `docs/build/development-plan.md` and `docs/build/build-log.md`. Do not create a root `specs/` folder or duplicate baseline specifications.
- Source of truth for data: `data/` (data model and seed package from Session 5).

## 2. Tech stack

- Approved: Next.js App Router, React, TypeScript and HTML/CSS; npm workspaces; Supabase PostgreSQL/Storage, n8n and Vercel. Exact versions and pending integration decisions are in `docs/build/development-plan.md`.
- Two apps: `apps/storefront` and `apps/staff`, each with its own domain, Vercel project and Root Directory. Share domain logic only when needed; never copy business rules between apps.
- The scaffold is authorized. Supabase Auth, migrations and provider workflows need their own verified implementation slice; a working scaffold does not mean those integrations are ready.
- AI coding agents use the connected Supabase and n8n MCP tools for authorized service work. Before operations on either service, discover the current tools and perform a read-only check of the required connection and its target account/project/environment. Tool availability alone is not proof of access. If missing, disconnected or unauthorized, ask the user to connect/reconnect that service and pause dependent operations; independent local work may continue. A connection does not grant permission for unrelated changes. Vercel MCP checks are not required for routine development or local testing.
- n8n Cloud trial budget supplied by the owner: 14 days, 1,000 executions and USD 2 AI credit. Before workflow tests, verify remaining trial time, executions and applicable AI credit; plan the smallest test batch, prefer local validation, avoid unnecessary polling/retries, and record actual usage or mark it unknown. Do not assume a new session resets the allowance or that AI credit covers every provider. Keep workflows on n8n and their portable local backups synchronized under rule 8 so migration remains possible after expiry.

## 3. Commands that are safe to run

- `uv run tools/check_env.py --repo` : environment and repository check.
- `uv run data/seed/generate_seed.py` : regenerates the seed data; must finish with every integrity assertion passing.
- `git status`, `git diff` : always allowed.
- `npm ci`, `npm run typecheck`, `npm run build`, `npm test`: install locked dependencies and verify both apps.
- `npm run dev:storefront`, `npm run dev:staff`: run the two local apps.

## 4. Hard rules

1. Never edit files under `docs/spec/` or `data/` unless the human asks for that change in the current prompt. A requested spec sync (`docs/build/spec-sync-runner.md`) or applying owner answers from `docs/build/spec-sync.md` counts as asking, for the files those tasks name.
2. Follow the approved written requirements; never invent business rules. If business requirements conflict, or an essential business rule is missing or ambiguous, stop the affected work, cite the relevant documents and ask the human to decide. Resolve routine technical details independently within those requirements.
3. Never put real personal data in the repository. Seed data is synthetic only.
4. Never write secrets (API keys, passwords, tokens) into any file. Secrets live in `.env`, which is git-ignored. One exception, kept at Long's request on 2026-12-22: the synthetic demo accounts in `docs/weavelink-guideline.md`, because the lecturer needs them to grade.
5. Never run `git reset --hard`, `git clean` or delete files without asking first. Git branch creation and `git push` to the user-requested branch are authorized when the user explicitly requests the branch/PR workflow; never force-push.
6. After any change, show the list of changed files and a one-line reason for each.
7. Change only the files the current task needs. Never reformat, rename or reorder files you were not asked to touch.
8. After creating or modifying any n8n workflow, synchronize its portable JSON in `integrations/n8n/` before reporting completion. Preserve nodes, connections, parameters and execution settings; omit credential bindings, secrets, pin/execution data and personal data, and save the portable copy as inactive. Keep an existing SDK source aligned when applicable. For account migration, first read `integrations/n8n/account-migration.vi.md` and verify the destination through the currently connected MCP; historical URLs are not live configuration.

## 5. Repository map

| Path | Owner | Content |
|---|---|---|
| `docs/prd.md` | humans | Approved MVP scope and PRD (read-only for agents except under rule 1) |
| `docs/spec/` | humans | Module and screen specifications (read-only for agents except under rule 1) |
| `data/` | humans | Data model, seed generator, seed files (read-only for agents except under rule 1) |
| `docs/env/` | humans | Environment Readiness Report |
| `.specify/` | Spec Kit | Templates, scripts, constitution |
| `.agents/` | AI coding agent | Workspace rules and Spec Kit skills |
| `tools/` | humans | Helper scripts |
| `apps/storefront/`, `apps/staff/` | team | Independently deployed websites |
| `docs/build/development-plan.md` | team | Approved stack, implementation roadmap and active tasks |

## 5.1 Requirements and feature documents

- Read `docs/prd.md` and the relevant files in `docs/spec/` before specifying or implementing a product feature.
- Keep approved baseline requirements in `docs/prd.md` and `docs/spec/` unchanged unless the human explicitly requests a change to those files (rule 1).
- Use `docs/build/development-plan.md` for current decisions, roadmap, source references, active tasks, test plans and unresolved decisions; append execution history, actual test results and evidence to the shared `docs/build/build-log.md`. Do not duplicate run-by-run history in the plan. Requirements still come from `docs/spec/`, data from `data/`, and MVP release priorities from `docs/prd.md`.
- Build the full specified system, including post-MVP features. MVP-only behavior must be distinguished from full-system rules and existing accepted snapshots must be preserved.
- `.specify/` and the installed Spec Kit skills are retained reference tooling. Their default `specs/`, snapshot and multi-document generation workflow is retired for this project. Adapt useful planning/test-first steps to the consolidated plan; do not run legacy generators or `tools/start_feature.py` to create feature folders.

## 6. Conventions

- Before starting implementation, create a new branch from `dev`. Always switch to `dev` and pull its latest remote version with `git pull --ff-only` before creating the branch; if the pull fails or local changes prevent a safe switch, resolve the blocker without discarding work. Keep `dev` available for ongoing development; do not use `main` as the development base. Merge reviewed changes through `dev`, then merge approved releases into `main` for Production.
- Branch names: `dev-<member-initials>-<short-task>`, for example `dev-an-catalog-ui`. If the requester has not requested branch creation, remind them that a new branch is required before implementation and ask for their initials/name and the task to use in the branch name. Reuse details already supplied; do not ask again for known information. Complete this branch prerequisite before editing implementation files.
- Run necessary application tests on localhost using the relevant local app server; inspect the affected flow there. Do not open Vercel links or use Preview as the default test target. Open or test a Vercel link only when the human explicitly requests it.
- One owner per shared file (see section 7). Others propose changes to that file through a pull request.
- Commit messages: `type: summary` where type is one of `feat`, `fix`, `docs`, `chore`, `test`.
- Language: code, comments and commit messages in English.
- Use one shared `docs/build/build-log.md`, not one log per member. Append an entry with date/time, member, branch, task, changed files, checks, service usage and remaining work; use date/time + member + branch as its identity rather than allocating sequential numbers across branches. Resolve append conflicts by preserving both entries. One member reviews shared-plan changes per PR; merge through `dev` before starting dependent work.

## 7. File owners

| File or folder | Owner (member) |
|---|---|
| `AGENTS.md` | `Group B` |
| `docs/spec/` | `Group B` |
| `data/` | `Group B` |
