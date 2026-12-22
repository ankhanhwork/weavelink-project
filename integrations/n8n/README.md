# MFG-04 Catalogue Copilot

Codex execution runbook: [Move to another n8n account](account-migration.vi.md). Read after the owner connects the destination MCP; discover current state, resume safely, migrate credentials/configuration, verify within the authorized budget and synchronize portable local JSON. Historical test evidence lives in development-plan section 47 and build-log entries 44–45.

The 20 December 2026 [migration inventory](account-migration.vi.md#2-bản-đồ-tham-chiếu--luôn-kiểm-tra-lại) covers six workflows read from `group-b-3`. The main Dony AI backup uses the published graph. The older Copilot has a [six-node published backup](weavelink-mfg04-copilot-published-v1.json) for its v1 endpoint and a [21-node draft](weavelink-mfg04-copilot.json). Keep the draft unpublished. The owner excluded the Pinecone document uploader.

## Destination drafts — 20 December 2026

The five webhook workflows in the `group-b-final` Personal project are published. All five returned 200 with authenticated synthetic inputs and 403 with missing or incorrect authentication. Local Storefront uses Dony AI v2, segmentation and Personal-photo Try-on. Storefront Preview on `dev` uses Dony AI v2. The owner reported switching Storefront Production from Copilot v1 to Dony AI v2. [Production retest on 22 December](../../docs/testing/test_evidence/staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) confirmed a typed chat answer and 10 successful Copilot POSTs. The logs do not show which webhook ran. Personal-photo Try-on returned 200. Subject segmentation returned 503 once on Production ([BUG-49](../../docs/testing/test_evidence/storefront/bug_report.md#bug-49)), with the cause still open. Staff uses Analytics Explainer on localhost, Preview on `dev` and Production. All listed environments use `group-b-final`. Synthetic Try-on remains inactive.

| Workflow | Nodes | Webhook path |
|---|---:|---|
| [Dony AI](https://group-b-final.app.n8n.cloud/workflow/tsqdiy9xLrW2JTmU) | 29 | `weavelink-mfg04-copilot-local-v2` |
| [Catalogue Copilot v1](https://group-b-final.app.n8n.cloud/workflow/jCfX1yOlIO9yEkGY) | 6 | `weavelink-mfg04-copilot-v1` |
| [Analytics Explainer](https://group-b-final.app.n8n.cloud/workflow/iKXHwHI3XTvhVXVJ) | 8 | `weavelink-mfg11-analytics-v1` |
| [Personal-photo Try-on](https://group-b-final.app.n8n.cloud/workflow/wWc4JMsrYgvUntdu) | 5 | `weavelink-mfg05-tryon-v1` |
| [Subject segmentation](https://group-b-final.app.n8n.cloud/workflow/C5NtkjNSMha0XE8W) | 5 | `weavelink-mfg05-segmentation-v1` |
| [Synthetic Try-on](https://group-b-final.app.n8n.cloud/workflow/jzNHJmsbFw18yWvu) | 4 | None |

## Source account restored on 6 December 2026

The owner reported that `group-b-2` expired. The following workflows were restored in the `group-b-3` Personal project from the repository backups. Four webhooks are published with Header Auth and have matching URL/secret pairs in the local `.env`. Gateway credentials were assigned. The existing Vercel pairs were switched for Copilot (Storefront Preview and Production) and Analytics (Staff Production). See the build log for deployment status. Full model checks are pending.

| Workflow | Restored draft | App configuration |
|---|---|---|
| Catalogue Copilot | [Published](https://group-b-3.app.n8n.cloud/workflow/ornvL9lPYtqAIMcy) | `MFG04_AI_URL` / `MFG04_AI_SECRET` |
| Subject segmentation | [Published](https://group-b-3.app.n8n.cloud/workflow/jiIdGg1V8xGlD9n1) | `MFG05_SEGMENT_URL` / `MFG05_SEGMENT_SECRET` |
| Personal-photo try-on | [Published](https://group-b-3.app.n8n.cloud/workflow/fkY8eKEmtqKrS9N4) | `MFG05_TRYON_URL` / `MFG05_TRYON_SECRET` |
| Synthetic try-on | [Draft](https://group-b-3.app.n8n.cloud/workflow/vdmBlhSFZ7i3n2nK) | No app webhook |
| Analytics Explainer | [Published](https://group-b-3.app.n8n.cloud/workflow/mJOuY1gcEcWMbHn9) | `MFG11_AI_URL` / `MFG11_AI_SECRET` |

## Previous account — 18 November 2026

`group-b-1` has expired. The current MCP connection was verified as `group-b-2`. Before any execution, verify the connected account and trial allowance again. If the account expired or MCP points elsewhere, reconnect and verify the replacement first.

| Workflow | Restored on `group-b-2` | App configuration |
|---|---|---|
| Catalogue Copilot | [Published](https://group-b-2.app.n8n.cloud/workflow/1rmdi4b80ZKwC8dO) | Storefront `MFG04_AI_URL` / `MFG04_AI_SECRET` |
| Subject segmentation | [Published](https://group-b-2.app.n8n.cloud/workflow/gDrn117hkxW4Qtix) | Storefront `MFG05_SEGMENT_URL` / `MFG05_SEGMENT_SECRET` |
| Personal-photo try-on | [Published](https://group-b-2.app.n8n.cloud/workflow/wyYPRDf4FMuGE1jq) | Storefront `MFG05_TRYON_URL` / `MFG05_TRYON_SECRET` |
| Synthetic try-on | [Draft](https://group-b-2.app.n8n.cloud/workflow/S5GG6zxL3YPFbVkq) | No app webhook |
| Analytics Explainer | [Published](https://group-b-2.app.n8n.cloud/workflow/w3ofFrAty4IjosXh) | Staff `MFG11_AI_URL` / `MFG11_AI_SECRET` |

The four published webhooks have the new Header Auth credential attached and the matching local URL/secret pairs are configured. The synthetic workflow remains inactive. Vercel Storefront's existing Copilot URL/secret pair was migrated in Preview and Production; both redeploys are Ready. The other pairs are needed only where those features are configured to run. No valid AI request was sent during the cutover.

Subsequent localhost API acceptance passed with synthetic inputs: Copilot comparison and advisory, segmentation, consent-gated try-on, and Analytics revenue with cited saved-report evidence. See the 18 November localhost acceptance entry in the [build log](../../docs/build/build-log.md).

## Catalogue contract and previous-account evidence

Vietnamese step-by-step setup: [MFG-04 development services](../mfg04-setup.vi.md). On 29 October 2026 the configured authenticated production webhook passed real application comparison/advisory checks and a browser comparison. Three application provider requests were used in addition to the earlier three direct MCP manual requests (67–69). Run 69 passed after tightening exact evidence keys, finite tier bounds and factual-only conclusions. Workflow payload retention remains disabled. See development-plan section 31 and build-log entry 27 for scoped evidence and remaining gates.

Previous workflow on the expired account: https://group-b-1.app.n8n.cloud/workflow/H87g3ZAgJleI7mCd

Migration on 3 November 2026, handover checked on 5 November: the six-node backup was restored and published on `group-b-1` with Gateway credits and Header Auth. Local `.env` and Vercel Storefront Preview/Production were pointed at its webhook at the time. Two authorized Preview application calls passed: comparison (two products, 16 evidence references) and Member advisory (four candidates, 16 evidence references); Guest advisory returned 401 and the synthetic Member logged out. Missing/wrong webhook secrets each returned 403. No automatic retries or Try-on execution occurred.

The migration temporarily capped the backend at two attempts, then restored the previous operating limit of five; two attempts were consumed by this migration, leaving three at handover unless later traffic consumes them. This is the application's allowance, not the n8n credit balance. Final Preview redeploy `dpl_EGDabz6qjGz3AcGd85vxTJ2VQDPn` is Ready on unchanged commit `fae4a851c046cedd810adbd770791ab4ead27063`. Production variables were updated, but no Production deployment was released: the inspected Production deployment was already in Error on older scaffold code. The 29 October evidence above belongs to the former account.

`weavelink-mfg04-copilot.json` and `weavelink-mfg04-copilot.sdk.ts` hold the current 21-node draft. To restore the published v1 endpoint, import `weavelink-mfg04-copilot-published-v1.json`, reconnect the model credential and configure webhook Header Auth with header name `X-WeaveLink-Secret`. Put the matching secret in backend `MFG04_AI_SECRET` and set `MFG04_AI_URL` to the HTTPS production webhook for the version used by that environment. Verify Gateway availability on the destination.

The portable backup remains inactive and omits credential IDs; reconnect credentials before publishing an imported copy. Workflow settings disable success/error/manual payload retention and execution-progress saving, and enforce 15 seconds; the model has 14 seconds and zero retries. No database credentials, user IDs, email addresses or auth tokens are passed to the workflow.

`MFG04_AI_REQUEST_BUDGET` defaults to 0 (disabled). Allocate only the account's remaining trial allowance to this module, maximum 1000. The backend persists an operational attempted-call counter per endpoint and allows at most two concurrent provider requests with expiring leases. Failed attempts consume allowance because n8n may already have started. It does not reset the counter automatically. This cap covers MFG-04 only; other workflows share the account's separate total. No prompts, product IDs or guest identifiers are recorded in the quota tables. Restart local apps after changing ignored `.env` values.

Request v1: `{contract_version:1,mode:"compare"|"advisory",question:string,products:[{product_id,product_version,branch,facts}],history:[{question,answer}],candidate_limit:4}`. Backend allowlists facts and current Published versions. The workflow receives at most five recent exchanges from the signed-in customer’s account history. The workflow has no DB or external tools. Responses: `{contract_version:1,answer:string,candidate_product_ids:string[],evidence:[{product_id,product_version,field}]}`; field refers to a nonnull key in supplied `facts`. References and current eligibility are checked again by the backend. An evidence reference does not itself prove the semantic truth of generated prose: provider evaluation remains required before acceptance.

# Product images

Configure backend `SUPABASE_STORAGE_URL` to the confirmed development project origin and `SUPABASE_STORAGE_SECRET` to its server-only Storage credential. Never expose this credential to browsers. Private bucket: `product-images`, allowed PNG/JPEG/WebP, max 10 MiB. Only Sales Admin APIs accept uploads. The public delivery route checks current Published associations on every request.

Images are fully decoded and checked for actual PNG/JPEG/WebP format, corruption, animation, pixel bounds and size before becoming available in the catalogue. No supplied filename becomes a Storage key. Actual Storage upload/publication/delivery verification remains required.

## MFG-11 Analytics Explainer

Workflow `0WgO2tEmzW6Iy6CI` (`WeaveLink · MFG-11 Analytics Explainer`), created and published on 10 November 2026 in project `group-b-1`. Webhook `POST /webhook/weavelink-mfg11-analytics-v1`, Header Auth `X-WeaveLink-Secret` using the existing `WeaveLink backend header` credential; model `gpt-5.4-mini` on Gateway credits; execution data is not saved (success, error, manual, progress) and timeout is 25 s.

Contract v3 (22 December 2026) serves Overview and order conversion. `Is query request` routes it to `Plan analytics query`, which returns either offered answer IDs or a typed plan (report, metrics, one or two periods, buyer group, product, stage, waiting state). Up to three earlier questions, redacted, let it complete a follow-up. The app checks the plan, asks the Sales Admin to confirm a context other than the open report, runs the existing query and computes every figure. Journey-intent reports still use v2; v1 and v2 keep their original path.

`weavelink-mfg11-analytics-explainer.json` is the portable inactive backup without credential bindings; `weavelink-mfg11-analytics-explainer.sdk.ts` is the validated SDK source. Backend variables: `MFG11_AI_URL` (production webhook) and `MFG11_AI_SECRET` (same value as the Header Auth credential). The Staff app sends only aggregate facts of one saved result with opaque `fN` ids; the model may cite numbers only as `{{fN}}` placeholders and the app drops any finding with free digits or unknown citations. On account migration, reattach the header credential and a model credential, then update both variables.

## MFG-05 Subject segmentation and personal try-on

- `OCsKOng8vQghS28J` `WeaveLink · MFG-05 Subject segmentation` (published): one padded PNG in, transparent PNG out; the Storefront uses only its alpha. Backend variables `MFG05_SEGMENT_URL`, `MFG05_SEGMENT_SECRET`, `MFG05_SEGMENT_REQUEST_BUDGET`. Backup: `weavelink-mfg05-segmentation.json` / `.sdk.ts`.
- `wWupE7V8iqW08NRY` `WeaveLink · MFG-05 Try-on · personal photo` (published 11 November 2026, owner-chosen route B via n8n Gateway credits): requires `consent: true`, person JPEG/PNG ≤3 MiB first and garment PNG ≤1 MiB second, one medium `gpt-image-2.5-sunburst` edit at 1024×1536, no retries. Backend variables `MFG05_TRYON_URL`, `MFG05_TRYON_SECRET`, `MFG05_TRYON_REQUEST_BUDGET`, `MFG05_TRYON_PER_CUSTOMER_BUDGET`; the app stays off unless `MFG05_TRYON_ENABLED=true` is set in the server environment. Backup: `weavelink-mfg05-tryon-personal.json` / `.sdk.ts`. The older `fDPZ0Vw7dzRLqciy` synthetic draft is unchanged and inactive.
- All three image workflows save no execution data (success, error, manual, progress). Personal photos still pass through n8n Cloud and OpenAI under their own retention policies; this is disclosed in the S23 consent text.

### Shopping assistant draft

The existing Catalogue Copilot editor on `group-b-3` has the branched draft. Its published version and webhook path still serve the earlier release. The portable JSON is inactive and omits credential bindings. Reconnect Header Auth and the three language-model credentials when importing elsewhere.

1. **Validate request / Input gate** checks the v1 payload, 1,000-character question limit, input types, current-fact contract, and 2–3 unique products of one garment type. Invalid input returns a structured error before reaching a model.
2. **Classify shopping intent / Check intent label / Route shopping task** uses a tool-free classifier and a fixed route allowlist. The Storefront's signed webhook request can submit an explicit product or comparison task with the validated public catalog facts. A classification-only v1 request returns the intent, so the Storefront remains the authority on accounts, chat history, current Published visibility and catalogue access.
3. **Product details** and **Compare selected products** converge on one catalogue answer stage with checked evidence. **Policy source unavailable** returns the verified-source fallback. This branch is the place to connect approved Pinecone or structured policy sources later. **Decline outside scope** emits the refusal and intent. The Storefront keeps the consecutive-turn counter and adds the verified Dony contact at turn four.
4. **Suggest follow-up questions** has its own model call, receives at most five exchanges, and returns at most three distinct questions. Catalogue facts and suggestions use separate validated response shapes.

Verify the draft locally with `node --test tests/copilot-workflow.test.mjs`. This traverses the portable graph, executes its Code nodes and Switch expressions, and substitutes synthetic model outputs. Confirm the trial window, execution balance and applicable AI balance before a live Cloud smoke test. Gateway availability alone does not show remaining credits. Leave the current published version and Storefront endpoint in place until live draft acceptance and cutover are approved.

### Primary Dony AI workflow

The authenticated [shopping workflow](https://group-b-3.app.n8n.cloud/workflow/InWn1NtPCeutDvSh) accepted by the owner on localhost is the primary workflow for the unified Dony AI chat. Use its published webhook `https://group-b-3.app.n8n.cloud/webhook/weavelink-mfg04-copilot-local-v2` for `MFG04_AI_URL` with the existing matching `MFG04_AI_SECRET` and `MFG04_POLICY_RAG_ENABLED=true`. The webhook path and the `weavelink-mfg04-copilot-local` portable JSON and SDK basename match the tested deployment. The older workflow `ornvL9lPYtqAIMcy` and its published webhook serve the earlier release and provide a rollback reference.

### Policy RAG

The primary workflow retrieves up to four policy excerpts from `weavelink-policy-classic` using OpenAI `text-embedding-3-small` and the default namespace. The answer model only receives the current question and those excerpts. It must cite excerpt IDs that were actually returned. Empty retrieval, invalid sources, or provider failure keep the verified-policy fallback. For a new import, bind Header Auth, the model credentials, and the Pinecone credential before publishing. The app's provider-call budget still limits outbound calls.
