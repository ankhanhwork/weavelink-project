# SF-UAT-004 · run-002 · A Customer puts a logo on the shirt and saves it

- Regression on the current build after [run-001](../run-001_2026-12-22/result.md), 04_uat, test plan §2.1 step 7. 22:33–22:35 on 2026-12-22 (+07:00). Claude Code, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.** The same agent wrote the fixes for BUG-62 to BUG-71, so this run does not confirm them independently.
- Local Storefront (:3000) on the shared class database, application code of `c3ad2778` (`dev` `aa93efa7` plus the logo drag fix of branch `dev-qa-noprint-drag`, not merged). macOS, Playwright Chromium, 1440 × 900, English. The steps were clicked and typed by a temporary script that is not kept; the agent read every screen.
- Demo Customer. Synthetic "MAUCO" logo. Case revision 1. PRD M-4, M-5; S20, S25.
- **PASS.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Upload the logo on the white cotton polo | Placed inside the allowed area | Placed on the chest at 70 × 35 mm, next to the red no-print zone. | [01 logo placed](01_logo-placed.jpg) |
| 2 | Drag the logo onto the button placket and drop it | Refused with a reason | While dragged, the part over the red zone is hidden and the canvas does not move. Dropped there, the logo returned to its last allowed place (X 134.877, Y 77.25) with "Button placket is a no-print area. The logo stays where it was." | [02 dragging onto placket](02_dragging-onto-placket.jpg) · [03 placket refused](03_placket-refused.jpg) |
| 3 | Choose Left chest, then Mockups | The preview shows the logo | The logo is on the chest of the front view. | [04 mockups](04_mockups.jpg) |
| 4 | Save | Save is confirmed | "Saved version 1." and the status "Saved · v1". | [05 saved](05_saved.jpg) |
| 5 | Go to My designs | The design can be found | No false warning about unsaved changes. The design is first in the list: v1, 100% cotton, White. | [06 my designs](06_my-designs.jpg) |
| 6 | Open the design again after a new sign-in | Unchanged | Logo still at X 325, Y 128, 70 × 35 mm, on 100% cotton in White. | [07 reopened](07_reopened.jpg) |

## Observations, not logged as defects

- The pictures in My designs were still loading 3.5 seconds after the page opened on the local development server; they appeared later.
- The same garment is still "Fold-over collar polo shirt" in the catalogue and "Polo shirt, turn-down collar" in the design tool.

## Cleanup and limits

Design `a1837d0a-321d-4021-a794-5dd6ffa3ce82` (version 1) stays on the demo Customer. No AI tool was used. Sleeves, touch and phone width were not tried.
