# Screen Spec: S03 Contact Dony

| Field | Value |
|---|---|
| Screen ID | `S03` |
| Screen name | Contact Dony |
| Actor | Guest and authenticated users |
| Priority | Should (MVP) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/contact` |
| Mockup image | img/S03-01-contact.png |
| Status | Approved final demo specification; synced with the website 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): minimum 10 (C-06); owner answers 2026-12-22 (C-07) |


## 1. Purpose

**Shown when:** A visitor opens Contact from the storefront header, the footer or a Home page call to action. The page is bilingual (header language toggle) and read-only: it presents Dony's public contacts, what to prepare before asking for a quote, and the workshop on Google Maps. There is no enquiry form (S03-001).

**The user leaves this screen when:** They call, open Zalo, email, open the website or a social profile, open the map, or follow a storefront navigation link.

## 2. Mockup

![Contact Dony screen mockup](img/S03-01-contact.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Storefront header | Navigation | Home, Catalog, Contact (+ My designs, My orders when signed in) | Yes | Shared storefront layout (S01). |
| 2 | Contact card | Section | Kicker "Contact Dony", heading "Have a uniform question? We have answers.", lead text; photo background | Yes | Fixed content. |
| 3 | Call the uniform team | Button link | `tel:` public phone number (S49) | Yes | Tap-to-call. |
| 4 | Message us on Zalo | Button link | Dony's Zalo link, new tab | Yes | Accessible name notes "opens in a new tab". |
| 5 | Workshop | Text | Address (public address, S49) and opening hours (in the selected language) | Yes | Opening hours are fixed content. |
| 6 | Phone | Link list | Public phone number (S49) and the additional overseas phone with its label | Yes | `tel:` links; the additional phone is fixed content. |
| 7 | Email | Link list | Public email (S49) and the secondary email addresses with their labels | Yes | `mailto:` links; an empty public email is hidden; secondary emails are fixed content. |
| 8 | Website and Follow Dony | Links | Dony website and social profiles, new tab | Yes | External links. |
| 9 | What helps us quote faster | Numbered steps | Product, Quantity, Logo & colours | Yes | Fixed content. The Quantity step says "Orders start from 10 pieces" (VI "Dony nhận đơn từ 10 sản phẩm"), matching the system minimum (MFG-04 BR-002; owner answer to C-06, BUG-30). |
| 10 | Visit the workshop | Map | Google Maps embed pinned by Dony's own place ID (owner decision 2026-12-21), loaded lazily | Yes | No API key; `referrerpolicy` set. |
| 11 | Address card | Card over the map | Place name, address and public phone number (S49), opening hours and "Call us" | Yes | `tel:` link. |
| 12 | Footer | Navigation | Shared storefront footer (configured company address, phone and public email, Product catalog, Contact us) | Yes | S01 pattern. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Default | All sections in the selected language. | Page opened |
| Map loading | The map area stays empty until the embed loads. | Map not yet loaded |
| Reduced motion | Entrances without animation. | `prefers-reduced-motion` |

If the configuration cannot be read, built-in fallback phone, address and email are shown.

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Call the uniform team / phone / Call us | Activate | Start a phone call on supported devices. | External phone handler |
| 2 | Message us on Zalo | Activate | Open Zalo in a new tab. | External |
| 3 | Email | Activate | Open the email app. | External mail handler |
| 4 | Website / social | Activate | Open in a new tab. | External website |
| 5 | Header links | Activate | Navigate. | S01, S14, S25, S34 |

Portal: Guest and authenticated users. Route: `/contact`.

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | The page shows no account, order or staff data. | Project baseline |
| SR-004 | Use only Dony's own public contacts; do not invent company facts. | Project baseline |
| S03-001 | This is a public read-only information page; do not add a contact form, submission, inbox, or response-time promise (the unused form component was deleted). | MFG-04/FR-001; S03 confirmed behavior |
| S03-002 | The phone, address and email on this page and in the footer come from System configuration (S49); an empty value hides it, and built-in fallback values are shown when the configuration cannot be read. Opening hours, social links, Zalo, map, website, the additional overseas phone and secondary emails with their labels are fixed page content. | MFG-12; owner answers 2026-12-22 (C-07) |
| S03-003 | The map is pinned to Dony's own Google Maps listing (owner decision 2026-12-21). | Owner decision |
| S03-004 | Contact details were reported in the 21 May 2025 source; the owner keeps the phone, address and public email current in System configuration (S49) and the other contacts in the fixed page content. | S03 source note |

### Acceptance scenarios

1. `/contact` shows the contact card with call and Zalo buttons, workshop address and hours, phones, emails, website and social links.
2. The map shows Dony's workshop pinned by its Google Maps listing; the address card has a working "Call us" link.
3. No form submission exists on this page.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-001 | Read-only Contact page with map, call and Zalo buttons, email and social links; no contact form. |

## 8. Responsive and accessibility notes

Support 360px through desktop. Keep headings semantic, contact links keyboard-operable with visible focus, text contrast at least 4.5:1 (3:1 for large text), and pointer targets at least 24px. Phone and external website actions must have clear accessible names. Preserve safe input after recoverable failures.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Should the page read the configured company contacts instead of fixed content? Owner answers 2026-12-22 (C-07): yes for phone, address and email; other content stays fixed. | No | Resolved |

## 10. Sources

- [Thanh Niên — Đồng phục DONY - Xưởng may đồng phục chuyên nghiệp, giá tốt](https://thanhnien.vn/dong-phuc-dony-xuong-may-dong-phuc-chuyen-nghiep-gia-tot-185250521140043262.htm)
- [Dony Yellow Pages listing](https://www.yellowpages.com.vn/listings/1187834433/cong-ty-tnhh-may-mac-dony.html)

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error and success states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
