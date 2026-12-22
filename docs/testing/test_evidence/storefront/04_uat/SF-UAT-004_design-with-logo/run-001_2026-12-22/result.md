# SF-UAT-004 · run-001 · A Customer puts a logo on the shirt and saves it

- Initial, 04_uat, outside the release cycle. 19:49–19:51 and 20:04 on 2026-12-22 (+07:00). Claude Code, through the desktop app's browser pane, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.**
- Local apps from `dev` `477efc14` (Storefront :3000, Staff :3001) on the shared class database. No application code changed. macOS, Chromium browser pane, 1440 × 900, English.
- Demo Customer. Synthetic "MAUCO" logo. Case revision 1. PRD M-4, M-5; S20, S25.
- **PASS** for the case, steps 1 to 6. The extra check in step 7 found [BUG-64](../../../bug_report.md).

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Upload the logo | Placed inside the allowed area | Placed on the chest at 70 × 35 mm. | [01 logo placed](01_logo-placed.jpg) |
| 2 | Move the logo onto the button placket | Refused with a reason | "Button placket is a no-print area. The logo stays where it was." | [02 placket refused](02_placket-refused.jpg) |
| 3 | Open Mockups | The preview shows the logo | The logo is on the front views. | [03 mockups](03_mockups.jpg) |
| 4 | Save | Save is confirmed | "Saved version 1." The leave dialog opened during the save still said there were unsaved changes after the save had finished. | [04 saving](04_saving.jpg) · [05 leave dialog after save](05_leave-dialog-after-save.jpg) |
| 5 | Open My designs | The design can be found | First in the list under Saved. | [06 my designs](06_my-designs.jpg) |
| 6 | Reopen the design | Unchanged | Logo still at X 325, Y 128, 70 × 35 mm. | [07 reopened](07_reopened.jpg) |
| 7 | Extra check: on the product page choose 100% cotton and White, then Customize this product | The choice is kept | **The tool opened with 65/35 cotton-polyester in Black.** The link carries only the product. | [08 cotton white chosen](08_cotton-white-chosen.jpg) · [09 tool opens black blend](09_tool-opens-black-blend.jpg) |

## Observations, not logged as defects

- The same garment is "Fold-over collar polo shirt" in the catalogue and "Polo shirt, turn-down collar" in the design tool, orders and contract. BUG-09 was closed on 2026-11-10 for one name everywhere.
- The placket message appears at the top of the tool, out of sight when the position fields further down are being edited.

## Cleanup and limits

Design `03511bd7-e86d-4483-a666-6339ad2d2857` (versions 1 and 2) stays, because the order of SF-UAT-006 uses it. No AI tool was used.
