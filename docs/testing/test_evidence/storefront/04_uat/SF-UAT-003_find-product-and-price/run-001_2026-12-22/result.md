# SF-UAT-003 · run-001 · A guest finds a polo and its price for 60

- Initial, 04_uat, outside the release cycle. 19:48–19:49 on 2026-12-22 (+07:00). Claude Code, through the desktop app's browser pane, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.**
- Local apps from `dev` `477efc14` (Storefront :3000, Staff :3001) on the shared class database. No application code changed. macOS, Chromium browser pane, 1440 × 900, English.
- Guest. Case revision 1. PRD M-3; S01, S14, S15.
- **PASS.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Open Home | Can tell what Dony sells and where to start | Home names the 10-piece minimum and links to the catalogue. | [01 home](01_home.jpg) |
| 2 | Search the catalogue for "ao polo" (no accents) | Polos are found | Two suggestions, then "Showing 2 of 2 garment styles". | [02 suggestions](02_suggestions.jpg) · [03 results](03_results.jpg) |
| 3 | Open the fold-over collar polo | Fabric, colours, sizes and minimum are visible | Three fabrics, three colours, S to XL and the minimum of 10 are shown. | [04 product](04_product.jpg) |
| 4 | Choose 65/35 cotton-polyester and type 60 | One clear unit price | 124.000 ₫ per garment, and a hint that 40 more garments bring it to 119.000 ₫. | [05 price 60](05_price-60.jpg) |
| 5 | Type 600 | Told how to get a quote | "The maximum is 499 pieces per order. Contact Dony for a quote". | [06 quantity 600](06_quantity-600.jpg) |

## Observations, not logged as defects

- Search suggestions show raw attribute labels in two languages, such as "feature: áo polo,polo,cổ trụ…".
- The floating AI and call buttons cover the right end of "Customize this product" at 1440 px too. [BUG-29](../../../bug_report.md) described this at 360 px.
