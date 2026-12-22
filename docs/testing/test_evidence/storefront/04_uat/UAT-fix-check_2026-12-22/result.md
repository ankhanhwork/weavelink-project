# Fix check for BUG-62 to BUG-71

- 2026-12-22, 20:15–20:37 (+07:00). Claude Code for Quốc Anh (QA), browser pane on local apps (:3000 and :3001), branch `dev-qa-uat-fixes` from `dev` `ef04318b`, changes committed afterwards as `e5212451`; shared class database. 1440 × 900 and English unless noted.
- These are checks of single fixes, not new runs of the UAT cases. SF-UAT-005 was run again in full: [run-002](../SF-UAT-005_ask-dony-to-design/run-002_2026-12-22/result.md).
- **The same agent wrote and checked the fixes. The pull request reviewer has to confirm them.**

| Defect | Check | Observed | Evidence |
|---|---|---|---|
| BUG-62 | Customer notifications, SO-2026-0132 | "The sample has been shipped." is listed. It is the notice stored during the UAT; no new sample was sent. | [01](01_notifications.jpg) |
| BUG-63 | Quote for 20 garments (S 10, M 5, L 3, XL 2) with a changed phone, position and address, then browser Back | All of them are still in the form and "Get quote" works. | [04](04_form-after-back.jpg) |
| BUG-64 | Guest chooses 100% cotton in White, then Customize and sign in | The design tool opens with 100% cotton in White. | no screenshot |
| BUG-65 | Submit with missing details, desktop and 375 px, English and Vietnamese | A message under every field, cursor in the first one. | [SF-UAT-005 run-002](../SF-UAT-005_ask-dony-to-design/run-002_2026-12-22/result.md) |
| BUG-66 | Design request at 1440 px | Steps and notes sit at the top; no stretched boxes. | [03](03_request-layout.jpg) |
| BUG-67 | Status label on the order page | Letter spacing `normal`; the heading keeps −1.248 px. | [02](02_status-label.png) |
| BUG-68 | Order page, order form and Staff order of SO-2026-0132; contract PDF rendered by a script with invented data | S, M, L, XL everywhere. Contracts already stored keep their old order. | [06 contract](06_contract-sizes.png) |
| BUG-69 | Notifications on both sites, English and Vietnamese | None of the 20 on the Storefront page is Vietnamese in English; the Vietnamese text is unchanged. | [01](01_notifications.jpg) |
| BUG-70 | Permanent scrollbar, 1440 px: My designs, My orders, order form | The page moves 0 px sideways (8 px on My designs without the fix). Nothing is cut off at 375 px. | measured |
| BUG-71 | Staff case page: Confirmed order SO-2026-0044 and Completed order SO-2026-0132 | Confirmed shows "Production and delivery" on every tab, also when the lead is Closed Won (simulated in the browser: the only lead in that stage among the ten checked belongs to a Completed order). Completed shows "Completed". | [05](05_staff-stage-bar.jpg) |

Data left: one quote that expires by itself and one cancelled design request. No order, payment, AI or n8n call.
