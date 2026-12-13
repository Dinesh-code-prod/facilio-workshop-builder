# Delivery Studio: schedule guide audit (13 Dec 2026)

This audit lists every schedule-related feature on `origin/main` at deploy 564, how a person reaches it, and what the guides say about it.

**Scheduling rules and date behaviour are not changed by this work.** Product defects are listed in section 4 for a separate decision.

## Route aliases (old links still land somewhere)
- `kickoff`, `plan` and `rsplan` open **Kick-off, plan and schedule** (`intro`) on the matching tab.
- `timeline` opens Project plan > **Timeline & planning** (`src/introhub.js`).
- `planner` and `schedule` open Requirement schedule (`src/shell.js:224`).
- `proadmap` opens Project cycle.
- Hidden pages land on the Dashboard (`V.hubRoute` in `src/workshubs.js`).

**Tabs:**
- Kick-off, plan and schedule (`src/introhub.js:8`): **Kick-off and agreed scope**, **Project plan**, **Requirement schedule**.
- Project plan (`src/plan.js:18`): **Workbook**, **Timeline & planning**, **Calendar**.

## 1. Schedule features

K-O-S below means 1. Contract & plan > Kick-off, plan and schedule.

| ID | Feature | How to reach it | Create and edit | Dates, time zone, recurrence | Reminders | Who can edit |
|---|---|---|---|---|---|---|
| S1 | Kick-off pack (deck, plan, sessions drafted from the MSA) | K-O-S > Kick-off and agreed scope | Claude drafts it from the contract (`src/kickoff.js:142`); a person approves; change requests; **Import a reference** (up to 6 files, job `make_from_reference`) | Dates come from the plan, never from Claude | None | Approve: project owner; import: team members who are not viewers |
| S2 | Plan workbook | K-O-S > Project plan > Workbook | Excel import, Edit workbook, built from the pack (`src/kickoff.js:299`) | Excel dates | None | Team, not read-only |
| S3 | Plan timeline (Gantt) | K-O-S > Project plan > Timeline & planning (`#/timeline`) | Rows, drag, grid cells (Options > Show all columns), Shift, import, generate; dependencies and Critical path (`src/tldeps.js`); Export to Excel or HTML | Plain `YYYY-MM-DD`, no time zone. Working calendar: Sat+Sun, Fri+Sat, Sun or Fri weekends, plus holidays. No recurrence. Day, Week, Month, Quarter, Fit. Undo, 30 steps deep | Late rows feed Otto's plan nudges and the milestone notices | Team, not read-only; the `plan_changes` log is team only |
| S3b | Re-planning | Same tab | A reason is asked after each date change; replacing the baseline needs a reason; a Slip column compares with the baseline | As S3 | None | As S3 |
| S4 | Plan calendar | K-O-S > Project plan > Calendar | **+ Reminder** (type, optional time, Until date, "show in notifications"); drag moves plan rows and reminders, with undo (`src/plancal.js:160`) | Shows plan rows, planner sessions, actions, sign-offs due, tasks and reminders. Day, Week, Month, Year and Agenda views. Times are plain HH:MM; the week view shows 07:00 to 20:00 | Reminders due today show in the bell | Team, not read-only |
| S5 | Requirement schedule (page title "Workshop plan") | K-O-S > Requirement schedule | Sessions drafted from the pack; Add, Edit, Duplicate, Import a plan; Edit Excel; download Excel (standard template), HTML or PDF | Date, start, end, minutes, mode (`src/planner.js:185`). The time zone is only an export label (UAE). **No overlap or conflict check.** No recurrence | None | Team, not read-only |
| S5b | Pre-session guide | Same page > Pre-session guide | Claude job `prep_guide`; the project owner approves; one HTML file to e-mail | n/a | None | Owner approves |
| S5c | Old session tabs (Session list, Module distribution, Attendees, Schedule changes, Excel & publish) | Shown only when `customerSide` is on | n/a | n/a | n/a | n/a |
| S6 | Workshop room agenda | 2. Requirement sessions > Workshop room (live call) | Read-only list of sessions, with a timer per question | Session date and start | None | Team |
| S7 | Task due dates | Tasks (optional) | Due and ETA columns; filters Overdue, Due in 7 days, No date; Board, List, Calendar, Activity | Date only | Otto tells the assignee (assigned, due soon, overdue) | Team |
| S8 | Reminders and notices | Server sweep (`work/server/api.mjs:2536`) | Runs when a team member opens the Studio; there is no scheduler | **UTC date** | `task_due` 3 days ahead; `milestone_due` 2 days ahead; `missed_step` every 2 days; escalation at 5+ days late; lifecycle nudges only for the `TIMELINE` codes (`work/server/_nudges.mjs`); Teams capped at 5 a day | n/a |
| S9 | UAT and go-live dates | 5. UAT & FTR > Build & test tracker > UAT; 7. Go-live & handover | From plan rows and sign-off due dates; the go-live decision keeps a time stamp | n/a | n/a | n/a |
| S10 | Training dates | 6. Training guides > Guides & Videos | **No schedule**: only created and updated dates | n/a | n/a | n/a |
| S11 | Outlook / Teams calendar | None | **Not built.** `src/outlook.js` composes mail only; there is no invite or .ics code | n/a | n/a | n/a |

**Screen sizes.** The schedule pages are covered by `tests/ui/master-ds-check.mjs` at 1920, 1366 and 1100 px, which checks for overlap and sideways scroll. Below 1100 px the menu folds away, and Guide me then keeps its card at the bottom right.

## 2. What the guides say about schedules

| ID | Where | Statement | Verdict | Fix |
|---|---|---|---|---|
| SG1 | Team Guide stage 1 (`src/teamhelp.js:13-16`) | Stage "Project introduction" with pages `kickoff` and `plan` | **Outdated.** The menu says "1. Contract & plan" > "Kick-off, plan and schedule". Ids that are not in the menu lose their **Open** button. | Rename; use `intro` and `timeline` |
| SG2 | Team Guide stage 1 | Requirement schedule is one page: Edit, Duplicate, Excel / HTML / PDF, pre-session guide | Current, except "record who attended", which has no match in the code | Drop "record who attended" |
| SG3 | Team Guide stage 1 | "Import the plan workbook. The timeline, the current phase and the reminders all read from it." | **Partly outdated.** Claude drafts the plan from the contract, and the timeline is its own editor with re-planning. | Describe Workbook, Timeline & planning (re-planning, baseline, reasons, export) and Calendar |
| SG4 | Team Guide stage 1 "Watch out" | "Plan dates drive every reminder" | **Inaccurate.** Tasks, actions, RAID and change requests have their own due dates. | Reword: plan dates drive the milestone notices and Otto's plan nudges |
| SG5 | Team Guide stage 2 (`rsplan`) | "Plan the sessions, send the schedule, prepare the questions" | **Outdated.** The page sits under stage 1; nothing is sent (customer publish is off); questions live in Transcripts and the Workshop room. | Move under stage 1; say the schedule goes out as the Excel or HTML file |
| SG6 | Team Guide, Working with the customer | Pre-session guide path; "Timeline & planning > Export" | Current | Keep |
| SG7 | Team Guide, first hour | "Look at Requirement schedule" | Current but incomplete | Add the path |
| SG8 | Team Guide, Tasks and Otto | Otto reminds about tasks; plan slips go to owners | Current for tasks and the plan. The **Jira part is parked** (see the Claude audit). | Keep tasks and plan; drop Jira |
| SG9 | Film clips `tg-intro`, `tg-prepguide` | Tab labels | Labels current; screens older than deploy 564 | Retake the screens |
| SG10 | Film `plan-replan` | Show all columns, reason, baseline, Undo | Steps current; screens older than deploy 564 | Retake the screens |
| SG11 | Menu tooltips (`NAV_HINT`) | Keys `kickoff`, `plan`, `rsplan`, `golive`, `hypercare` | Dead keys; `intro`, `golivehc`, `soldoc`, `docs`, `uatguide` have no hint, so Guide me says "A page of this stage." | Add hints for the menu ids |
| SG12 | Workshop room empty state (`src/workshop.js:53`) | "Plan them in the Contract page, Sessions." | **Outdated.** The Contract page is hidden. | "Plan them in Kick-off, plan and schedule > Requirement schedule." |
| SG13 | What's new (`src/whatsnew.js:153`) | UAT demos and training sessions with a facilitator and link | Release history; the card is no longer reachable (D1) | Leave as history |

**Features with no guide text:** Calendar and its reminders, the working calendar, Shift and Critical path, Import a reference, the Workshop room agenda, the task due filters.

## 3. Updates made to the guides
None yet. They are listed in the modernization plan and will be recorded in the remediation report.

## 4. Verified product defects (not fixed here; for a separate decision)

| ID | Defect | Evidence |
|---|---|---|
| D1 | The UAT "demos and training" card cannot be reached, and UAT dates never reach the calendar, although the calendar header and What's new promise them | `src/delivery.js:22,54`; `src/plancal.js:28-37` |
| D2 | `milestone_due` notices and missed plan items open **Requirement schedule** (view `planner`), not the timeline | `work/server/_missed.mjs:77` |
| D3 | "Today" is the UTC date on the client and on the server, so near midnight a date can be off by one for people in IST or UAE | `src/items.js:57` |
| D4 | The client task engine still runs on project open, although the daily stage-task run is described as off. Traced in code, not run. | `src/shell.js:779`, `src/features.js:7` |
| D5 | No overlap or conflict check between requirement sessions | `src/planner.js` |
