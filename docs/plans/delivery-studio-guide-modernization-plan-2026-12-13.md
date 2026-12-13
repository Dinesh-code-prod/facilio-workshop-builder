# Delivery Studio: guide modernization plan (13 Dec 2026)

**Status: waiting for the user's OK. No guide content has been changed yet.**

This plan supersedes `docs/plans/GUIDES-NEW-UI-TODO-2026-11-27.md`. It is built on:
- the inventory: `docs/reports/delivery-studio-guide-surface-inventory-2026-12-13.md`
- the source audit: `docs/reports/delivery-studio-guide-source-audit-2026-12-13.md`
- the register: `docs/reports/delivery-studio-guide-traceability-register-2026-12-13.md`
- the schedule audit: `docs/reports/delivery-studio-schedule-guide-audit-2026-12-13.md`
- the Claude audit: `docs/reports/delivery-studio-claude-setup-guide-audit-2026-12-13.md`

Base: `origin/main` at deploy 564. Branch: `feat/guide-modernization`.

## Where the guides stand

| Status | Guides |
|---|---|
| **Current** | Team guide button on the projects home (it does show the films), menu map, working rules, demo project, run-the-project tiles, working with the customer, Take the tour, Feedback, Privacy, Guides & Videos, Drafts to review, Video to Guide, FTR Report, the customer HTML files (pre-session guide, UAT test guide, data onboarding) |
| **Outdated, wording** | Team Guide stages 1 to 7, first-day roadmap, Claude set-up tiles, which-one-for-which-job, the guided-walk paragraph; Claude setup page; Facilio skills guide; Claude helper; Open in Claude messages; connector help text; page guides; menu tooltips; Keeping the project; Workshop room empty state; What's new |
| **Outdated, screens** | All four films and every clip: captured 2 Dec, before the Facilio shell of 4 Dec (deploy 564) |
| **Outdated, behaviour** | Guide me: 8 of 55 steps lose their ring in the Icons format (the page tab is folded under the top bar's ⋯ menu); the Text format skips 7 groups |
| **Parked content still shown** | Jira link and Otto Jira nudges: Team Guide text, the `tg-jira` clip and the Otto messages in the Team Guide film |
| **Blocked on a decision** | UAT guide menu tab (Q4); Project cycle still shows the 8-stage names (product, not guide); schedule defects D1 to D5 |
| **Switched off, untouched** | Customer User Guide, Module guides, Learn & Prepare, Product Tour and the other showcase pages |
| **Dead code, untouched** | `src/howto.js`, `src/teamguide.js` (kept, never shown) |

## What will change (guide content only; no business rules)

### 1. Team Guide written guide (`src/teamhelp.js`)
- **Stages.** Rebuild the stage list on the 1 Dec menu: stages 1 to 7 with the menu's own names and page ids (`intro`, `timeline`, `onboarding`, `workshop`, `solmap`, `golivehc`, ...), so every step gets its **Open** button back. Keep the useful text of each step (nothing dropped without a replacement).
  - Stage 1 explains Workbook, Timeline & planning (re-planning, baseline, reasons, export) and Calendar.
  - Stage 2 lists Data onboarding and the Workshop room.
  - Stage 7 joins Go-live & hypercare, Handover & Closure and Solution document.
- **Schedule wording** (SG2 to SG5): drop "record who attended". "Plan dates drive every reminder" becomes "plan dates drive the milestone notices and Otto's plan nudges". The schedule goes out as the Excel or HTML file.
- **Guided walk paragraph:** Guide me is the labelled button in the top bar. Drop "customers get the same walk".
- **Jira and Otto (parked):** remove the "Link the Jira project" tile and the Jira row. Otto keeps tasks and plan slips only. Jira stays named only as the team's build tool (Tasks import, Open in Jira).
- **Claude tiles and roadmap:** skills path "Claude & tools > Claude setup > 3. Facilio skills". Watcher and queue every 15 and 30 minutes, created by the setup message. Drop the self-pause and the `update_scheduled_task` sentence. One set-up time ("about 10 minutes").
- **Add a "Last checked 13 Dec 2026 (deploy 564)" line** under the page title.

### 2. Claude setup, skills, helper, hand-off and connector text
- `src/claudesetup.js`:
  - C6: "starts by itself while the Claude app is open".
  - C7 and C13: drop the hand-made task and the self-pause; say the setup message makes both tasks.
  - C10: mark the mail-search task as switched off.
  - C19: number the job table by the menu stages, 1 to 7.
  - C22: one set-up time.
  - Put the skills note and its **Install the skills** button on tab 3 (C3).
  - Add the "Last checked" line.
- `src/implskills.js`: C4, C5, C20. C21 waits on Q3.
- `src/helper.js`: "every 15 minutes"; drop the self-pause line (C7, C8).
- `src/claudehand.js`: "Claude & tools > Claude setup" (C2); the extension placeholder (C14); "Claude setup > 1. Connect Claude" (C16).
- `work/server/api.mjs` connector help:
  - "Claude & tools" (C2).
  - `handoff_get` / `handoff_submit` are the current hand-off (C15).
  - Add `govupdate` and `dashsummary` (C23).
  - Mail recipe marked off (C10).
- `work/work.json`: task pack list (C23); add `facilio-uat-guide` to the skill ids (C9).
- `work/server/_skills.mjs`: only if it names an old path (it has no schedule or layout text today).

### 3. Guide me (`src/coach.js`) and the menu tooltips (`src/shell.js` `NAV_HINT`)
- Add descriptions for the **PMO** and **Files & links** groups.
- When a page tab is folded under the top bar's **⋯** menu, ring the ⋯ button and say "under ⋯ More pages", instead of showing no ring.
- Text format: walk the project-wide groups too, as the Icons format does (Q5).
- Tooltips for `intro`, `uatguide`, `golivehc`, `soldoc`, `docs`, so Guide me never says "A page of this stage."

### 4. Smaller help texts
- `src/pageguide.js`: H2 ("the project owner approves the guide"); H5 ("6. Training guides", two tabs).
- `src/guidebuilder.js`: drop the sentence linking to the hidden Customer User Guide (H6).
- `src/workshop.js`: empty state points to Kick-off, plan and schedule > Requirement schedule (SG12).
- `src/projectguide.js`: "Claude setup > 1. Connect Claude" (C16).
- Team guide on the projects home: Back button above the page header.

### 5. What's new (`src/whatsnew.js`)
One entry (3.5.0, 13 Dec 2026) for deploys 561 to 564 and this guide refresh:
- the Facilio top bar with Guide me and one search;
- the Claude usage card;
- guides and films updated to the current screens.

### 6. Films: re-take every screen from the current UI
- Re-capture all four films with `tools/film-capture.mjs` on a copy of the local data, in the Icons format (the default). Then update the mouse positions from the new `tools/film-shots/<film>.pos.json`.
- **Team Guide film:**
  - remove the `tg-jira` clip;
  - change Otto's Teams scenes from Jira messages to the Studio's own nudges (a task assigned to you; a plan step past its end date), on demo data;
  - keep the Teams chat layout.
- **Claude setup film:** title "about 10 minutes"; recapture the four cards.
- Play each film once end to end and check that the mouse lands on the control it names.
- Keep the site under 48 MB (now 40.6 MB).

### 7. A guard so guides cannot drift again (small; no background job)
Add `tests/guide_routes.mjs`, run by `npm test`. It checks that every page id named by the Team Guide stages and tiles, by Guide me and by the film clips is a page of the current menu, and that every menu page has a tooltip. A renamed or removed page then fails the test instead of silently losing a guide's Open button.

## Not in scope (recorded, not changed)
- **Product defects:**
  - UAT guide tab missing from the menu (Q4).
  - Project cycle stage names and numbers (`src/lifelogic.js`).
  - Schedule defects D1 to D5 (UAT card and dates, milestone link, UTC "today", task engine, no session-overlap check).
  - Jira nudges still sent by the server if a key is set.
- Switched-off customer and showcase guides.
- The two dead files.
- Merging the guide-authoring paths into one experience. Recommendation: Guides & Videos stays the front door. The builder, Video to Guide and the UAT guide stay separate editors reached from it, because they serve different jobs (section editor with versions; recordings; test results). The customer HTML files stay apart (a different audience).
- Claude's own screens (connector menu, skills menu): unverifiable from here.

## Maintenance (recommendation, nothing scheduled)
- The guard test in step 7.
- Each guide page carries a "Last checked" date.
- A deploy that changes `src/shell.js` or `src/masterds.css` should re-take the film screens (the capture tool is one command per film).
- Release notes are written with the deploy.

No background jobs or reminders are added.

## Questions for the user
- **Q1.** Branch from `origin/main` (it already carries the Facilio reference look plus the 4 Dec shell). OK?
- **Q2.** Jira: remove the Jira and Otto-Jira guidance and the `tg-jira` clip, but leave the Jira card in Project Settings and the server code as they are. OK?
- **Q3.** Who grants Bitbucket access for the Facilio toolbox: the person's lead, or the implementation platform team?
- **Q4.** The **UAT guide** page is in the menu list but has never shown, because it is missing from `EXPOSED`. Add it (a one-word product fix), or keep it hidden and take it out of the guides?
- **Q5.** Guide me in the Text format: walk the project-wide groups too, as the Icons format does?

## Order of work after the OK
1. Text fixes (sections 1 to 5).
2. Guard test.
3. Film re-takes.
4. Headless check of every guide on the data copy.
5. `npm test`, `tests/ui/master-ds-check.mjs`, `tests/claude_launch.mjs`, `tests/connector_skills.mjs`, `tests/ui/claude-handoff-check.mjs`.
6. Test results and remediation report.
7. Commit, push `feat/guide-modernization`, open a PR. No merge or deploy without the user's go-ahead.
