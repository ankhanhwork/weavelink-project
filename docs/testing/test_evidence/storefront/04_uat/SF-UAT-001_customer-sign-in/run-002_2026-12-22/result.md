# SF-UAT-001 · run-002 · Customer signs in, reloads and signs out

- Regression on the current build after [run-001](../run-001_2026-12-22/result.md), 04_uat, test plan §2.1 step 7. 22:32–22:34 on 2026-12-22 (+07:00). Claude Code, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.** The same agent wrote the fixes for BUG-62 to BUG-71, so this run does not confirm them independently.
- Local Storefront (:3000) on the shared class database, application code of `c3ad2778` (`dev` `aa93efa7` plus the logo drag fix of branch `dev-qa-noprint-drag`, not merged). macOS, Playwright Chromium, 1440 × 900, English. The steps were clicked and typed by a temporary script that is not kept; the agent read every screen.
- Demo Customer. Case revision 1. S05.
- **PASS.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | As a guest, choose 100% cotton and White on the polo page, then Customize this product | Asked to sign in | The sign-in page opened. | [01 sign in](01_sign-in.jpg) |
| 2 | Submit valid credentials | Signed in and returned to the same product | The design tool opened for the same polo, still in 100% cotton and White. | [02 returned to product](02_returned-to-product.jpg) |
| 3 | Open My orders and reload | Still signed in | The list loaded again with the account menu. | [03 after reload](03_after-reload.jpg) |
| 4 | Account menu → Sign out | Signed out | The sign-in page opened and the header offered Sign in and Sign up. | [04 account menu](04_account-menu.jpg) · [05 signed out](05_signed-out.jpg) |
| 5 | Open `/orders` again | Asked to sign in, no data shown | Redirected to `/login?return_to=%2Forders`. `GET /api/orders` answered 401. | [06 orders asks sign in](06_orders-asks-sign-in.jpg) |

## Limits

- The first attempt at 22:24 was refused with "Too many sign-in attempts. Try again later." (429). Other tests on this machine had used up the five attempts in 15 minutes. That is the intended limit; the run continued after it ended and the limit was not changed.
- Wrong credentials and session expiry were not part of this case.
