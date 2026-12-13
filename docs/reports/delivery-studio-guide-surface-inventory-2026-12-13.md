# Delivery Studio: guide surface inventory (13 Dec 2026)

Every place in the Studio where guides, help, tutorials or instructions are **read**, **created**, **generated**, **approved** or **sent out**. Checked against `origin/main` at deploy 564 (`51fda39d`, 4 Dec 2026). The branch is `feat/guide-modernization`. This inventory supersedes the guide list in `docs/plans/GUIDES-NEW-UI-TODO-2026-11-27.md`.

Reachability was checked two ways:
- **From code:** the menu `NAV`, the `EXPOSED` set in `src/shell.js`, and the switches in `src/features.js`.
- **In a headless Edge:** on a copy of the local data (`tests/ui/devserver.mjs 4191 tests/ui/.devdata-guide.json`).

Since 1 Dec 2026 the Studio serves the internal team only. The customer side and the showcase pages are switched off but kept in the code.

**Audience:** S = Staff (implementation team), A = Admin / project owner, C = Customer (by e-mailed file only).
**Reachable:** Menu = has a menu entry · Link = only from a button on another page · Off = switched off in `src/features.js` · Dead = no caller.

## 1. Help and onboarding (people reading about the Studio)

| ID | Surface | Where it is | Reachable | Audience | Source |
|---|---|---|---|---|---|
| G01 | **Team Guide page**: two films, one clip per menu tab, and the written guide folded underneath it (first-day roadmap, stages, Claude set-up tiles, "which one for which job", the run-the-project tiles, the menu map, the working rules) | Help > Team Guide | Menu | S | `src/teamhelp.js`, `src/teamhelp.css` |
| G02 | **Team guide on the projects home**: the same guide shown in place of the project list, with a Back button | Projects home > **Team guide** | Button | S | `src/teamhelp.js` `V.homeGuideHtml`, `src/shell.js:682` |
| G03 | **Guide me**: a guided walk with a ring on each stage and page | Top bar > **Guide me**; it also starts once by itself the first time a person opens a project | Button | S | `src/coach.js` |
| G04 | **Take the tour**: opens the demo project and starts Guide me | Projects home > **Take the tour** | Button | S | `src/coach.js:162` |
| G05 | **Menu tooltips**: the one-line hint on every menu page (rail flyout, side menu), also used by Guide me | Hover a menu entry | Menu | S | `NAV_HINT` in `src/shell.js:359` |
| G06 | **What's new**: the release notes | Help > What's new; projects home > **What's new** (drawer) | Menu | S | `src/whatsnew.js` |
| G07 | **Feedback** | Help > Feedback | Menu | S | `src/feedback.js` |
| G08 | **Privacy and data**: what the app stores, plus download or delete my data | Help > Privacy & data | Menu | S | `src/privacy.js` |
| G09 | **Demo project** (Demo: Riverside Towers), for practice | Team Guide > Walk through a demo project; Take the tour | Button | S | `src/teamhelp.js` `ACT.demoOpen` |
| G10 | **Keeping the project**: a checklist for keeping a project in good shape | Project Settings | Link | S | `src/projectguide.js` |
| G11 | **Page guide strips and explained AI panels** (`V.pageGuide`, `V.aiPanel`) | FTR, KPI, Build & test tracker, User Guide Builder; the Configuration Hub is off | Partly | S | `src/pageguide.js`, `src/delivery.js`, `src/ftr.js`, `src/cfginputs.js` |
| G12 | **"How to use this section"** and the tab hints for Transcripts and Checks | None: `V.howtoButton` and `V.tabHint` have no callers | Dead | S | `src/howto.js` |
| G13 | **Old Team guide drawer**: a stage roadmap | Replaced by G01 (`teamhelp.js` loads later and redefines `ACT.teamGuide`) | Dead | S | `src/teamguide.js` |
| G14 | **Watch the introduction** (opening tree / road animation) | Projects home button, hidden because `intros` is off | Off | S | `src/roadmap.js`, `src/features.js` |
| G15 | **Sign-in explainer** "See how Delivery Studio helps" (the road journey) | Sign-in page | Sign-in | S/C | `src/welcome.js` |

## 2. Guide films (screen recordings drawn as code)

| ID | Film | Where it plays | Screens captured | Source |
|---|---|---|---|---|
| F01 | The Team Guide film (6:16), plus about 49 clips `tg-<page id>` (one per menu tab), plus Start, Pre-session guide, Assistant, Jira and Otto | Team Guide (G01, G02) | 2 Dec 2026 (`b860f34`) | `public/films/team-guide.js`, `public/films/team-guide/*.webp`, `tools/film-shots/team-guide.*` |
| F02 | Set up Claude (2:22), clips `cs-*` | Team Guide; Claude setup > Start here | 2 Dec 2026 | `public/films/claude-setup.js` |
| F03 | Contract intake, step by step (1:20) | Team Guide under 1. Contract & plan | 2 Dec 2026 | `public/films/contract-intake.js` |
| F04 | Plan timeline: re-planning (1:26) | Team Guide under 1. Contract & plan | 2 Dec 2026 | `public/films/plan-replan.js` |
| F05 | Film player (poster, chapters, full screen, offline download, save as video) | Every film card | n/a | `src/filmplayer.js` (`V.FILMS`, `V.filmCard`) |

Every film screen was captured **before** the shell change of 4 Dec 2026 (deploy 564: 64 px top bar, 36 px module tabs, Updates bell, account circle).

## 3. Claude, AI and MCP set-up and use

| ID | Surface | Where it is | Reachable | Source |
|---|---|---|---|---|
| C01 | **Claude setup page**, with tabs Start here, 1. Connect Claude, 2. Waiting jobs, 3. Facilio skills, 4. How it works, and under More: Answers waiting, Claude use. It also has the setup message, the 10-piece checklist, Export the written guide (HTML) and the film card. | Claude & tools > Claude setup | Menu | `src/claudesetup.js`, `src/claudewatch.js` |
| C02 | **Facilio skills set-up guide** (the Facilio Implementation Toolbox) | Claude setup > 3. Facilio skills | Menu | `src/implskills.js` |
| C03 | **Claude skills drawer**: ZIPs and install commands for the recommended skills | Team Guide tile **Install the skills**; the skills note in Open in Claude | Button | `src/claudeskills.js`, `public/skills/*.zip` |
| C04 | **Claude helper light** and its explanation pop-up | Top of the Assistant (chat button, bottom right) | Always | `src/helper.js`, `work/server/_helper.mjs` |
| C05 | **Open in Claude** hand-off prompts and their messages | Every Open in Claude / Ask Claude button | Always | `src/claudelogic.js`, `src/claudehand.js` |
| C06 | **Assistant box**: mode menu (Auto, Project AI, DeepSeek, Claude) and the Claude usage card | Chat button, bottom right | Always | `src/assistant.js` |
| C07 | **Import from Claude** | Assistant and the pages that take a Claude result | Button | `src/claudeimport.js` |
| C08 | **Connector help** that Claude reads: the `connector_help` tool, the recipes and the skills text | Through the connector, in the person's own Claude | Connector | `work/server/api.mjs`, `work/server/_skills.mjs`, `work/work.json` |
| C09 | **Transfers**: what Claude saved, waiting for a person to approve | Claude & tools > Transfers | Menu | `src/transfers.js` |
| C10 | Team Guide sections about Claude: roadmap steps rm-2 to rm-11, Set up your Claude tiles, Which one for which job | Help > Team Guide (written guide) | Menu | `src/teamhelp.js` `ROADMAP`, `SETUP`, `JOBS` |

## 4. Schedule and plan guidance

| ID | Surface | Where it is | Reachable | Source |
|---|---|---|---|---|
| P01 | Requirement schedule (session plan, Edit Excel, Pre-session guide) | 1. Contract & plan > Kick-off, plan and schedule > Requirement schedule | Menu | `src/requirements.js`, `src/wsplan.js`, `src/planner.js` |
| P02 | Plan timeline (Gantt, re-planning, baseline, reasons for date changes, export) | 1. Contract & plan > Kick-off, plan and schedule > Project plan > Timeline & planning (`#/timeline`) | Menu | `src/timeline.js`, `src/ganttexport.js` |
| P03 | Pre-session guide (one HTML file for the customer) | Requirement schedule > Pre-session guide | Button | `src/prepguidehtml.js` |
| P04 | Schedule guidance in the Team Guide, in the films and in Otto's plan nudges | G01, F01, F04, `work/server/_nudges.mjs` | n/a | See the schedule audit |

The full detail is in `delivery-studio-schedule-guide-audit-2026-12-13.md`.

## 5. Guide authoring (people making guides for the customer)

| ID | Surface | Where it is | Reachable | States | Source |
|---|---|---|---|---|---|
| A1 | **Guides & Videos**: a file browser of guides, videos and folders. **+ New** opens a wizard that asks Claude for a guide. | 6. Training guides > Guides & Videos | Menu | Guide Draft / Approved; video To make / Ready | `src/guideslist.js` |
| A2 | **Drafts to review**: the guides Claude wrote | Banner on A1 | Link | Draft / Approved / Rejected; the project owner approves | `src/guideslist.js`, `src/lifecycle.js` |
| A3 | **User Guide Builder**, with tabs Document, Edit, Style, Check and send, Versions | Buttons on A1 only | Link | Draft / Approved, version history; the owner approves | `src/guidebuilder.js`, `src/guidedraft.js`, `src/docpaper.js`, `src/guideupdate.js` |
| A4 | **Video to Guide** | Buttons on A1 and A3 | Link | None (saved walkthroughs) | `src/vidguide.js` |
| A5 | **UAT guide** (written by Claude) | 5. UAT & FTR > UAT guide is in `NAV` but **missing from `EXPOSED`**, so the tab never shows | Link only | Draft / Approved | `src/uatftr.js` |
| A6 | **FTR Report** (document paper; the Excel workbook is on its second tab) | 5. UAT & FTR > FTR Report | Menu | Draft / Approved | `src/uatftr.js`, `src/ftrreport.js` |
| A7 | **UAT test guide** HTML, built from the test cases | A1 card; UAT page | Button | None | `src/uatguide.js` |
| A8 | **Data onboarding** HTML for the customer | 2. Requirement sessions > Data onboarding | Menu | None | `src/onbhtml.js` |
| A9 | **Customer User Guide**, Module guides, Learn & Prepare, Connecting Your Systems, project guides | Customer View / Customer portal | Off | Published / not published | `src/guide.js`, `src/learnlib.js`, `src/prepare.js`, `src/guideextra.js`, `src/clientguides.js` |
| A10 | **Product Tour**, Dashboard Gallery, Discover more, Facilio Screens | Show Facilio | Off | n/a | `src/seefacilio.js`, `src/tourplayer.js`, `src/explore.js`, `src/demokitview.js` |

## 6. Documentation in the repository that guides people

| ID | Document | Use |
|---|---|---|
| D01 | `CLAUDE.md`, `HANDOFF.md`, `README.md`, `src/README.md`, `work/README.md` | For contributors and Claude sessions, not for app users |
| D02 | `docs/operations/*` (DEPLOY, DEPLOYS, JIRA-WEBHOOK, which is parked) | For operators |
| D03 | `docs/plans/GUIDES-NEW-UI-TODO-2026-11-27.md`, `GUIDE-FILMS-*`, `TEAM-GUIDE-FILMS-*`, `CLAUDE-SETUP-VIDEO-*` | Earlier guide plans; superseded by this work |
| D04 | The Claude setup written-guide export (HTML file) | Generated from C01 |

## Counts
- **Surfaces in use:** 35 (G01 to G11, F01 to F05, C01 to C10, P01 to P03, A1 to A8). The schedule guidance P04 is covered in its own audit.
- **Switched off but kept:** A9, A10, G14.
- **Dead code:** G12, G13.
- **Reachable only by a button, no menu entry:** A2, A3, A4, A5 (by a defect), A7, C03.
