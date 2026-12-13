# Delivery Studio: guide source audit (13 Dec 2026)

This audit records which sources were read to decide what the guides must say, and how current each one is. The functional source of truth is the code on `origin/main` at deploy 564 (`51fda39d`, 4 Dec 2026), checked in a headless Edge on a copy of the local data. The visual source of truth is the Facilio reference-led UI as it is on main.

## Branch decision
- **`feat/facilio-reference-ds`** is 103 commits behind `origin/main` and 22 ahead of it.
  - Main already carries the Facilio reference-led look (merged 27 Nov to 1 Dec).
  - It also carries the work after that: the 1 Dec menu, the guide films retaken on 2 Dec (deploy 557), the design-system values (`d823d04`) and the Facilio shell (deploy 564).
  - The 16 commits that exist only on `feat/facilio-reference-ds` are the Admin redesign and the Dashboard page; neither changes a guide.
- The guide work therefore branches from `origin/main` as `feat/guide-modernization`.
- The other session's uncommitted changes in the main folder were left untouched. The work is done in a separate worktree.

## Sources read

| Source | Last commit | Area | Status | Guides that depend on it |
|---|---|---|---|---|
| `CLAUDE.md` (project rules) | `bc7be41` 2 Dec 2026 | Everything: menu, look, internal-team scope, Otto, Jira parked | Current | All |
| `HANDOFF.md` | `daec64f` 2 Dec 2026 | Last work done (deploys 557 to 561) | Current up to 561; 562 to 564 are only in DEPLOYS | Team Guide, films |
| `docs/operations/DEPLOYS.md` | `51fda39d` 4 Dec 2026 | Deploy 564 = Facilio shell in both menu formats | Current | Films, Guide me |
| `docs/ROADMAP-REQUIREMENTS.md` | `2cf6508` 2 Dec 2026 | Pending items A00 to A03 | Current | None directly |
| `docs/01-product-requirements.md` … `06-implementation-plan.md` (the PRD set) | Before Nov 2026 | Product scope | **Older than the 1 Dec scope change**; read for intent only, never as proof of behaviour | n/a |
| `docs/04-ui-ux-design.md`, `docs/design/master-design-system/*` | `d0f602b` 24 Nov 2026 | Master design system | Current for tokens; the Facilio reference rules override the look | Visual check of guide pages |
| `docs/design/delivery-studio-design-system.md` | `d823d04` 2 Dec 2026 | Facilio reference-led rules | Current | Visual check |
| `docs/design/facilio-dsm-reference.md` | `bc7be41` 2 Dec 2026 | Facilio design-system values | Current | Visual check |
| `docs/plans/delivery-studio-ui-migration-plan.md`, `docs/reports/facilio-reference-ui-audit.md` | 27 Nov 2026 | Migration of screens | Current; superseded on the shell by deploy 564 | Films, Guide me |
| `docs/plans/GUIDES-NEW-UI-TODO-2026-11-27.md` | `063d512` 27 Nov 2026 | Earlier guide to-do list | **Partly done** (films retaken 2 Dec); superseded by this work | All guides |
| `docs/plans/GUIDE-FILMS-CLAUDE-AND-TEAM-PLAN-2026-11-26.md`, `TEAM-GUIDE-FILMS-PLAN-2026-11-25.md`, `CLAUDE-SETUP-VIDEO-PLAN-2026-11-25.md` | 25 to 26 Nov 2026 | How the films are made | Current as method | F01 to F04 |
| `docs/plans/OTTO-JIRA-NUDGES-PLAN-2026-12-01.md`, `docs/operations/JIRA-WEBHOOK.md` | `f5f104c` 2 Dec 2026 | **Jira nudges parked**; do not set up the webhook | Current | Team Guide Jira and Otto text, `tg-jira` and `tg-otto` clips |
| `archive/hidden-tabs/README.md` | `d42faf6` 2 Dec 2026 | What is switched off and why | Current | Customer guides, showcase |
| `docs/reports/ui-coverage-register-2026-11-27.md` | 27 Nov 2026 | Screens covered by the UI checks | Older than the 1 Dec menu | n/a |
| `src/features.js` | main | Switches: customerSide, showcase, intros, taskTools, layouts, adminPortfolio, orgPackage all off | Current | Every guide that names a switched-off page |
| `src/shell.js` (`NAV`, `EXPOSED`, `NAV_HINT`, top bar) | `76145de` 4 Dec 2026 | Menu, menu format, top bar | Current | Team Guide, Guide me, films |
| `src/teamhelp.js`, `src/coach.js`, `src/filmplayer.js`, `public/films/*` | 2 Dec 2026 | The guides themselves | **Under audit** | n/a |
| `src/claudesetup.js`, `src/claudewatch.js`, `src/implskills.js`, `src/claudeskills.js`, `src/helper.js`, `src/assistant.js`, `src/claudelogic.js`, `src/claudehand.js` | main | Claude set-up and use | Under audit (see the Claude audit) | C01 to C10 |
| `work/server/api.mjs`, `_skills.mjs`, `_jobs.mjs`, `_jobsapi.mjs`, `_helper.mjs`, `_nudges.mjs`, `_jira.mjs`, `work/work.json` | main | What the connector, the jobs and Otto really do | Current | Claude and schedule guides |
| `src/timeline.js`, `src/requirements.js`, `src/wsplan.js`, `src/planner.js`, `src/prepguidehtml.js`, `src/plancal.js`, `src/schedaud.js`, `src/schedulediff.js` | main | Schedules | Current | Schedule guides |
| `src/guideslist.js`, `src/guidebuilder.js`, `src/guidedraft.js`, `src/vidguide.js`, `src/uatftr.js`, `src/uatguide.js`, `src/docpaper.js` | main | Guide authoring | Current | A1 to A8 |
| `src/lifelogic.js` (Project cycle stages) | main | Project cycle page | **Still uses the 8-stage names and numbers** (1, 2, 3, 4, 5, 7, 8) where the menu has 7 stages | Team Guide stage 7/8 text, films of Project cycle |

## Sources that could not be checked
- **The live app** (facilio-delivery-studio.facilio.work): it redirects to sign-in. The guides were checked on the local build of main at deploy 564, which is the deployed commit (`76145de`).
- **Claude's own screens** ("Settings > Connectors > Add custom connector", "Customize > Skills", the Code tab of the Claude app): these are outside the repository and cannot be verified here. They are left as written and marked as unverified in the Claude audit.
- **The live connector**: it was not called. The tool names were checked against `work/work.json` and `api.mjs`.
- **Teams (Otto)**: no real messages were sent. The text was checked against `work/server/_nudges.mjs` and `_jira.mjs`.

## What changed since the guides were last made (2 Dec 2026)

| Change | Commit / deploy | Effect on the guides |
|---|---|---|
| Jira nudges parked: Otto helps only with Studio work | `f5f104c` (2 Dec 00:58, 22 minutes after the films were retaken) | The Team Guide text, the `tg-jira` and `tg-otto` clips and the Otto messages in the film still promise Jira nudges and the webhook |
| Design-system values on every screen | `d823d04` (2 Dec) | Buttons, tags, tabs and table headers look different from the film screens |
| Top bar: one search field, **Guide me** labelled | Deploy 561 | The Team Guide still says "the black Guide me button at the bottom right" |
| Claude usage card with a refresh arrow | Deploy 563 | Not described in any guide |
| Facilio shell in both menu formats: 64 px top bar, 36 px module tabs, bell, account circle | Deploy 564 | Every film screen shows the older top bar |
