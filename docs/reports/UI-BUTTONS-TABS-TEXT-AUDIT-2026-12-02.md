# Buttons, tabs and help text: audit (2 Dec 2026)

Roadmap item A00, step 1. Measured on the live code (`main` at `f5f104c`, deploy 558) with local data, staff and Admin views, every sidebar entry and every first-level page tab: 115 screens at 1440 px, 108 at 1366 px and 1100 px. Tool: `tests/ui/clutter-audit.mjs` (now also records each button's size, tab rows that wrap, overflow, overlap or cut a label, and the help lines; `VW=1366` sets the width). No page errors. Older clutter counts: `UI-UX-OVERHAUL-AUDIT-2026-11-24.md`.

## 1. Buttons: too small and too many sizes
966 different buttons. Heights:

| Height | Buttons |
|---|---|
| under 24 px | 61 |
| 24 to 27 px | 208 |
| 28 to 31 px | 63 |
| 32 to 35 px | 296 |
| 36 to 39 px | 113 |
| 40 px and up | 225 |

So a third (332) are under 32 px, and there are six different heights and seven text sizes (13 to 18 px). The same kind of button is a different size on different pages.

Worst pages (buttons under 32 px):
- **BRD & sign-off > BRD Draft:** 24, mostly the 22 x 22 px "Mark ... as reviewed" ticks.
- **Go-live & handover > Solution document:** 19 (More 32 x 18; Add the org package, Write with Claude, Update the solution document, HTML, PDF all 24 px high).
- **Home > Project cycle > Report pack:** 12. **Solution design > Process whiteboard:** 12 (the whiteboard tool row).
- **Contract intake > Scope check:** 9 (the filter chips). **Workshop room:** 8. **Mockup (Meteor):** 7. **Hypercare:** 7. **Team Guide:** 7. **Checks & validations:** 6.
- **Everywhere:** "More" is 32 x 18 px on 59 screens; the "Activate Claude / How it works / Later" banner buttons are 24 px on 9 screens.
- The Solution design proposals in the user's screenshot (Apply, Dismiss, Ask Claude for this module's flows, Generate its flow with Claude, More) are in the same 24 px group.

## 2. Tab rows that break
9 tab rows wrap onto a second line. The last tab drops below the others:

| Where | Width |
|---|---|
| Home > Project cycle > Report pack (8 long tab names) | all widths |
| PMO > Governance & RAID > RAID log | all widths |
| PMO > Change Requests (8 tabs with counts) | all widths |
| BRD & sign-off > BRD Draft (document chip, + New BRD, Import a BRD, BRD settings) | all widths |
| Go-live & handover > Solution document (the same row) | all widths |
| Claude & tools > Claude setup ("Claude use" drops to a second line; seen on screen) | all widths |
| Claude & tools > Facilio tools | all widths |
| Home > Dashboard (8 tabs) | 1100 px |
| Contract & plan > Contract intake (6 tabs) | 1100 px |

None overlap or cut a label; they wrap. Causes: long tab names, counts glued to the names ("Requested0"), and pages inside Settings that lose width to the second side menu.

## 3. Help text: about 6,000 words on screen
297 different help lines of six words or more (about 5,980 words). Most per screen: Team Guide 16, Project cycle 15, Solution document 12, Admin > Assistant 12, Project Settings > People & access 11, Admin > AI provider 11.

Repeated on many screens:
- 9 screens: "Your Claude helper has not checked in yet. Drafts, file imports and morning reminders wait ..."
- 7 screens each: the PMO lines ("Sign-offs, risks, decisions, actions and minutes shared between ...", "Scope changes with effort, price and timeline effect ...") and "New here? Start with the first tab. Add the connector once, then use Open in Claude on any page."
- 5 screens: "Only System modules and Custom modules are Facilio modules ..."

Long lines that explain how a page works (each 30 to 50 words): Project cycle ("The eight-stage roadmap ..."), Report pack filters, Traceability & quality (two lines), Contract intake, Know Your Contract, Terms & integrations, Requirement schedule, Workshop room, Use cases.

Not help text: some counted lines are the BRD and solution document preview itself ("This document records the business requirements ...", "[To be confirmed]"). Those stay.

## 4. Decisions needed (step 2, with the user)
1. **Button sizes:** proposal: page actions 36 px high, row and table actions 32 px, icon-only buttons at least 32 x 32 (the review ticks too), text 14 px, 8 px corners; one solid blue button per page.
2. **Tabs:** proposal: always one line; shorter names; counts in a small grey number after the name; if a row still does not fit, the last tabs go under "More".
3. **Help text:** proposal: keep one short line (12 words at most) under each page title; move the "how this page works" text behind a small "How it works" link; show the Claude helper line once (in Claude setup and the bell), not on every page.

## Not checked
The customer view (switched off), pop-ups and drawers opened by buttons (the audit clicks tabs only), and the 1920 px width.
