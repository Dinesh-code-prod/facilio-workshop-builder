# QA: after the BRD to go-live and handover (30 Nov 2026)

Continues the full-product pass of 27 Nov 2026 (`docs/reports/QA-FULL-PRODUCT-2026-11-27/`), which ran contract intake to BRD approval. This pass covers what comes after: UAT test cases, the FTR report, the UAT guide, training guides and Comet video scripts, tasks ("Jira" here means the Studio's own Tasks register, its Jira-style board and its Jira CSV export), customer mail made into tasks, go-live readiness and the decision, Handover & Closure, the org package and the solution document. Branch `qa/full-product-2026-11-27`, not pushed.

## How it was checked
1. The flow was mapped from the code (view, store, Claude job, connector tool and button for each step).
2. Every post-BRD page was opened on the shared demo project and on a new project, looking for script errors, leaked ids or placeholders, and wrong numbers.
3. Each suspected defect was checked against the code or run on the server before anything was changed.
4. A new browser check, `tests/ui/postbrd-journey-check.mjs`, walks the whole flow on a new project. Claude's part is played through the real connector tools (`project_jobs`, `save_draft`). It passes 20 of 20 on the fixed build. Run against the code before this pass, 7 steps fail, each at one of the defects below.

## The flow as built

| Step | Page (view) | Where it is kept | Claude's part |
|---|---|---|---|
| UAT test cases | Delivery › UAT (`delivery`, tab `uat`) | items `utc`; failed or blocked cases become `task` items of type Issue / Blocker | none: cases are drafted from confirmed requirements when the tab opens (`V.uatAuto`) |
| FTR report | `ftr` | `ai` draft, task `ftr` (Markdown: `## Module`, `### Use case`, a results table) | job `make_ftr`, then `save_draft ftr` |
| UAT guide | `uatguide` | `ai` draft, task `uat` | job `make_guide` with section `uat` |
| Training guides, video scripts | `guides`, `guidebuilder` | `ai` drafts (`guide`, `training`, `vidscript`), then `ugd` guides | job `make_guide` with section `user`, `training` or `video`; Comet links saved with `session_questions save_mockup` |
| Customer mail to task | `mailtab` | `ml.<project>` records; the task engine makes the task (key `mail:<id>`) | Claude fetches mail (`task_tracking mail_save`); a person accepts |
| Tasks and Jira export | `tasks` | items `task` (checked on the server) | none |
| Go-live readiness and decision | `golivehc` | reads `utc`, issues, BRD ticks, FTR, UAT guide, guides; decision in `close/golive` | none |
| Handover & Closure | `handover` | checklist `ho`, acceptances `close/transition` | job `make_handover` |
| Solution document | `soldoc` (the BRD editor on `soldocs`) | `ai` draft `soldoc`, brought in as its own document | job `build_solution_doc` from the org package or the Org ID |
| Org package export | `orgpkg` (not in the menu) | built from the configuration; downloaded as a ZIP | none |

## Defects found and fixed

| # | What was wrong | Effect | Fix | Guard |
|---|---|---|---|---|
| P-01 | A confirmed requirement whose module is not in scope, or which names a module by its label, was counted under no module. That covered both coverage on go-live readiness and the UAT drafts. | Go-live said "No confirmed requirement is recorded yet" while the BRD counted 3. The UAT tab drafted no test case for such a requirement, so it had no UAT coverage and no warning. | The "General requirements" group now takes any confirmed requirement under no in-scope module. It is the same rule in `golive.js`, `uat.js` and `taskengine.js`. | journey 1, 2, 2b |
| P-02 | The demo project's scope was saved as plain names, and its records named modules by label ("Work Orders") instead of the internal name (`workorder`). Its UAT cases used `module` where the page reads `mod`. | The shared demo's BRD and solution document showed "0 modules", and its UAT cases had no module. | The demo seed writes matched scope entries and internal module names (`api.mjs` demoSeed). An admin resets the live demo to pick this up. | `tests/demo_project.mjs` (fails on the old seed) |
| P-03 | The `make_guide` job told Claude to save a video script as task `vidguide`, which `save_draft` refuses. That task means "steps from one recorded walkthrough" and needs a recording id. | Every "video" guide request from the Training page failed at the save step. | New draft task `vidscript` (Video script). The recipe, the Training page label and the `get_task_pack` description now use it. | `tests/work_adapter.mjs` (every task the recipe names can be saved; fails on the old recipe), journey 6, 6b |
| P-04 | The UAT guide page showed Claude's draft with the Markdown symbols stripped. | Tables came out as loose words with a row of dashes, and headings as plain text. | The preview renders the first 30 lines with the page's Markdown renderer (`V.md`, escaped). | journey 5b |
| P-05 | The Jira CSV export wrote a cell starting with `=`, `+`, `-` or `@` as it was. | A task title from customer mail or an import could run as a formula when the CSV is opened in Excel. | It uses the app's existing `F.csvText` guard. | journey 7c |
| P-06 | The Jira CSV export mapped the Studio's Low priority to Jira's "Lowest". | Imported tasks came out one level lower in Jira. | Low maps to Low. | journey 7c |
| P-07 | The Back link took its label from the page id when the page was not in that person's menu. | It read "Back to Uatrun" or "Back to Vidguide". | The trail keeps the title the page showed. | seen in the browser |
| P-08 | Lifecycle tracker: a UAT blocker linked to `uatIssues`, which is a helper function, not a page. | Clicking the blocker opened nothing useful. | It links to Delivery, where UAT issues are. | code reading |
| P-09 | Go-live readiness said the FTR report "is not counted here", above a row that counts it. | The page contradicted itself. | The text now says which FTR source is counted. | — |

## Checked and not a defect
- **Customer sign-off of UAT and go-live.** The server would refuse a customer's "signed" (the decision guard has no customer exception). But this deployment admits only `@facilio.com` accounts (`api.mjs:153`), so no customer reaches it. Latent: revisit when customer accounts open.
- **Go-live recorded by an editor.** The page allows any team editor on purpose. The name and date come from the browser, not the server.
- **Customer mail shows a list up to 30 seconds old.** This is a deliberate cache (`mailinbox.js` load). Accept works once the list is fresh.
- **UAT issue severity.** "Major" shows amber, not "blocking". The scale is Critical, Major, Minor, Trivial, and only Critical blocks.

## Open: not changed in this pass
- **Support Desk, Meteor and Comet inside the Studio.** All three now send a signed-out person to a Cognito sign-in (facilio-run), and then to Microsoft, which refuses to load inside a frame. A person who is not already signed in sees an empty frame. The page offers "Open in a window"; adding the sign-in host to the page policy would not help.
- **Solution document.** A Claude result is always brought in as a new document, never as an update to the one it was asked for. The Word file Claude sends is listed on Handover, not on the Solution document page. The AI task `soldoc` reads a record kind (`sdoc`) that nothing writes.
- **The org package ZIP** built on Org Package Export (not in the menu) has to be downloaded and uploaded again on Handover to feed the solution document. The Handover solution tab is hidden whenever the org package feature is hidden.
- **Tickets never become tasks.** The "Create ticket" form in `tickets.js` is overridden by the Tasks page's action of the same name (already listed as known-dead in `tests/act_names.mjs`).
- **The demo's sample UAT cases** are not linked to requirements, so its go-live shows "0 of 3 have a test case".
- **Look.** The Tasks figure tiles have coloured top bars (a green bar on "Blocked 0"), against the flat-tile rule.

## Second round (same day): deleted projects, builders and import, flicker, 1,000 projects

| # | What was wrong | Effect | Fix | Guard |
|---|---|---|---|---|
| P-10 | Claude's job tools captured the request context at load, when it is still empty. | `project_jobs file_urls` and `file_put_begin` failed for every file. Claude could not download an org package for the solution document, a customer file for `compare_solution`, a guide source or an import, and could not send a Word solution document back. | `installJobs` gets `ctx: () => CTX`; `_jobsapi.mjs` reads the context when used. | `tests/design_logic.mjs` (static), `builders-import-check` 2 (fetches the file) |
| P-11 | A notification made in the Notification builder stores its channels as an object, but the BRD called `.join` on it. | The BRD and the solution document lost every module chapter of a project with a builder notification on an in-scope module. Claude's context and the solution package listed no channels. | The channels are read in both shapes, in words ("Email, WhatsApp"), in `brd.js`, `_solctx.mjs` and `_solpackage.mjs`. | `builders-import-check` 4b |
| P-12 | A new field added in the Form builder was always saved as not required. | The BRD said "Mandatory: No" for a field the customer's form requires. | The field follows its form's Required tick. | `builders-import-check` 3b |
| P-13 | Claude's contract analysis (server, merged from main) drafted the sessions again when the team had renamed one. In `src/kickoff.js`, the "already drafted from this pack" check sat inside a comment again. | Session edits were lost on re-analysis (`journey-check` 3c–3e). | The server honours `sessionsEditedAt` like the page does; the check is code again. | `journey-check` 3c–3e; `tests/commented_code.mjs` now also flags a commented-out `if (…) return;` (it missed this one) |
| P-14 | Opening a page redrew it 2 to 5 times as its data arrived, and each redraw replayed the entrance animations (rows, cards, header sheen). | The pages flickered. | The shell leaves an identical page alone. A changed redraw of the same page shows at once, with one-shot animations finished; spinners keep running. | measured: 1 draw per page, down from 2 to 5 (the BRD 4 → 1, the project page 5 → 3) |
| P-15 | The sweep that runs whenever anyone opens the Studio read the whole portfolio (`loadAll`) to nudge owners, and walked the person's projects one by one. | At 1,000 projects: 22,510 database calls and 7.6 s on every Studio open. | Nudges read only the person's projects, only when Teams messages are on, each project at most once a day from the sweep. Per-project steps run five at a time. | `tests/scale_projects.mjs` (`npm run test:projects`): now 503 calls, 1.1 s |
| P-16 | Claude's helper job list (polled every minute) walked up to 50 projects one by one. | 2.1 s a minute per helper at scale. | Five at a time, in order. | same probe: 0.74 s |
| P-17 | The Transcripts statement card drew an empty chip when a statement had no kind. | A blank box beside the category. | Drawn only when there is a kind. | — |

**New: import a document into a module's builders.** The Module page (forms and fields), the State flow builder and the Notifications page have "Import a document" (Excel, Word, PDF, CSV or a picture; upload category `module_spec`).
1. Claude's job `import_module_spec` fetches the file and reads the module's context pack.
2. It saves only what the document adds or changes, as proposals: field, form (it can change an existing form, matched by name or label), flow, and a new `notification` kind.
3. The proposals show on that module's page (the Notifications page shows notification proposals). A person applies or dismisses each, as with every proposal, and an applied change reaches the BRD and the solution document.

Covered by `tests/ui/builders-import-check.mjs` (11 steps: a customer's Service Request document gives a required "Building Wing" picklist, a changed Service Request Form and a "Tell the requester when resolved" notification, which then appear in the Notifications list, the BRD and the solution document) and by `tests/design_logic.mjs`.

**Deleted projects.** Deleting archives the project. Nothing in it reaches anyone afterwards: the due-task sweep, Claude's job list and claims, `my_tasks`, the Teams digest and the admin nudge all skip it, and so does mail routing. Guarded by `tests/deleted_project_quiet.mjs` (in `npm test`; it fails when a filter is removed).

**1,000 projects.** Measured with `tests/scale_projects.mjs` (fresh server copy per request, 8 ms per database call, 40 people):

| Request | Database calls | Time |
|---|---|---|
| Projects home | 7 | 0.14 s |
| My work | 51 | 0.25 s |
| Sweep on Studio open | 503 (was 22,510) | 1.1 s (was 7.6 s) |
| Claude helper's job list | 134 | 0.74 s (was 2.1 s) |
| `my_tasks` | 137 | 1.3 s |
| Admin overview | 22,009 | 3.2 s |

The Admin overview reads every project on purpose; it is cached for 15 s per server copy. The next step at larger scale would be a stored portfolio summary.

**Still open from this round:** the Transcripts page shows two tab rows with "Requirements register" in both. Several browser checks broke when main's Facilio look was merged (see the register section).

## Third round: nobody can wipe the shared work (user: "what if someone replaces all the tasks, or a new person wipes the BRD?")

**Found:** a newly added editor could delete every task assigned to someone else (gone for good) and replace the requirements register with an empty one. The previous version could not be fetched: documents kept no history, deletes were outright, and the daily backup ZIP cannot be restored from the Studio.

**Already safe:** Claude never deletes. It saves drafts and proposals a person applies; its bulk task changes are previewed, confirmed, keep records and can be undone; transfers keep every version. The task Excel import never deletes. An approved BRD is locked, and a BRD import comes in as a new document.

**Built** (`work/server/_safety.mjs`, `src/recovery.js`; tests `tests/data_safety.mjs`, in `npm test`):
1. **Recycle bin.** Every record deleted (a task, action, risk, test case, guide, …) goes to the project's bin with who and when, for 30 days. An owner restores it with its data and id.
2. **Document history.** Before a project document is saved, the version it replaces is kept: at most one copy per 30 minutes of changes, always one before a large removal, and always one before a restore. The last 30 per document are kept. An owner restores any of them, and a restore can itself be undone. This covers requirements, flows, fields, forms and notifications; BRD and solution documents; the plan; solutions; sessions and scope.
3. **Brake.** Someone who is not an owner cannot delete more than 10 records in 10 minutes, or save a document that removes a quarter or more of an important list (from 8 entries). Either is refused with a plain message, and the owners get a notice in the Studio and in Teams (type `data_guard`). Owners are not braked, but a copy is kept first.
4. **New members are viewers** unless an owner or admin picks a role. This applies to the server default, the Admin picker and "Grant access".
5. **Project Settings › Recovery** shows the bin and each document's kept versions, with Restore for owners. The Tasks bulk-delete prompt now says where the tasks go.

Checked: `tests/data_safety.mjs` 6/6. In the browser, a deleted task was restored from Recovery and an emptied requirements list was restored. `builders-import-check`, `postbrd-journey-check`, `journey-check` and `tasks-check` all pass, and `npm test` gives 1,286 ok.

**Not done:** Claude cannot see the bin or the history through the connector yet. Other delete prompts in the app still say "This cannot be undone".

## Fourth round (2 Dec 2026): main's 37 new commits, a clean full run

The full browser run now runs on port 4176. A Claude watcher on this PC answers pages on `localhost:4173` (`src/claudewatch.js`), wakes up for the jobs the checks create, and acts on the test projects. That made checks fail only on 4173.

**Fixed:**
- Jira and Excel task import could give a task (and Otto's message) to the wrong person: a first-name-only assignee matched the first team member with that first name. It now matches a first name only when exactly one member has it; otherwise the task stays unassigned with the usual warning (`src/tasks.js` `matchOwner`).

**Found, for the owners of that work to decide (not changed):**
- Tasks are back as an optional list, but the browser task engine (`src/taskengine.js`) runs again on every project open and makes and closes tasks by itself, while the server's stage-task run stays paused.
- Importing a Jira CSV sends a `task_new` or `task_assigned` notice per row, so a 300-row import means 300 bell entries per person.
- Re-importing a newer Jira export updates nothing: known rows come back as duplicates, and a ticked duplicate is refused (409).
- Tickets are switched off in the app, but the connector's `create_ticket` still makes tickets nobody can see.
- The Jira webhook refuses only an explicit `verified === false`. Confirm the platform always sets the flag before tightening it to `!== true`.
- Jira mirror records are removed directly, not through the Recycle bin. They are a copy of Jira, so this is probably fine.
- Tab rows that overflow into More can move "+ New BRD" and Import under More, not only tabs.
- A BRD edit mid-paragraph during a background redraw puts the caret at the end of the block.
- Downloading the pre-session guide rewrites the `contract_prep` document.
- The brief named a workshop question card, `save_answers`, an Admin redesign and BRD Word features. None of these is in the code yet; the commits were roadmap entries only.

## How to run
```
node build.mjs
node tests/ui/devserver.mjs 4174
PW_CHANNEL=msedge node tests/ui/postbrd-journey-check.mjs http://localhost:4174
```

## Not checked
- Real Claude, Outlook, Teams or Comet. Claude was played through the connector tools.
- The customer's own view. Customer accounts are not admitted.
- The Excel FTR workbook editor, the guide builder's screenshot editing, Video to Guide, and hypercare import and export.
