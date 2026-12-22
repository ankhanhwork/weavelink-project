# SF-UAT-003 · run-002 · A guest finds a polo and its price for 60

- Regression on the current build after [run-001](../run-001_2026-12-22/result.md), 04_uat, test plan §2.1 step 7. 22:22–22:25 on 2026-12-22 (+07:00). Claude Code, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.** The same agent wrote the fixes for BUG-62 to BUG-71, so this run does not confirm them independently.
- Local Storefront (:3000) on the shared class database, application code of `c3ad2778` (`dev` `aa93efa7` plus the logo drag fix of branch `dev-qa-noprint-drag`, not merged). macOS, Playwright Chromium, 1440 × 900, English. The steps were clicked and typed by a temporary script that is not kept; the agent read every screen.
- Guest. Case revision 1. PRD M-3; S01, S14, S15.
- **PASS.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Open Home | Can tell what Dony sells and where to start | Home names the 10-piece minimum and offers "Design your uniform" and Catalog. | [01 home](01_home.jpg) |
| 2 | Search the catalogue for "ao polo" (no accents) | Polos are found | Two suggestions, then "Showing 2 of 2 garment styles". | [02 suggestions](02_suggestions.jpg) · [03 results](03_results.jpg) |
| 3 | Open the fold-over collar polo | Fabric, colours, sizes and minimum are visible | Three fabrics, three colours, S to XL, minimum 10 and maximum 499. | [04 product](04_product.jpg) |
| 4 | Choose 65/35 cotton-polyester and type 60 | One clear unit price | 124.000 ₫ per garment, and a hint that 40 more garments bring it to 119.000 ₫. | [05 price 60](05_price-60.jpg) |
| 5 | Type 600 | Told how to get a quote | "The maximum is 499 pieces per order. Contact Dony for a quote"; no unit price is shown. | [06 quantity 600](06_quantity-600.jpg) |

## Observations, already known

- Search suggestions still show raw attribute labels in two languages, such as "feature: áo polo,polo,cổ trụ…".
- The floating AI and call buttons still cover part of the quantity box at 1440 px ([BUG-29](../../../bug_report.md)).
