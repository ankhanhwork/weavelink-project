# Implementation Plan: MFG-04 Core

**Date**: 2026-10-07  
**Status**: Historical decision, superseded on 2026-10-27 by the user-approved [development plan](../development-plan.md). Retained for course evidence; do not implement this stack.

**Source specification**: [MFG-04 Product Catalog](../../docs/spec/specs/spec-MFG-04.md)  
**Release priorities**: [Approved MVP scope](../../docs/prd.md)

## Summary

The user approved a shared technology stack for WeaveLink, prioritizing easy deployment and consistent technology across modules. This document records that approval in the Technical Context section requested by Session 8 Workshop Guide, Step 2. It is a planning draft, not a completed `/speckit-plan` result or approval to implement.

The initial MFG-04 slice will be defined against the approved specification and PRD during full planning. Shared technology choices do not add other modules or deferred functions to that slice.

## Technical Context

**Language/Version**: Python 3.12.x. Pin the exact patch version during full planning.

**Primary Dependencies**: Django 5.2 LTS, using a current security patch in the 5.2 series. Use Django templates with HTML, CSS and JavaScript for the interface. Use a PostgreSQL driver compatible with Django; finalize and lock the complete dependency list during full planning.

**Storage**: PostgreSQL 17, using a current minor release. Preserve the approved logical entities, fields, relationships and constraints in `data/`. The SQLite schema and loader in `data/` are validation artifacts, not the application's runtime database. Full planning must define an application-side importer for the existing synthetic CSV seed, preserving identifiers, values and relationships without editing `data/`.

**Testing**: pytest with pytest-django. Cover the business rules and acceptance scenarios of the selected slice, including a seed-data assertion. Write and observe feature tests failing before implementing the behavior they check, as required by Constitution Principle II.

**Target Platform**: Local development and verification on Windows and macOS using free tools. Intended deployment target: Render web service with Render-managed PostgreSQL. Hosting is a future deployment decision; selecting Render does not provision services or authorize a paid subscription.

**Project Type**: One shared Django web application with modules organized by domain. Templates and backend deploy together. JavaScript supports interactive screens, including the future MFG-05 canvas.

**Performance Goals**: Derive from the selected slice's approved requirements during full planning; no additional throughput or latency targets are approved by this technology decision.

**Constraints**:

- `docs/prd.md` and `docs/spec/` govern requirements; `data/` governs data structures and seed values.
- Map Django models, authentication and session behavior to the approved contracts. Framework defaults must not silently introduce conflicting user models, permissions, fields or workflows.
- Keep secrets out of committed files; use local `.env` and hosting environment configuration.
- Each member must be able to run the slice locally without a paid account. Hosted operation may incur charges; exact services and costs must be reviewed before deployment.
- Login and deployment remain outside the Session 8 slice, following the Workshop Guide. Trace any dependent requirement and its treatment in the completed plan's Complexity Tracking.

**Scale/Scope**: Shared stack for the approved WeaveLink product. Implementation proceeds one scoped user story at a time, following PRD priorities.

## Deployment Direction

Render is selected as the intended hosting platform to simplify later deployment. Full planning for deployment must specify persistent private storage for ordinary uploads and contract files, and a worker for durable email, reconciliation or export tasks when their owning modules are activated. Session-only image handling must follow MFG-05's separate retention restrictions.

Configure provider integrations such as VNPay and AI workflows on the backend under the owning module contracts. Provider/model selection, credentials, hosting purchases and activation of deferred features are not resolved by this stack approval.

## Remaining Session 8 Planning Work

Before implementation, complete the feature preparation and `/speckit-plan` workflow in the main working conversation:

1. Establish the feature branch and current read-only specification snapshot through the repository's agreed workflow. This side-conversation edit preserves the existing branch and active-feature selection.
2. Confirm the slice's stories, FR/BR coverage and relevant open questions against the latest baseline.
3. Complete research and the Constitution Check before and after design.
4. Produce `data-model.md` referencing `data/data-model-MFG-04.md`, listing only the slice's reads/writes and FR/BR traceability.
5. Produce interface contracts, a concrete project structure and exact dependency versions.
6. Produce `quickstart.md` with install, seed-load, test and run commands verified for the eventual implementation on Windows and macOS.

No runnable application or verified installation commands exist yet. This document records the approved stack only.

## References

- Session 8 Workshop Guide, version 4 October 2026, Part B Step 2.
- [Constitution](../../.specify/memory/constitution.md)
- [Data package scope and SQLite validation boundary](../../data/README.md)
- [Django 5.2 compatibility and LTS support](https://docs.djangoproject.com/en/5.2/releases/5.2/)
- [Render Django deployment](https://render.com/docs/deploy-django)
