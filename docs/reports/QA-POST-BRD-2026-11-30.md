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
