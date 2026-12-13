# Hidden tabs: the temp folder

Tabs taken out of the Delivery Studio menu are kept here so any of them can be brought back later and fitted to the current design (user, 13 Nov 2026).
Each file is a **copy taken on 13 Nov 2026** of the source that draws the tab. The live code in `src/` is not removed, because other features still use it (for example `roles.js` gives the BRD its role matrix, `solution.js` writes the solution text, `module.js` holds the field and form model). Only the menu entry is gone.

## How to bring a tab back
1. Add its view id back to the menu: the stage group in `NAV` in `src/shell.js`, and to `EXPOSED` in the same file.
2. Compare the copy here with the live file in `src/` (`git diff --no-index archive/hidden-tabs/<file> src/<file>`). The live file may have moved on; start from it and take what you need from the copy.
3. Restyle it to the current look (the "Direction A" block in `src/projfx.css`), run `npm test`, and update `tests/nav_exposed.mjs`.

## The hidden tabs

| View id | Tab | Who saw it | Copy here | Why it was hidden | Live code still used by |
|---|---|---|---|---|---|
| ~~modules~~ | System Modules & Form Builder (back 16 Nov 2026 as Forms & templates, stage 2 Module design) | Team | `module.js` | Stage 3 trimmed: fields and forms come from Claude's reading of the transcripts | Solution page, BRD (fields, forms), Claude jobs |
| ~~flow~~ | State Flow Builder | Team | `flowbuilder.js` | **Back in the menu on 16 Nov 2026** as "State flow builder" next to the Process whiteboard, which keeps a saved flow in step | Whiteboard, BRD, Solution page |
| rsquestions | Questions (Requirement sessions) | Team | `qbank.js` | 16 Nov 2026: folded into the Workshop room (Add a question, Import questions per session, Ask Claude for questions, Edit); old links open the Workshop room | Workshop room (its actions), floating window |
| ~~roles~~ | Roles & Access Permissions (back 16 Nov 2026 as Roles & access, stage 2 Module design) | Team | `roles.js` | Stage 3 trimmed: roles follow the whiteboard flow (who presses each arrow) | BRD role matrix, Solution page |
| ~~notifications~~ | Notifications (back 16 Nov 2026, stage 2 Module design) | Team | `notifications.js` | Stage 3 trimmed: notifications are added when a whiteboard flow is saved | BRD, Org package |
| cfginputs | Configuration & org package | Team | `cfginputs.js` | Stage 3 trimmed | Org package export |
| solution | Solution (text editor) | Team | `solution.js` | Replaced in the menu by the Solution page (`solmap.js`); still opens from "Review the solution text" | Solution page, BRD |
| ~~mailtab~~ | Customer mail (back in the menu; since 24 Nov 2026 the ONE place for project mail) | Team | `mailinbox.js` | Was hidden while the mail search was off | Customer mail page |
| tasks Email tab | Email (a tab on the Tasks page) | Team | `tasks-email-tab.js` | 24 Nov 2026: showed the same records as Customer mail; the Tasks page now links there | Customer mail page (`V.mailView`) |
| uatguide | UAT guide | Team | `uatftr.js` | Not finished in the Part E revamp | FTR and UAT pages |
| aiwork | Deliverables & AI | Team | `lifecycle.js` | Not finished in the Part E revamp | Project lifecycle |
| inbox | Inbox | Team | `inbox.js` | Kept hidden until rebuilt | none in the menu |
| overview | Project overview (old) | Team | `overview.js`, `overviewhub.js`, `overviewhub-2026-11-25.js` | Duplicated the Dashboard. **25 Nov 2026:** its Overview tab is also gone from the Project cycle hub (Stages, Roadmap, Plan vs actual, Report pack stay); old links land on Stages | Project dashboard |
| msaflow | Contract (the old guided page: Agreement, Scope check, Terms & integrations, 6 steps) | Team | `msaflow.js`, `msaflow-2026-11-25.js` | Duplicated Contract intake. **25 Nov 2026:** old links (contract, scope, planner, msaflow, msafind, contracts, the Dashboard KPI cards) still opened it; now they land on the menu pages. What only it had moved: Know Your Contract, MSA scope, Scope check, Scope document, Terms & integrations are tabs of Contract intake; Session list, Module distribution, Attendees, Schedule changes, Excel & publish (with Publish schedule to customer) are tabs of Requirement schedule. Not moved (Contract intake and the kick-off pack do them now): its own upload, rule-based extraction, Proposals & order, Live schedule, Finalise | Contract intake, Requirement schedule |
| transcripts | Requirements (old hub: Transcripts & requirement confirmation, Prepare questions, Use cases) | Team | `transcripts-2026-11-25.js`, `workshubs-2026-11-25.js` | 25 Nov 2026: duplicated Transcripts. Requirements register (with Open questions, Review history, Session → BRD), Use cases and Prepare questions are tabs of Transcripts; its own Transcripts tab, Upload transcript and three jump-away buttons are gone there (older uploads stay readable under "Older uploads" while a project has any) | Transcripts |
| checks | Checks & Validations (old page of its own) | Team | none (`src/checks.js` unchanged) | 25 Nov 2026: duplicated Checks & validations. All its tabs (Readiness, Validation, Module status, Scope coverage, Source checks, Change history) are the "Readiness & validation" tab of Checks & validations | Checks & validations |
| schedule (team) | Workshop Schedule as the team saw it | Team | none | 25 Nov 2026: the customer's page; team links now open Requirement schedule. Customers keep it | Customer menu |
| showcase | Showcase | Team | `showcase.js` | Duplicated another tab | Home |
| agentguide | Agent guide | Customer | `clientguides.js` | Duplicated another tab | Client guides |

Tabs removed earlier with no page file of their own (supportdesk, agents, agentdata, agentrules, agenttest, vstudio, transition) were routes or sub-views; their history is in git (`git log -S "<id>" -- src/shell.js`).
| guides tabs | Training: Library, Create and Review tabs | Team | `guideslist-3tabs-2026-11-24.js` | 24 Nov 2026: replaced by one list with + New guide in three steps (user: too many buttons, tabs and details) | the Training page (`src/guideslist.js`) |
| guides list | Training: the one-column row list (a big blue button per row, folders mixed into the list) | Team | `guideslist-rowlist-2026-11-24.js` | 24 Nov 2026: replaced by the file-browser style list (command bar with + New, breadcrumb with Back, Name/Type/Status/Modified columns, folders first, Videos to make folded) | the Training page (`src/guideslist.js`) |

## Module page tabs (30 Nov 2026)

User, 30 Nov 2026: a module page keeps only **Templates**, **Fields** and **Custom buttons** (Claude fills them from the requirement sessions; custom buttons can create a module or generate or run a script). Views, Related, Automation, Requirements, Review, Internal notes and Process are no longer shown. Their code is still live, so no copy is kept here: `TABS.*` in `src/module.js`, `V.modTabBody.views` in `src/views.js`, `V.modTabsExtra` / `V.modTabBody` in `src/extras.js`.

To bring one back: add its id to `SHOWN` and its entry to `shownTabs` in `V.module.html` (`src/module.js`), and draw its body from `TABS[t]` or `V.modTabBody[t]` again.

## Switched off on 1 Dec 2026 (internal team only, for now)

These pages are hidden by a switch in `src/features.js`, not taken out of the menu. Their code, records and connector tools stay exactly as they are, so no copy is kept here: setting the switch to `true` brings every page of that switch back (menu, buttons, links). While a switch is off, links, bookmarks and saved layouts that name its pages land on the Dashboard, and Tabs & Layouts cannot show them.

| Switch | Pages and parts | Who saw it | Why it was switched off | Still running behind it |
|---|---|---|---|---|
| `customerSide` | Customer Introduction, Learn & Prepare, Module guides, Connecting Your Systems, Customer User Guide, Customer Portal, Preview as customer | Customer, team | The Studio is for the Facilio team for now; the customer view comes back once it is designed. Customer-facing content goes out as HTML by e-mail. | Nothing; the records stay |
| `showcase` | Product Tour, Dashboard Gallery, Discover more, Facilio Screens, Admin > Discover more | Customer, team | Showcase pages, not delivery work | Nothing |
| `intros` | Every older tree animation (the growing tree with its step markers): the opening tree intro, the roadmap story after sign-in and its replay buttons (account menu, projects page, Learn & Prepare), "See how Delivery Studio helps", "Discover more" and the product-window story on the sign-in page | Everyone | Not needed for the team (user, 1 Dec 2026: "remove all other tree animation ... put them in hidden area") | The sign-in page shows the grown tree instead, as its whole background, moving in the air with no step markers (ambient mode of `src/animation/treeintro.js`). `?intro=1` still plays the full intro. |
| `taskTools` | Tickets, Support Desk tab, Customer mail (Tasks came back on 2 Dec 2026, see below) | Team | Jira and Support Desk do this work | The server pauses ticket reminders, the daily stage task run and the hourly mail search (`TOOLS_PAUSED` in `work/server/_missed.mjs`, `MAIL_OFF` in `work/server/_jobsapi.mjs`); set both back with the switch. |

**Tasks are back (user, 2 Dec 2026)** as an optional quick list next to Jira: import from Excel or a Jira CSV, export to Excel, Open in Jira (the project keeps one Jira link; a task imported from Jira keeps its issue key). Otto tells the assignee when a task is assigned, due soon or overdue, with a morning list; standard stage tasks are not made by themselves. The Team Guide clip `tg-tasks` is still archived (its screens show the earlier page). Check: `tests/ui/tasks-jira-check.mjs`.
| `layouts` | Tabs & Layouts and its custom pages (**back on 13 Dec 2026**, user) | Team | One standard menu for everyone | Saved layouts are kept and apply again when the switch is on |
| `adminPortfolio` | Admin > Dashboard (Command center and its tabs) | Admin | One real project so far; portfolio views come back with more projects | Admin Assistant and Otto's nudges (plan timeline only) |

## Team Guide film clips of switched-off pages (2 Dec 2026)

The Team Guide film (`public/films/team-guide.js`) was retaken on 2 Dec 2026 for the 1 Dec 2026 sidebar. Clips of pages that a switch in `src/features.js` hides were taken out of the film, so no clip shows a hidden page. The old film code and those screens are kept here; the screens of every other page were retaken from the current app.

| Clip | Page | Switch | Copy here |
|---|---|---|---|
| tg-tasks | Tasks (with its New task drawer) | `taskTools` | `films/team-guide/tasks.webp`, `films/team-guide/tasks+.webp` |
| tg-mailtab | Customer mail | `taskTools` | `films/team-guide/mailtab.webp` |
| tg-supportdesk | Support Desk | `taskTools` | `films/team-guide/supportdesk.webp` |
| tg-seefacilio | Product Tour | `showcase` | `films/team-guide/seefacilio.webp` |
| tg-customer | Preview as customer | `customerSide` | `films/team-guide/customer.webp` |
| (no clip) | Module guides screen | `customerSide` | `films/team-guide/learnlib.webp` |
| tg-workspace | Tabs & Layouts | `layouts` | `films/team-guide/workspace.webp` |

The whole film as it was (beats, wording, Otto's task scenes) is `films/team-guide-2026-11-26.js`. To bring a clip back: switch its page on, retake its screen with `tools/film-capture.mjs team-guide` (add the page to `PAGES` in `tools/film-shots/team-guide.mjs`) and add the page to its group in `GROUPS` in `public/films/team-guide.js`.
