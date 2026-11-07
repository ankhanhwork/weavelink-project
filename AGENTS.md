# AGENTS.md

Instructions for every AI coding agent working in this repository
(Claude Code, Codex, and Antigravity). Humans: keep this file short, factual,
and current.

Read this file first at the start of every task.

## 1. Project

- Product: `WeaveLink`, team `Group B`, course DBIZ3, VJCBI College, Foreign Trade University.
- Current step: email delivery and registration UI deferred by owner; catalog options, internal reads and synthetic demo images prepared. Next: image delivery, seed import and browse/detail, then return to email and recovery.
- Source of truth for approved product requirements: `docs/prd.md` (MVP scope) and `docs/spec/` (Spec Document from Session 4).
- Implementation stack, roadmap, current tasks and evidence belong in `docs/development-plan.md` and `docs/build/build-log.md`. Do not create a root `specs/` folder or duplicate baseline specifications.
- Source of truth for data: `data/` (data model and seed package from Session 5).

## 2. Tech stack

- Approved: Next.js App Router, React, TypeScript and HTML/CSS; npm workspaces; Supabase PostgreSQL/Storage, n8n and Vercel. Exact versions and pending integration decisions are in `docs/development-plan.md`.
- Two apps: `apps/storefront` and `apps/staff`, each with its own domain, Vercel project and Root Directory. Share domain logic only when needed; never copy business rules between apps.
- The scaffold is authorized. Supabase Auth, migrations and provider workflows need their own verified implementation slice; a working scaffold does not mean those integrations are ready.

## 3. Commands that are safe to run

- `uv run tools/check_env.py --repo` : environment and repository check.
- `uv run data/seed/generate_seed.py` : regenerates the seed data; must finish with every integrity assertion passing.
- `git status`, `git diff` : always allowed.
- `npm ci`, `npm run typecheck`, `npm run build`, `npm test`: install locked dependencies and verify both apps.
- `npm run dev:storefront`, `npm run dev:staff`: run the two local apps.

## 4. Hard rules

1. Never edit files under `docs/spec/` or `data/` unless the human asks for that exact change in the current prompt.
2. Never invent requirements. If the spec is silent or ambiguous, stop and list the question.
3. Never put real personal data in the repository. Seed data is synthetic only.
4. Never write secrets (API keys, passwords, tokens) into any file. Secrets live in `.env`, which is git-ignored.
5. Never run `git push`, `git reset --hard`, `git clean` or delete files without asking first.
6. After any change, show the list of changed files and a one-line reason for each.
7. Change only the files the current task needs. Never reformat, rename or reorder files you were not asked to touch.
8. After creating or modifying any n8n workflow, synchronize its portable JSON in `integrations/n8n/` before reporting completion. Preserve nodes, connections, parameters and execution settings; omit credential bindings, secrets, pin/execution data and personal data, and save the portable copy as inactive. Keep an existing SDK source aligned when applicable. For account migration, first read `integrations/n8n/account-migration.vi.md` and verify the destination through the currently connected MCP; historical URLs are not live configuration.

## 5. Repository map

| Path | Owner | Content |
|---|---|---|
| `docs/prd.md` | humans | Approved MVP scope and PRD (read-only for agents) |
| `docs/spec/` | humans | Module and screen specifications (read-only for agents) |
| `data/` | humans | Data model, seed generator, seed files (read-only for agents) |
| `docs/env/` | humans | Environment Readiness Report |
| `.specify/` | Spec Kit | Templates, scripts, constitution |
| `.agents/` | AI coding agent | Workspace rules and Spec Kit skills |
| `tools/` | humans | Helper scripts |
| `apps/storefront/`, `apps/staff/` | team | Independently deployed websites |
| `docs/development-plan.md` | team | Approved stack, implementation roadmap and active tasks |

## 5.1 Requirements and feature documents

- Read `docs/prd.md` and the relevant files in `docs/spec/` before specifying or implementing a product feature.
- Keep approved baseline requirements in `docs/prd.md` and `docs/spec/` unchanged unless the human explicitly requests a change to those files.
- Use the consolidated plan in `docs/development-plan.md`; record each slice's source references, tasks, tests and unresolved decisions there. Requirements still come from `docs/spec/`, data from `data/`, and MVP release priorities from `docs/prd.md`.
- Build the full specified system, including post-MVP features. MVP-only behavior must be distinguished from full-system rules and existing accepted snapshots must be preserved.
- `.specify/` and the installed Spec Kit skills are retained reference tooling. Their default `specs/`, snapshot and multi-document generation workflow is retired for this project. Adapt useful planning/test-first steps to the consolidated plan; do not run legacy generators or `tools/start_feature.py` to create feature folders.

## 6. Conventions

- Start feature work from an up-to-date `dev` branch in a feature branch. Test and review on `dev` Preview, then merge the approved change into `main` for Production. Keep `dev` available for ongoing development; do not use `main` as the feature-development base.
- Branch names: `<member>/<short-topic>`, for example `an/env-setup`.
- One owner per shared file (see section 7). Others propose changes to that file through a pull request.
- Commit messages: `type: summary` where type is one of `feat`, `fix`, `docs`, `chore`, `test`.
- Language: code, comments and commit messages in English.

## 7. File owners

| File or folder | Owner (member) |
|---|---|
| `AGENTS.md` | `Group B` |
| `docs/spec/` | `Group B` |
| `data/` | `Group B` |
