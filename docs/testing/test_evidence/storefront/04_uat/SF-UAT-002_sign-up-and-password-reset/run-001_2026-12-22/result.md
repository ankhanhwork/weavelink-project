# SF-UAT-002 · run-001 · A new buyer signs up, forgets the password and sets a new one

- First run, 04_uat, test plan §2.1 step 7. 22:58–23:30 on 2026-12-22 (+07:00). Quốc Anh (QA) typed every email, code and password. Claude Code opened the pages, recorded the server answers and took the screenshots. **Accepted by Quốc Anh (QA) on 2026-12-22, 23:32 (+07:00).**
- Local Storefront (:3000) from `dev` `c8a56c52` on the shared class database. Playwright Chromium window and, for the new password, the browser pane of the Claude app. English, desktop width.
- A real mailbox of the member. The address, codes and passwords are not recorded, and the screenshots hide them. Case revision 1. PRD M-1; S04 scenarios 1, 2, 4; S06, S07.
- **PASS.** The account works only after the code. After the reset the new password works and the old one does not. No defect; two observations.

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Sign up with an email that is already registered | Refused, account not duplicated | 409 `EMAIL_IN_USE`. The member used another mailbox. | Server status |
| 2 | Sign up with a new email | A code is sent; no access yet | 202, "If eligible, a verification email will be sent", with a field for the 6-digit code. | [code sent](01_code-sent.jpg) |
| 3 | Sign in before entering the code | Refused with the reason | 403, "Your email is not verified yet. Request a new verification email below." | [sign in before code](02_sign-in-before-code.jpg) |
| 4 | Enter the emailed code | The account is ready | The code arrived in the mailbox and was accepted about a minute after sign-up. "Email verified successfully. Your account is ready!" | [verified](03_verified.jpg) |
| 5 | Sign in | Signed in | Lands on the catalogue as a customer. | [signed in](04_signed-in.jpg) |
| 6 | Forgot password | Neutral answer, email sent | 202, "If the account is eligible, a password reset email will be sent." The email arrived. | [reset sent](05_reset-sent.jpg) |
| 7 | Ask again, several times | Fourth request within an hour refused | The first three requests were answered with 202 and every later one with 429, "Too many requests. Try again later." See observation 1 for the third. | Server status |
| 8 | Enter the code with an email other than the registered one | Refused | 409, code not used up. | Server status |
| 9 | Enter the code and a new password | Password changed, old sessions closed | "Password updated. Sign in with your new password." at 23:27:30. The account had no open session afterwards (read-only query). | [password changed](06_password-changed.jpg) |
| 10 | Sign in with the old password | Refused | 401, "Sign-in failed. Check your details and try again." at 23:30:08. See the note on the first attempt. | [old password](07_old-password.jpg) |
| 11 | Sign in with the new password | Signed in | 200 at 23:29:05, lands on the catalogue. | [new password](08_new-password.jpg) |

**First attempt at step 10.** At 23:28:31 the sign-in meant for the old password succeeded. The account has one password at a time, so the member had most likely typed the new one. The step was repeated with the first password and refused. Which password was typed rests on the member's word, because nothing typed is recorded.

## Observations, not logged as defects

1. The third reset request came 16 seconds after the second. The mail service refused it (one email a minute), but the page still said that an email will be sent. S06 asks for the same neutral text in every case, so a clearer message needs an owner decision.
2. The forgot password page speaks only of a link and has no way to the page where the 6-digit code is entered. The member had been asked to use the code instead of the link, stayed on this page for some minutes and used up the hourly limit. A link such as "I have a code" would help; the spec does not ask for it.

## Cleanup and limits

- The new account stays in the shared class database with the member's real address. It has no orders or designs from this run, and its sessions are closed.
- Not covered: the link in the emails, an expired code, Resend verification, phone width and Vietnamese.
