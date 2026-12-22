<!--
Sync Impact Report
- Version change: 1.0.0 → 2.0.0 (owner answers C-22 and C-23, 2026-12-22)
- Modified principles: I (spec sync), III (MoSCoW priority, AGENTS.md commands), IV (class database), V (push on request)
- Added sections: none
- Removed sections: none
- Ratification date: 2026-10-27, the first build entry (F-01A) of docs/ai-usage-log.md, chosen by the owner
- Follow-up TODO: none
-->

# WeaveLink Constitution

Project: WeaveLink, team Group B, DBIZ3 VJCBI College - FTU.

## Core Principles

### I. The spec is the source of truth

Requirements come only from docs/spec/. Data structures come from supabase/migrations/, documented in data/. New work starts from the spec. When the released website and the spec disagree, do not guess: record the difference in docs/build/spec-sync.md. An authorized spec sync then updates the spec to match the released website, and anything that looks like a bug or an undecided rule goes to the owner as a question. Never invent a requirement; mark it [NEEDS CLARIFICATION] and stop.

### II. Business rules are test-first (non-negotiable)

Every business rule (BR-xxx) and every acceptance scenario of the slice being built gets an automated test that is written and seen failing before the code that makes it pass.

### III. Thin vertical slices

Build one user story at a time, end to end (screen, logic, data), in priority order Must, Should, Could, Won't (docs/prd.md). A slice is done only when its tests pass and it runs from a clean clone with the commands in AGENTS.md section 3.

### IV. Synthetic data and no secrets

Only synthetic data is used: the seed generated in data/, and the owner-approved demo data in the shared class database. No real personal data, no API keys or passwords in any committed file; secrets live in .env.

### V. Humans approve every change

The agent works on a branch and shows the changed files with a reason for each. It pushes a branch or opens a pull request only when a member asks for it, never force-pushes, and never merges on its own. A teammate reviews every pull request before merge.

## Governance

Amend only by pull request reviewed by two members; bump the version (MAJOR when a principle is removed or redefined, MINOR when one is added, PATCH for wording). Technology choices are NOT part of the constitution; they belong in docs/build/development-plan.md.

**Version**: 2.0.0 | **Ratified**: 2026-10-27 | **Last Amended**: 2026-12-22
