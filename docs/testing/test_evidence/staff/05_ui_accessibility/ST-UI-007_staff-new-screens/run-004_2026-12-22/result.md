# ST-UI-007 · Retest · 9bbd7c8c

**PASS** · 2026-12-22 23:18–23:24 UTC+7 · N.A. / Claude Code · Independent BUG-72 retest passed both viewports.

Sales Admin · S54 · Windows 10, Chrome 156.0.8078.129 controlled by Claude Code. The independent tester used a clean dev clone at 9bbd7c8ceb890073ced1d596636ab015eee3cd0a and a local production build on port 3001. Existing dependencies were reused with an unchanged lockfile. [Original failure](../run-001_2026-12-22/result.md) · [Fix 4f210f54](https://github.com/ankhanhwork/weavelink-project/commit/4f210f54) · [Developer retest](../run-002_2026-12-22/result.md).

| Viewport | Eighth request button | Page width | Checks |
|---|---|---|---|
| 1440 × 900 | 104 × 28 px | 1425 px | PASS |
| 360 × 800 | 104 × 28 px | 360 px | PASS |

At 100% zoom the tester measured the eighth button with getBoundingClientRect, above the 24 px minimum in both dimensions. Two cycles of click, Enter and Space opened the intended request and closed it without expanding the list. Show all exposed 36 buttons, each 28 px high. Row 12 toggled correctly and Show fewer restored eight. Twenty cancelled requests stayed hidden. No page overflow, edits or business writes. Signed out and stopped localhost. The tester added measurement overlays and masked identifying fields.

Source: staff-retest-BUG-72-9bbd7c8c.zip, Bien-ban.txt and seven original masked images. Archive SHA-256 BB98537A42D96F462D7C18D71FD453B4C4854FC59191BCC06B2B539028FA52ED. Reviewed locally. Verified, pending lead closure.

[1440-01.jpg](1440-01.jpg) · [1440-02.jpg](1440-02.jpg) · [1440-03.jpg](1440-03.jpg) · [1440-04.jpg](1440-04.jpg) · [360-01.jpg](360-01.jpg) · [360-02.jpg](360-02.jpg) · [360-03.jpg](360-03.jpg)

[Case register](../../../test_cases.md) · [Staff report](../../../test_report.md)
