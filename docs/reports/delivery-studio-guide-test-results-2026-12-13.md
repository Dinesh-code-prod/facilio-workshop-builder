# Delivery Studio: guide test results (13 Dec 2026)

Branch `feat/guide-modernization`, built from `origin/main` (deploy 564). Every browser check ran in headless Edge (Playwright, `channel: msedge`) against a local build. The data was a copy of the local data (`tests/ui/.devdata-guide.json`, plus a second copy for the film captures). Nothing was sent: no mail, no Teams message, no feedback, no real Claude call.

## Required checks

| Check | Result |
|---|---|
| `npm test` | **Pass** (exit 0, 1,326 checks). Four older checks pinned wording or clips that this work changed on purpose. They were updated in the same change: the fold title in `tests/helper_status.mjs`, the skills path in `tests/connector_skills.mjs`, the film length (376 → 370 s) and `tg-jira` → `tg-uatguide` in `tests/film_player.mjs`. `CHANGELOG.md` was regenerated from What's new with `node tools/changelog.mjs`. |
| `node tests/guide_routes.mjs` (new, inside `npm test`) | **Pass**, 7 checks |
| `node tests/claude_launch.mjs` | **Pass**, 6 checks |
| `node tests/connector_skills.mjs` | **Pass**, 25 checks. The tool list sits at 35,994 of its 36,000-character cap. Adding two pack names and one skill id pushed it to 36,013, so one description was shortened. |
| `PW_CHANNEL=msedge node tests/ui/claude-handoff-check.mjs` | **Pass**, 9 of 9 |
| `node tests/feature_switches.mjs` | **Pass**, 7 checks |
| `node tests/ui/master-ds-check.mjs --views=staff,admin` | **Pass**: no problems at 1920, 1366 and 1100 px (both menu formats; 50/46/34 top-bar and 42 side-menu screens for staff, 7 for Admin). See below for the default run. |
| `node build.mjs` | OK. `dist` is 40.7 MB, under the 48 MB warning and the 50 MB limit |

## Design-system check
The default run crashes at its customer step: it clicks **Preview as customer**, which has been switched off since 1 Dec (`src/features.js`). The button is in the page but hidden, so the click times out after 30 s. This comes from the test, not from this change (the test and the switch are both unchanged here). The run was repeated with `--views=staff,admin` (as the 2 Dec handoff did): no problems at any width.

## Guide checks, one by one

| Guide | How it was checked | Result |
|---|---|---|
| Team guide on the projects home | Pressed the button | 2 films, 49 clips, 15 groups; no page errors |
| Team Guide page | Opened it; read the header | "Last checked against the app on 13 Dec 2026 (deploy 564)"; no Jira guidance left |
| Team Guide Open buttons | Clicked every one of the 45 distinct targets in the Icons format | **44 of 45 land on their page.** The 45th is the Team Guide tile, which points at the Team Guide itself (expected). Kick-off, Project plan and Requirement schedule open Project introduction on the right tab; Project cycle opens Overview > Stages. |
| Guide me, Icons format (1440 × 900) | Walked every step | **56 steps, all with a target.** A tab that does not fit in the top bar rings ⋯ and the card says so ("It does not fit in the top bar: click the glowing ⋯ …"). Before: 55 steps, 8 without a ring. |
| Guide me, Text format | Walked every step | **57 steps, all with a target, project-wide groups included.** PMO and Files & links have their own texts. Before: 30 steps, 7 groups skipped. |
| Claude setup | Opened every tab | Start here, 1. Connect Claude, 2. Waiting jobs, 3. Facilio skills, 4. How it works, Answers waiting, Claude use; no page errors |
| What's new, Feedback, Privacy, Training guides & videos | Opened | Open with their titles; no page errors (nothing submitted) |
| UAT guide tab | Menu walk and Open button | Shows under 5. UAT & FTR, between FTR Report and Build & test tracker |
| Menu tooltips | `tests/guide_routes.mjs` | Every page in `NAV` has a hint |

## Films
All four films were re-taken from the deploy 564 screens with `tools/film-capture.mjs` (Edge), rebuilt, and checked frame by frame: each film was rendered at the moment of every click, and the ring was compared with the real control.

| Film | Screens | Result |
|---|---|---|
| Team Guide (6:10) | 48 (47 re-taken, `uatguide` new, `jira` removed) | Rings on target for: projects, New project, the drawer (name, MSA drop, OneDrive), Dashboard, Project cycle, FTR > UAT guide > Build & test tracker, Settings, Templates. Otto scenes show tasks and plan slips only, with demo data. |
| Set up Claude (2:22) | 10 | Every tab ring on target. "4. How it works" is under the tab row's More at 1280 px, so the film points at More. |
| Contract intake | 5 | Re-measured with named selectors; every ring on target |
| Plan re-planning | 5 | Every ring on target |

**Deviation from the plan:** the films are taken in the **Text** (side menu) format, not the default Icons format. At the films' 1280 px width, the Icons top bar folds most of a stage's tabs under ⋯, so a film in that format would show mostly ⋯ clicks. The capture tool and the film geometry are built for the side menu. Guide me covers the Icons format and points at ⋯ when a tab is folded.

## Not checked
- **The live app** (facilio.work): it redirects to sign-in, and signing in for the user is not allowed. Everything above ran on a local build.
- **Claude's own screens** (Settings > Connectors, Customize > Skills, the Code tab, scheduled tasks): they cannot be seen from the repository. The wording is left as it was (C27).
- **The films in VideoHub:** the project rule asks for a VideoHub review before a render. These films are drawn as code and play in the Studio, so nothing was rendered. They were checked with the frame renders above. The user has not reviewed them in VideoHub.
- Every film was not watched end to end in real time. Each click moment was checked.
- 1920 px and 1100 px widths: only the design-system check covers those.

## After merging main (deploys 565 and 566)
`main` moved on while this work was open (the Facilio UI kit, a Setup home, Tabs & Layouts back on, Tasks changes). It was merged into this branch. The only conflict was `EXPOSED` in `src/shell.js`, where both `uatguide` and main's `setup` were kept. `tests/guide_routes.mjs` caught that the new Setup page had no menu tooltip, so one was added. Results after the merge:
- `npm test`: passes (1,329 checks);
- `claude-handoff-check`: 9 of 9;
- Guide me: Icons format 58 of 58 steps on target, Text format 59 of 59;
- the projects-home Team guide: 2 films and 49 clips, no page errors.

The design-system check was not run again after the merge. **Setup and Tabs & Layouts have no Team Guide clip yet:** both reached the menu after the films were taken.
