# SF-UAT-001 · run-001 · Customer signs in, reloads and signs out

- Initial, 04_uat, outside the release cycle. 19:49–20:05 on 2026-12-22 (+07:00). Claude Code, through the desktop app's browser pane, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.**
- Local apps from `dev` `477efc14` (Storefront :3000, Staff :3001) on the shared class database. No application code changed. macOS, Chromium browser pane, 1440 × 900, English.
- Demo Customer. Case revision 1. S05.
- **PASS.** The session was shared with SF-UAT-004 to 007, so sign-out was the last step of the whole run.

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | As a guest, choose Customize on a product | Asked to sign in | The sign-in page opened. | [01 sign in](01_sign-in.jpg) |
| 2 | Submit valid credentials | Signed in and returned to the same product | The design tool opened for the polo that was chosen before sign-in. | [02 returned to product](02_returned-to-product.jpg) |
| 3 | Reload My orders | Still signed in | The list loaded again with the account menu. | [03 after reload](03_after-reload.jpg) |
| 4 | Account menu → Sign out | Signed out | The sign-in page opened and the header offered Sign in and Sign up. | [04 account menu](04_account-menu.jpg) · [05 signed out](05_signed-out.jpg) |
| 5 | Open `/orders` again | Asked to sign in, no data shown | Redirected to `/login?return_to=%2Forders`. `GET /api/orders` answered 401. | [06 orders asks sign in](06_orders-asks-sign-in.jpg) |

## Limits

Wrong credentials, the login limit and session expiry were not part of this case. Session expiry is covered by SF-REL-001.
