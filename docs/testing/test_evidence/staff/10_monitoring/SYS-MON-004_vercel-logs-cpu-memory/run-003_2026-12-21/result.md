# SYS-MON-004 · run-003 · Sales view of contracts and the AI chat

- Cycle / application / test type / method: outside a QA cycle / Storefront and Staff / Retest / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8, revision 1
- Observed: 2026-12-21, about 14:56 (Staff) and 14:58 (Storefront) (+07:00). Tester: Thanh, by hand. An AI agent traced the cause
- Target / app SHA: hosted Production, `main` `5b1b6053`
- Dataset and role: Staff as a Sales Admin without the Sales role; Storefront as a Customer
- Previous run / bug / fix reference: [run-002](../run-002_2026-12-21/result.md), steps 5 and 6 left open
- Outcome and reason: **FAIL**. The contracts fix works, but the AI chat answers 503. Its cause is now known; the fix is a setting that has not been changed yet

| Step | Check | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Staff `/consultant/contracts` | 403 "This view needs the Sales role." | As expected | [Staff contracts](staff-contracts-403.jpg) |
| 2 | AI chat: "Áo polo nào hợp làm đồng phục quán cà phê?" | An answer | **Fail.** "AI Copilot is temporarily unavailable" | [Chat](chat-503.jpg) |

## Cause of the AI chat 503

The live Storefront calls the old AI workflow, Copilot v1, which cannot do the first step of the chat.

- Storefront sends most typed questions to n8n first to be classified (`mode: route`).
- Copilot v1 accepts only `compare` and `advisory` and stops with an error on anything else. Its published version on n8n was read and still has this rule.
- [integrations/n8n/README.md](../../../../../../../integrations/n8n/README.md) records that Production uses v1, while localhost and Preview use v2. The call counter in the database holds six calls for the v1 address.
- Not random: a question that needs classifying fails every time. Buttons, comparisons without a question and exact product names do not need this step.
- Not confirmed by a log line: the Vercel log of this failure was not exported. It should show `ai workflow failed`, `mode: route`, `status: 500`.

## Fix, not applied yet

Status: **waiting for the project owner** to approve the move to v2, which the [migration runbook](../../../../../../../integrations/n8n/account-migration.vi.md) requires. No code change is needed.

1. Vercel → `weavelink-storefront` → Settings → Environment Variables: set `MFG04_AI_URL` for Production to `https://group-b-final.app.n8n.cloud/webhook/weavelink-mfg04-copilot-local-v2`. This workflow is already published.
2. Keep `MFG04_AI_SECRET`: the n8n account has a single Header Auth credential.
3. Check that `MFG04_AI_REQUEST_BUDGET` leaves enough calls. One question can use three.
4. Redeploy the current Production deployment.
5. Ask the same question again and repeat this case.

## Other finding

After the refusal in step 1 the page kept showing "Loading contracts…". Fixed on branch `dev-thanh-chat-cause`, not yet on the hosted sites.

## Limits, service usage and follow-up

- Still open from run-002: the request logs of both sites, for errors and memory over a longer window.
- Service usage: one failed chat question by the tester; reads of the n8n workflows and the Supabase log. No AI call by the agent.
