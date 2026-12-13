# Delivery Studio: guide traceability register (13 Dec 2026)

This register ties each guide, and each section of the Team Guide, to the page or feature it documents. Surface IDs (G, F, C, A, P) are from `delivery-studio-guide-surface-inventory-2026-12-13.md`. Finding IDs (C, SG, H, D) are from the Claude, schedule and source audits.

**Status:**
- **Current**: verified, no change needed.
- **Outdated**: fix planned.
- **Blocked**: depends on a product change or a decision.
- **Off**: the page is switched off; nothing to do now.
- **Dead**: no caller.

The **UI verified**, **Shot updated** and **Steps tested** columns show the state **before** the fixes. The remediation report gives the state after the fixes.

| Guide ID | Guide / section | Audience | Module | Feature / route | Source | UI verified | Shot updated | Steps tested | Status |
|---|---|---|---|---|---|---|---|---|---|
| G01-a | Team Guide: header and films | S | Help | `teamhelp` | `src/teamhelp.js` | Yes (headless, 13 Dec) | Films 2 Dec, before the shell change | Played the posters | Outdated (film screens) |
| G01-b | Team Guide: clips per tab (about 49) | S | All | One per `NAV` page | `public/films/team-guide.js` | Clip list matches the 1 Dec menu | 2 Dec, before the shell change | Not played one by one | Outdated (screens); `tg-jira` and Otto Jira messages contradict the Jira parking |
| G01-c | Team Guide: first-day roadmap rm-1 to rm-16 | S | Claude, Help | `claudesetup`, `feedback` | `ROADMAP` | Yes | n/a | Read against code | Outdated: rm-6 Clari text is fine; rm-8/rm-9 skills paths (C3, C5); rm-10 self-pause and timings (C7); rm-13 signals fine; rm-14 routing (C18) |
| G01-d | Team Guide: your first hour | S | Home | `projdash`, `msaintake`, `governance`, `tasks`, `claudesetup` | `src/teamhelp.js:192` | Yes | n/a | Open buttons work | Outdated: SG7 path missing |
| G01-e | Team Guide: take the guided walk | S | Help | Guide me | `src/teamhelp.js:193` | Yes | n/a | Yes | **Outdated**: "the black Guide me button at the bottom right" (it is in the top bar, labelled); "customers get the same walk" (customer side off) |
| G01-f | Team Guide: demo project | S | Help | `/api/demo-project` | `src/teamhelp.js:206` | Yes | n/a | Opens the demo | Current |
| G01-g | Team Guide: Set up your Claude (16 tiles) | S | Claude | `claudesetup` | `SETUP` | Yes | Film 2 Dec | Read against code | **Outdated**: Jira tile and Otto-Jira tile (C11); Admin > Users photo copy (Admin redesign not on main: unverified); Background Claude "optional" (C13) |
| G01-h | Team Guide: which one for which job | S | Claude | Connector, jobs | `JOBS` | Yes | n/a | Read against code | Outdated: Jira row (C11); Implementation skills path (C5); "Project handover > Solution document" (stage renamed) |
| G01-i | Team Guide stage 1 | S | 1. Contract & plan | `msaintake`, `intro`, `timeline` | `PHASES[0]` | Yes | n/a | **Open buttons missing for `kickoff` and `plan`** | Outdated (SG1 to SG4) |
| G01-j | Team Guide stage 2 | S | 2. Requirement sessions | `onboarding`, `workshop`, `rstrans`, `rschecks`, `whiteboard` | `PHASES[1]` | Yes | n/a | `rsplan` has no Open button; Data onboarding and Workshop room are not listed | Outdated (SG5) |
| G01-k | Team Guide stage 3 | S | 3. Solution / Module design, 4. BRD | `whiteboard`, `solmap`, `mockup`, `slakpi`, `flow`, `modules`, `roles`, `notifications`, `brd` | `PHASES[2]` | Yes | n/a | `solution` → `solmap` has no Open button; page names differ ("System Modules & Form Builder" vs "Forms & templates") | Outdated |
| G01-l | Team Guide stage 4 | S | 5. UAT & FTR | `ftr`, `uatguide`, `delivery`, `kpi` | `PHASES[3]` | Yes | n/a | `golive` has no Open button | Outdated (numbering, names) |
| G01-m | Team Guide stage 5 | S | 6. Training guides | `guides` (+ builder, video to guide by link) | `PHASES[4]` | Yes | n/a | `guidebuilder` and `vidguide` have no Open button | Outdated (numbering); text current (H11) |
| G01-n | Team Guide stages 7 and 8 | S | 7. Go-live & handover | `golivehc`, `handover`, `soldoc` | `PHASES[5..6]` | Yes | n/a | `hypercare` has no Open button | Outdated: two stages where the menu has one; numbering 7/8 |
| G01-o | Team Guide: run the project | S | Home, PMO, Files, Tasks | `projdash`, `pmo`, `tasks`, `transfers`, `governance`, `changes`, `statusrep`, `resources` | `RUN` | Yes | n/a | Yes | Current, except that Traceability, Documents & Files and Project cycle are missing |
| G01-p | Team Guide: working with the customer (switches-off variant) | S | Customer output | `rsplan`, `onboarding`, `timeline` | `WITH_OFF` | Yes | n/a | Yes | Current |
| G01-q | Team Guide: menu map | S | Menu | `V.navBase` | `menuMap()` | Yes (drawn live) | n/a | Yes | Current |
| G01-r | Team Guide: working rules | S | All | n/a | `RULES` | Yes | n/a | n/a | Current |
| G02 | Team guide on the projects home | S | Home | `teamGuide` button | `src/teamhelp.js:219` | **Yes: shows 2 films and 49 clips** | n/a | Yes | Current. Small layout point: the Back button sits under the header panel |
| G03 | Guide me | S | Menu | Top bar **Guide me** | `src/coach.js` | Walked both formats | n/a | **Icons: 55 steps, 8 without a ring** (tabs folded under the top bar overflow at 1440 px). **Text: 30 steps; skips the 7 project-wide groups** | Outdated: PMO and Files & links have no description; 5 pages say "A page of this stage." |
| G04 | Take the tour | S | Home | `takeTour` | `src/coach.js:162` | Yes | n/a | Opens the demo and starts the walk | Current |
| G05 | Menu tooltips | S | Menu | `NAV_HINT` | `src/shell.js:359` | Yes | n/a | n/a | Outdated: no hint for `intro`, `uatguide`, `golivehc`, `soldoc`, `docs` |
| G06 | What's new | S | Help | `whatsnew` | `src/whatsnew.js` | Yes | n/a | n/a | Outdated: no entry after 2 Dec (deploys 561 to 564) |
| G07 | Feedback | S | Help | `feedback` | `src/feedback.js` | Yes | n/a | Page opens (not submitted: no real feedback sent) | Current |
| G08 | Privacy and data | S | Help | `privacy` | `src/privacy.js` | Yes | n/a | Page opens (no download or delete requested) | Current |
| G10 | Keeping the project | S | Settings | Project Settings | `src/projectguide.js` | Read | n/a | n/a | Outdated: "Claude connection tab" (C16); hidden org-package step (H10) |
| G11 | Page guides and AI panels | S | 5. UAT & FTR, 6. Training | `ftr`, `kpi`, `delivery`, `guidebuilder` | `src/pageguide.js` | Read | n/a | n/a | Outdated: H2 (approval is by the owner, whole guide), H5 ("Training & Guides", "four tabs") |
| G12 | How to use this section | S | 2. Requirement sessions | none | `src/howto.js` | Dead | n/a | n/a | Dead (kept; not shown) |
| G13 | Old Team guide drawer | S | Help | none | `src/teamguide.js` | Dead | n/a | n/a | Dead (kept; not shown) |
| F01 | Team Guide film | S | All | 1 Dec menu | `public/films/team-guide.js` | Steps match the menu | **2 Dec, before the shell change** | Posters play | Outdated (screens; Jira and Otto-Jira scenes) |
| F02 | Set up Claude film | S | Claude | `claudesetup` | `public/films/claude-setup.js` | Steps match the 4 set-up cards | 2 Dec | Poster plays | Outdated (screens; "2 minutes", C22) |
| F03 | Contract intake film | S | 1. Contract & plan | `msaintake` | `public/films/contract-intake.js` | Steps match | 2 Dec | Poster plays | Outdated (screens) |
| F04 | Plan re-planning film | S | 1. Contract & plan | `timeline` | `public/films/plan-replan.js` | Steps match (SG10) | 2 Dec | Poster plays | Outdated (screens) |
| C01 | Claude setup page | S | Claude | `claudesetup` | `src/claudesetup.js` | Yes | Film 2 Dec | Tabs open | Outdated: C2, C6, C7, C10, C13, C19, C22 |
| C02 | Facilio skills guide | S | Claude | Claude setup > 3. Facilio skills | `src/implskills.js` | Yes | n/a | Tab opens | Outdated: C4, C5, C20, C21 |
| C03 | Claude skills drawer | S | Claude | Team Guide tile | `src/claudeskills.js` | Yes | n/a | Opens | Current; not reachable from tab 3 (C3) |
| C04 | Claude helper light | S | Claude | Assistant | `src/helper.js` | Read | n/a | n/a | Outdated: "every 3 minutes" (C8), self-pause (C7) |
| C05 | Open in Claude messages | S | Claude | Every Claude button | `src/claudehand.js`, `src/claudelogic.js` | Read | n/a | `tests/claude_launch.mjs` | Outdated: "Help > Claude setup" (C2), extension placeholder (C14), "Claude connection" (C16) |
| C06 | Assistant modes and usage card | S | Claude | Chat button | `src/assistant.js` | Read | n/a | n/a | Partly outdated (C18); usage card has no guide |
| C08 | Connector help and recipes | S (Claude reads it) | Claude | `connector_help` | `work/server/api.mjs`, `work/work.json`, `_skills.mjs` | Read | n/a | `tests/connector_skills.mjs` | Outdated: C2 ("Help group"), C9, C15, C23 |
| C10 | Team Guide Claude sections | S | Claude | see G01-c, g, h | `src/teamhelp.js` | | | | See G01 rows |
| P01 | Requirement schedule | S | 1. Contract & plan | `intro` > Requirement schedule | `src/requirements.js`, `src/wsplan.js` | Yes | Film 2 Dec | n/a | Guide text: SG2, SG5 |
| P02 | Plan timeline and calendar | S | 1. Contract & plan | `#/timeline`, Calendar | `src/timeline.js`, `src/plancal.js` | Yes | Film 2 Dec | n/a | Guide text: SG3, SG4; Calendar has no guide |
| P03 | Pre-session guide | S → C (file) | 1. Contract & plan | Requirement schedule > Pre-session guide | `src/prepguidehtml.js` | Read | n/a | `tests/prep_guide_html.mjs` | Current |
| A1 | Guides & Videos | S | 6. Training guides | `guides` | `src/guideslist.js` | Yes | Clip 2 Dec | Page opens | Current (title "Training guides & videos" differs from the menu "Guides & Videos") |
| A2 | Drafts to review | S/A | 6. Training guides | A1 banner | `src/guideslist.js` | Read | n/a | n/a | Current |
| A3 | User Guide Builder | S/A | 6. Training guides | A1 buttons | `src/guidebuilder.js` | Read | n/a | n/a | Outdated: H6 (link to the hidden Customer User Guide) |
| A4 | Video to Guide | S | 6. Training guides | A1 buttons | `src/vidguide.js` | Read | n/a | n/a | Current |
| A5 | UAT guide | S/A | 5. UAT & FTR | `uatguide` | `src/uatftr.js` | **Menu tab never shows** (not in `EXPOSED`) | n/a | Walk shows no UAT guide tab | **Blocked**: product defect, needs a decision (Q4) |
| A6 | FTR Report | S/A | 5. UAT & FTR | `ftr` | `src/uatftr.js` | Yes | Clip 2 Dec | n/a | Current |
| A7 | UAT test guide HTML | S → C | 5. UAT & FTR | A1 card | `src/uatguide.js` | Read | n/a | `tests/uat_guide.mjs` | Current |
| A8 | Data onboarding HTML | S → C | 2. Requirement sessions | `onboarding` | `src/onbhtml.js` | Read | n/a | `tests/onboarding_html.mjs` | Current |
| A9 / A10 | Customer and showcase guides | C | Customer | switched off | various | n/a | n/a | n/a | Off |

## What this register shows
- **Old screenshots:** F01 to F04 and every clip; all were captured before deploy 564.
- **Outdated navigation:** G01-i to G01-n (stage names, page ids that lose their Open button), C2, C5, C16, SG12.
- **References to removed or parked things:** the Jira webhook and Otto Jira nudges (G01-g, G01-h, F01); customer walk and customer preview (G01-e); the Claude extension (C14); the hourly mail task (C10).
- **Missing steps:** Data onboarding and the Workshop room in the stage 2 text; the Calendar; the Claude usage card; the Answers waiting and Claude use tabs.
- **Duplicates:** connector set-up written six times; scheduled tasks four ways; skills install three ways.
- **Conflicts:** set-up time (2, 5 or 10 minutes); who grants Bitbucket access (C21); "nothing starts by itself" vs the scheduled tasks (C6).
- **No clear owner:** Bitbucket access (C21).
- **Features with no guide:** Calendar and reminders, Import a reference, the Claude usage card, Project AI vs DeepSeek vs Claude, the eight connector tools listed in the Claude audit.
- **Authoring surfaces with legacy UI:** A3 (old `.brd-top` ribbon); A9 (`guidestyle.css`, switched off).

## Status after the fixes (13 Dec 2026, branch `feat/guide-modernization`)
Checked on a copy of the local data in headless Edge. Results: `delivery-studio-guide-test-results-2026-12-13.md`. What changed, and why: `delivery-studio-guide-remediation-report-2026-12-13.md`.

| Guide ID | Status after | What made it current |
|---|---|---|
| G01-a, F01 to F04 | Current | Every screen re-taken from the deploy 564 UI; mouse positions re-measured; frames rendered and checked |
| G01-b | Current | `tg-jira` and the Otto Jira messages removed; `tg-uatguide` added; 49 clips |
| G01-c | Current | rm-9 skills path, rm-10 (no self-pause, watcher 15 min, queue 30 min, usage card), rm-14 watcher rule |
| G01-d | Current | Requirement schedule path added |
| G01-e | Current | Guide me in the top bar; the ⋯ hint; customer sentence removed |
| G01-g, G01-h | Current, except one line | Jira tile and Jira job row removed; Otto tile covers tasks and plan slips; paths fixed. **Still open:** who grants Bitbucket access (C21, Q3) |
| G01-i to G01-n | Current | Seven stages named as the menu; every step has an Open button that lands on its page (45 checked) |
| G01-o to G01-r, G01-f | Current | No change needed |
| G02 | Current | Back button spacing fixed |
| G03 | Current | Icons: 56 steps, all with a target; Text: 57 steps, project-wide groups included; PMO and Files & links texts |
| G05 | Current | Tooltips for `intro`, `uatguide`, `golivehc`, `soldoc`, `docs`; `tests/guide_routes.mjs` guards it |
| G06 | Current | What's new 3.5.0 (and CHANGELOG.md) |
| G10, G11, A3 | Current | C16, H2, H5, H6 fixed |
| C01, C02, C04, C05, C08 | Current, except C21 | C2 to C20, C22, C23 fixed; C21 left as written and flagged |
| C06 | Partly current | The usage card is now named in the Team Guide and What's new; the Assistant modes text (C18) is unchanged |
| A5 | Current | `uatguide` added to `EXPOSED` (Q4): the UAT guide tab shows under 5. UAT & FTR |
| P01, P02 | Guide text current | SG fixes in the stage 1 text. Product defects D1 to D5 are not fixed (out of scope) |
| G12, G13, A9, A10 | Unchanged | Dead or switched off |
