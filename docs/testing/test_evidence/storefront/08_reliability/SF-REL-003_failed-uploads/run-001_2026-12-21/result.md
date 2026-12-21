# SF-REL-003 · run-001 · Failed artwork and reference uploads

- Cycle / application / test type / method: Cycle 4 / Storefront / Initial / 08_reliability
- Requirement and case revision: [S20](../../../../../../spec/screens/S20-design-tool.md) elements 2 and 6 (PNG/JPEG/WebP, real type checked, 10 MiB, five assets); [S24](../../../../../../spec/screens/S24-design-service-request.md) reference images; §8 of both. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 05:45 to 06:05 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Script [tests/reliability/upload-failures.mjs](../../../../../../../tests/reliability/upload-failures.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 (and Staff http://localhost:3001 for cleanup) on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, 1440 × 900; macOS. Failures are made in the browser with Playwright request routing: the request is dropped before the server ("offline"), answered 500 without reaching the server, or sent to the server with its answer dropped ("lost")
- Dataset / role: demo Customer (`DEMO_CUSTOMER_EMAIL`)
- Preconditions and fixture aliases: product `WL-POLO-002`. Files made by the script: a text file named `fake.png`, an 11 MiB file that starts like a PNG, six small real PNGs, one real PNG
- Command or manual procedure: `node tests/reliability/upload-failures.mjs <product> <shot folder>`, then a submit of S24 with each bad file (request creation blocked by the script as a safety net). Two earlier starts stopped on script errors (Save disabled because the first artwork landed on the polo's button placket; a wrong selector for the Back side); nothing was saved
- Previous run / bug / fix reference: none
- Outcome and reason: **FAIL**, on one message. Every bad file is refused with a message naming the rule, nothing unsafe is attached, the draft and form keep their content, and a valid file works afterwards. But when the artwork upload is cut off during Save, the design tool shows only "Failed to fetch" instead of its own "Artwork upload failed. Your draft is retained." (BUG-41)

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | S20 wrong type (text named .png) refused | "Artwork bytes do not match its declared file type."; nothing placed | This file |
| 2 | S20 file over 10 MiB refused | "Use PNG/JPEG/WebP up to 10 MiB each."; nothing placed | This file |
| 3 | S20 six files at once refused | "Place at most five artworks."; nothing placed | This file |
| 4 | A valid file afterwards works | Placed on the back (1 artwork). On the front a new artwork lands on the polo's button placket and Save is disabled with "Artwork cannot cover the button placket" until it is moved; the rule works, the default position is only inconvenient | [screenshot](01_s20-after-valid.jpg) |
| 5 | Upload cut off during Save: a clear error, draft kept, nothing saved | The upload to Supabase Storage is dropped; no design save is sent; the artwork stays on the canvas; designs 20 before and after. **Mismatch:** the message is "Failed to fetch" (BUG-41) | [screenshot](02_s20-upload-cut.jpg) |
| 6 | S24 six files refused | "Choose up to 5 reference images."; none listed; requirement text kept | [screenshot](03_s24-six-at-once.jpg) |
| 7 | S24 wrong type and over 10 MiB refused | Both are first listed without a message; on Submit the form stops with "Use PNG/JPEG/WebP up to 10 MiB per reference." before sending anything (no request); text kept. The rule holds, but later than on S20 | [listed](04_s24-wrong-type-listed.jpg) |

## Cleanup and final data checks

Nothing was saved: no design (20 before and after) and no request. The aborted upload sent no file to Storage.

## Limits, service usage and follow-up

- Malware scanning of uploads was not tested. No n8n, Vercel, email or paid calls.
