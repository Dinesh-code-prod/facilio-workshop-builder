# Admin for leadership: plan (2 Dec 2026)

Goal: turn Admin into the place a head of delivery or the CEO opens to see every project's health and where it is in its lifecycle, in under a minute. It should use the same screens, shell and controls as a project. Status: **steps 1-3 built on branch feat/admin-step1 (2 Dec 2026); steps 4-6 not started.** It brings back `docs/ROADMAP-REQUIREMENTS.md` Part 15 (Executive admin dashboard, parked on 4 Nov 2026), narrowed to the internal team's document chain.

## 1. What a senior manager needs from Admin

They don't read records. They ask six questions and want to drill into the project behind any answer:

1. **Are we on time?** Which projects have slipped against their baseline, by how much, and whose delay it was (customer, Facilio, scope change).
2. **Where must I step in?** Blocked projects, high risks, sign-offs stuck for weeks, projects with no plan.
3. **Where is each project in its lifecycle?** Contract & plan > sessions > solution > BRD > UAT & FTR > guides > go-live, with what is signed and what is not.
4. **What goes live soon?** Go-lives and big milestones in the next 30, 60 and 90 days.
5. **Is the team stretched?** Projects and overdue work per owner (counts only, no watching people).
6. **What is the money position?** Contract value, billing milestones due, milestones held up by a missing sign-off, change requests pending or converted.

Most of today's Admin answers different questions: how many files, which hour people work, who clicks most.

## 2. Every Admin tab today, and the verdict

The left menu has 9 sections. The Dashboard section (switched off on 1 Dec) holds 7 tabs, and its Reports tab holds another row of 6 tabs. That is 13 dashboard views in two tab rows, with Delivery and Customers each appearing twice.

| Where | What it shows | Verdict |
|---|---|---|
| Dashboard > Overview / Stages / Delivery / Risk | Health mix, projects by stage, next milestones, risk map, warning signals, severity bands | **Keep the ideas, rebuild as the new Portfolio overview** (one page, no tab row) |
| Dashboard > People | Workload per owner, task flow, activity | **Keep workload only**, as Team > Workload |
| Dashboard > Customers (twice) | Customer roll-up, projects and requirements per customer, customer access donut | **Remove.** The customer side is off; the portfolio table groups by customer instead |
| Dashboard > Reports > Command center | Portfolio table, signals with evidence, AI briefing | **Merge** into Portfolio > Projects (the table) and the overview's "Needs attention" |
| Reports > Activity overview | 8 KPI tiles (incl. stored files), pipeline, health donut, new projects, platform activity, files by type | **Remove.** Pipeline and health already live in the overview; files and storage tell leadership nothing |
| Reports > Delivery | Average progress, past end date, idle days by stage, requirements per project, sessions, BRD status | **Merge** the date figures into Schedule; **remove** the volume charts (requirements or session counts are not progress) |
| Reports > Team & usage | Sign-ups per week, active today, busiest day, "when the team works" heatmap, most common actions, most active people | **Remove** everything except workload by owner. This is watching staff, not managing delivery |
| Reports > Quality & records | Question status and priority, actions, RAID, UAT by status, "how complete", storage growth | **Merge** RAID high and UAT pass rate into the lifecycle matrix; **remove** storage and question charts |
| Portfolio RAG + RAG split (second vocabulary) | Red / amber / green on top of the health words | **Remove.** One health vocabulary only (Blocked, Overdue, At risk, On track, No plan) |
| Assistant | Chat over the portfolio, "Needs attention now", nudge owners through Otto | **Keep**, as Ask in the rail |
| Projects | Table, 14 filter chips, search, CSV, insight drawer | **Keep, reshape**: filters as selects, add go-live, slip and sign-off columns, open the project's own Overview instead of a drawer |
| Users | Accounts, enable / disable / remove, Teams photos | **Merge** with Access as Team > People & access |
| Access | Grant Admin / Sub admin, hand over ownership | **Merge** (above); the platform owner only, as today |
| AI provider | Default provider, routing, Claude key, usage, routing stats | **Move** to Settings. System setup, not leadership |
| Integrations | 13 connection cards (some out of date: support mailbox "not used", Discover more, customer sign-in) | **Move** to Settings; drop the cards for features that are switched off |
| Discover more (off) | Customer product highlights | **Remove from Admin** (stays hidden with the showcase pages) |
| Activity | The latest actions across projects, unfiltered | **Replace with Logs** (section 4) |

Everything removed is hidden, not deleted: a switch in `src/features.js` and a copy listed in `archive/hidden-tabs/README.md`, like the 1 Dec changes.

## 3. The new Admin: five items instead of nine sections and thirteen tabs

Same shell as a project: the 56 px icon rail, the open module as the violet square, its pages as module tabs in the top bar, the page header (stage line, 16/500 title, actions top right), `.rv-table`, `V.countStrip`, `V.rvSt` dots and words, `.rv-toolbar` selects, flat KPI tiles. The Admin-only parts go: the hero with animated art, the profile card in the menu, the coloured KPI tiles, the off-palette donuts.

| Rail | Top-bar tabs | What is on it |
|---|---|---|
| **Portfolio** (home) | Overview · Projects · Lifecycle · Schedule · Commercial | The six questions |
| **Team** | Workload · People & access | Owners' load; accounts and admin roles |
| **Ask** | | Today's Assistant, unchanged |
| **Logs** | | The action record, filterable |
| **Settings** | AI provider · Integrations | Today's two setup pages, moved |

### Portfolio > Overview
- One count line: active · on track · at risk · late · blocked · no plan · go-lives this month · sign-offs waiting. Each number opens the filtered Projects table.
- Four flat KPI tiles: projects slipping vs baseline, average slip in days, sign-offs waiting over 7 days, billing due in 30 days (Admin role only).
- **Needs attention first**: up to 8 rows (project, reason in words, owner, days), worst first, from the existing signals.
- **Projects by stage**: one horizontal bar per stage of the menu (Contract & plan ... Go-live & handover).
- **Next 90 days**: go-lives and stage gates as a dated list.
- **Why plans moved** (last 90 days): days of slip by reason from `plan_changes` (customer delay, Facilio delay, scope change, other). It answers the question of whose delay it was.
- Open in Claude: "Brief me on the portfolio", with the short connector prompt.

### Portfolio > Projects
Today's table, reshaped. Columns: project and customer, owner, stage, health (dot and word), go-live date, slip vs baseline, next milestone, sign-off waiting, open blockers. Filters as selects in one toolbar: health, stage, owner, customer, go-live window. CSV and Excel export. A row opens the project's own Home > Overview (read-only for a Sub admin), so leaders see exactly what the team sees.

### Portfolio > Lifecycle (new)
A matrix with one row per project and one column per stage: 1 Contract & plan, 2 Sessions, 3 Solution / module design, 4 BRD & sign-off, 5 UAT & FTR, 6 Training guides, 7 Go-live & handover. Each cell is a dot and a word (Done · Signed / In progress / Not started / Stuck n days), with the date it closed. Click a cell to open that page in the project. This is the "life cycle across projects" view.

### Portfolio > Schedule (new)
One bar per project, baseline against current end, with the slip in days and the last change reason. Go-live markers. It reuses the project Gantt drawing (`src/timeline.js`) read-only, so it looks the same as Project plan > Timeline.

### Portfolio > Commercial (new, Admin role only)
From the contract records the server already reads (`moneyOf` in `work/server/_portfolio.mjs`): contract value per project, billing milestones due in 30 / 60 / 90 days, milestones whose trigger (BRD signed, go-live) has not happened yet, and change requests pending or converted. Nothing estimated: a project without contract fees says "No fees entered".

### Team > Workload
Per owner: active projects, open and overdue tasks, blockers, go-lives in 30 days. It counts work only, not hours or clicks.

## 4. Activity tracking: what to keep

There is no separate time log. Every chart about people comes from two things: the **action log** (the `au.<project>` records: project created, stage changed, BRD signed, member added, archived ...) and each person's **last sign-in**.

- **Keep recording the action log.** Leaders need it when something goes wrong (who archived or deleted, who gave access, who closed a stage), and access changes depend on it.
- **Remove the people analytics** built on it: the work-hours heatmap, most active people, most common actions, busiest day, active today, sign-ups and daily sign-ins per week. Remove the `/api/admin/insights` parts that only feed them.
- **Logs** becomes one plain table: when, who, project, action, detail. Filters: project, person, action type, date range. Export to CSV. Sub admins can read it.

## 5. The rule for health

On local data, 163 of 173 projects show "Insufficient data", because they have no dated plan, tasks or RAID items. A leadership view where most projects say "we can't tell" is not usable. Proposal: rename it **No plan** and count it as something to act on ("set the plan and baseline"), shown in the count line and on Needs attention. Health is still worked out only from the published rules in `_portfolio.mjs`.

(Local data is test data. Check the real counts on facilio.work before deciding.)

## 6. Claude side (same piece of work, per CLAUDE.md)
- Connector `portfolio_status` and `list_overdue`: add slip vs baseline, slip reason, lifecycle stage states, sign-offs waiting, go-live dates, and commercial figures for the Admin role.
- New connector tool `admin_logs` (filters: project, person, action, dates), Sub admin and up.
- An Open in Claude button on Portfolio, Lifecycle and Logs, each with a short connector prompt; skills text (`work/server/_skills.mjs`); Team Guide and Claude setup pages.
- Tests: `tests/claude_launch.mjs`, `tests/connector_skills.mjs`, `tests/ui/claude-handoff-check.mjs`.

## 7. Build order (one item at a time, each tested and deployed)

1. **Clean-up (small, low risk), done 2 Dec 2026:** the Admin menu is Assistant, Projects, People & access (People, Access tabs), Logs, Settings (AI provider, Integrations tabs); Logs filters by project, person, action and dates on the server (`/api/admin/audit?project=&who=&action=&from=&to=&limit=`) and exports CSV; the Team & usage dashboard tab and the insights people data (heatmap, most active people, sign-ups, daily sign-ins, most common actions) are gone; the support mailbox and Discover more cards left Integrations. The switched-off Dashboard keeps its other views until step 3 rebuilds it.
2. **Same shell (done 2 Dec 2026: the project page pattern in Admin, crumb, page header with its actions, tabs; the side menu shows each icon with its name, as the user asked; no hero, no profile card; 14px text and 13px captions in the darker caption ink; src/admin.js, the Admin block at the end of src/masterds.css):** draw Admin with the project shell (icon rail, top-bar tabs, page header) and the master design system classes; remove the Admin hero, profile card and coloured tiles.
3. **Portfolio Overview and Projects (done 2 Dec 2026 in src/admportfolio.js; the server adds scheduleOf and signoffsOf in _portfolio.mjs, and portfolio_status gives admins the same figures; Lifecycle, Schedule and Commercial tabs, Team > Workload and the weekly report are still to come):** count line, tiles, Needs attention, stages, next 90 days, why plans moved; the reshaped table opening the project's Overview.
4. **Lifecycle matrix and Schedule.** The server adds the per-stage state and slip to `/api/admin/command`.
5. **Commercial and Team > Workload.**
6. **Claude side and the weekly portfolio report** (HTML for e-mail plus Excel, the same figures as the Overview).

Checks for each step: `npm test`, `node tests/ui/master-ds-check.mjs` (Admin view at 1920, 1366 and 1100 px), `tests/ui/command-check.mjs`, `tests/ui/clutter-audit.mjs` (fewer buttons and tab rows than today), `tests/feature_switches.mjs`, and a new `tests/admin_portfolio.mjs` for slip, lifecycle states and money figures.

## 8. Decisions needed from you
1. Should a Sub admin (read-only) see Commercial, or only Admin and the platform owner?
2. "No plan" as an attention state (section 5): yes or no?
3. How long should Logs be kept (for example 12 months)?
4. Should the Dashboard switch (`adminPortfolio`) stay off until step 3 ships, with Admin opening on Projects as it does now?
