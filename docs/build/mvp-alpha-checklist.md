# MVP Alpha Checklist

Course: DBIZ3 AI-native Product Development, Session 8 output (input to Session 9)
Team: `<team code>`    Product: `<product name>`    Date: `<dd/mm/yyyy>`
Commit checked: `<first 7 characters>`    Tag: `mvp-alpha`

Save as `docs/build/mvp-alpha-checklist.md`. "MVP Alpha" in DBIZ3 means: the core modules of
the product run end to end on the Session 5 seed data, for their highest-priority user story,
from a clean clone, with the business rules covered by passing tests. It is a course definition.
It is not a market release, and it does not need login, deployment or a polished interface.

## 1. Core modules in this Alpha

The core modules are the ones on the main path of your MVP Scope v3 (Session 1): without them the
product cannot be demonstrated at all. Usually one or two modules.

| Module | P1 user story (from the spec) | Plan/task reference | Owner | Demo path (URLs or screens, in order) |
|---|---|---|---|---|
| | | `docs/development-plan.md` | | |

## 2. Gates

Tick only after checking it at the commit above. Every line must be ticked for `mvp-alpha`.

- [ ] G1. A fresh clone runs with the README quickstart commands, on the laptops of at least two members (one macOS and one Windows, if the team has both). Names: `<...>`.
- [ ] G2. The P1 user story of every core module works end to end on the seed data, following the demo path in section 1.
- [ ] G3. Every business rule (BR) of the core modules, and every acceptance scenario of their P1 stories, has an automated test. All tests pass. Last line of the test run: `<...>`.
- [ ] G4. Every implemented slice references current `docs/spec/` and `data/` sources directly; source changes were reviewed against the implementation and tests.
- [ ] G5. Requirements, plan, tasks and implementation were checked for consistency; every CRITICAL and HIGH finding is resolved or recorded in section 3.
- [ ] G6. Every change reached `main` through a pull request reviewed by a member who did not write it.
- [ ] G7. No real personal data and no secret (key, password, token) in any committed file.
- [ ] G8. `docs/build/build-log.md` has an entry for every agent run that changed code or tests.

## 3. Known limitations

List what the Alpha does not do yet, honestly. A limitation written here is not a penalty; a
limitation discovered by the instructor that is not written here is.

| # | Limitation | Spec reference | Planned for |
|---|---|---|---|
| | | | Session 9, 10 or 11 |

## 4. Sign-off

| Member | Role in this Alpha | Agrees the gates are met (yes / no, and why) |
|---|---|---|
| | | |
