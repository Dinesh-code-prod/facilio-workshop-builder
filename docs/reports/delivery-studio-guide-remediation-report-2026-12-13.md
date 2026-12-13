# Delivery Studio: guide remediation report (13 Dec 2026)

What was fixed in the guides, Help and the Claude setup texts, and what is still open. The finding IDs come from the source audit (H), the schedule audit (SG, D) and the Claude setup audit (C), all dated 13 Dec 2026. The plan is `docs/plans/delivery-studio-guide-modernization-plan-2026-12-13.md`, approved with the defaults Q1, Q2, Q4 and Q5. The checks are in `delivery-studio-guide-test-results-2026-12-13.md`. The status of each guide after the fixes is at the end of `delivery-studio-guide-traceability-register-2026-12-13.md`.

## Decisions applied
- **Q1:** the branch `feat/guide-modernization` was made from `main`. The Admin redesign branch is not included.
- **Q2:** the Jira and Otto-Jira guidance was removed: the Team Guide's Jira tile and Jira job row, the `tg-jira` clip and its screen, and the Otto Jira messages in the film. The Jira card in Settings and the server code are unchanged.
- **Q4:** `uatguide` was added to `EXPOSED`, so the UAT guide tab shows under 5. UAT & FTR.
- **Q5:** Guide me in the Text format now walks the project-wide groups too.
- **Q3 (who grants Bitbucket access): your lead** (user, 13 Dec 2026). The skills guide (`src/implskills.js`) now says to ask your lead for read access, as Claude setup and the setup message already did (C21 closed). Mentions of the platform team as the owner of the repositories are unchanged.

## What changed

| Area | Files | Findings closed |
|---|---|---|
| Team Guide stages rebuilt to the 7 stages of the 1 Dec menu. Each step names a menu page, and its Open button goes to the right page and tab. Chips renamed. | `src/teamhelp.js` | SG1–SG5, SG7, C26, register G01-i to G01-n |
| Team Guide walk text: Guide me is in the top bar, folded tabs are under ⋯, the customer-walk sentence is removed. A "Last checked" line was added. Spacing of Back on the projects home was fixed. | `src/teamhelp.js` | G01-e, G02 |
| Claude texts: paths now say "Claude & tools > Claude setup", "3. Facilio skills > Install the skills", "7. Go-live & handover > Solution document"; the watcher runs every 15 minutes and the queue every 30; no self-pause; the setup message creates both tasks; set-up takes about 10 minutes everywhere; the mail search is marked switched off; the stage labels on the job table are renumbered; the hand-off placeholder is reworded; the usage card is named. | `src/teamhelp.js`, `src/claudesetup.js`, `src/helper.js`, `src/implskills.js`, `src/claudehand.js`, `src/projectguide.js` | C2–C10, C12–C16, C18–C22 |
| Connector side kept in step: the hand-off tools are described as current; the task-pack list adds `govupdate` and `dashsummary`; the skill ids add `facilio-uat-guide`; the skills path is fixed; the mail recipe is marked switched off. | `work/server/api.mjs`, `work/work.json` | C9, C15, C23 |
| Guide me: texts for the PMO and Files & links groups; the Text format includes every group; a tab folded under ⋯ rings ⋯ and the card says so. | `src/coach.js` | G03 |
| Menu tooltips for `intro`, `uatguide`, `golivehc`, `soldoc` and `docs`; `uatguide` in `EXPOSED`. | `src/shell.js` | G05, A5 |
| Page guides: the guide is approved by a project owner; "6. Training guides"; the link to the hidden Customer User Guide is removed; the Workshop room empty state names the Requirement schedule. | `src/pageguide.js`, `src/guidebuilder.js`, `src/workshop.js` | H2, H5, H6, SG12 |
| What's new 3.5.0 and `CHANGELOG.md` | `src/whatsnew.js`, `CHANGELOG.md` | G06 |
| Films re-taken from the deploy 564 screens: Team Guide, Set up Claude, Contract intake, Plan re-planning. Positions re-measured; the Jira clip was replaced by a UAT guide clip; the Otto scenes now show tasks (wording from `work/server/_taskwatch.mjs`) and plan slips, with demo data. | `public/films/*`, `tools/film-shots/*`, `src/filmplayer.js` (length) | F01–F04, G01-a, G01-b, C11, SG9, SG10 |
| A new check, `tests/guide_routes.mjs` (inside `npm test`), guards: Team Guide steps are menu pages, the pages it names exist, every page has a tooltip, every group has a Guide me text, film labels match the menu, no Jira-webhook text. | `tests/guide_routes.mjs`, `package.json`, `src/README.md` | Keeps the fixes from drifting |
| Older checks that pinned the old wording were updated to the new wording. | `tests/helper_status.mjs`, `tests/connector_skills.mjs`, `tests/film_player.mjs` | n/a |

No business logic or date logic changed. The only behaviour changes are the UAT guide tab showing in the menu (Q4), Guide me's group coverage and ⋯ ring (Q5), and the Team Guide Open buttons going to the right tab.

## Deviation from the plan
The films are taken in the **Text** (side menu) format, not the default Icons format. At 1280 px the Icons top bar folds most tabs under ⋯, and the capture tool and film geometry are built for the side menu. Guide me covers the Icons format.

## Still open: decisions for the user
1. **The films' VideoHub review:** the films have not been watched in VideoHub. Nothing was rendered.

## Still open: product defects, not fixed (out of scope; they need product changes)
- **D1:** the UAT "demos and training" card cannot be reached, and UAT dates never reach the calendar.
- **D2:** `milestone_due` notices and missed plan items open the Requirement schedule, not the timeline.
- **D3:** "today" is the UTC date, so near midnight a date can be one day off for IST and UAE users.
- **D4:** the client task engine still runs on project open (traced in code, not run).
- **D5:** there is no overlap check between requirement sessions.
- **Project cycle** still shows the old 8-stage names (`src/lifelogic.js`).
- **Jira server nudges** are still active in the server code, although the Jira link is parked.
- **The Claude helper wait loop** gives up after 200 s, while the watcher checks in every 15 minutes. The text now explains this, but the wait itself was not changed.
- **Stage 3's top bar** (the "BA path", set by the user on 13 Nov) includes BRD draft, Governance & RAID and Change requests, which belong to other stages in the side menu.
- **`tests/ui/master-ds-check.mjs`** still clicks Preview as customer, which is switched off, so a default run crashes. Run it with `--views=staff,admin`.
- **The connector tool list** is 6 characters under its 36,000 cap. The next tool or description change will need trimming.

## Not changed on purpose
- **C17, C24, C25** (connector address, help tools, password wording) are current.
- **C27** (Claude's own screens) cannot be checked from the repository.
- The **architecture comments about the old extension** in `src/claudehand.js` and `src/claudelogic.js` describe code paths, not user text.
- **G12 and G13** (no callers) and the switched-off customer and showcase guides are left as they are.
