# Delivery Studio: Claude, AI and MCP guide audit (13 Dec 2026)

This audit checks every instruction about Claude, the Delivery Studio connector, skills, background jobs and the Studio's own AI against the code on `origin/main` at deploy 564. Nothing here documents unsupported sign-in shortcuts, key extraction or access without an account. Everything Claude does runs on the person's own Claude plan, through the published connector.

## The six set-ups, kept apart

| Set-up | What it is | Where the Studio explains it | Status |
|---|---|---|---|
| Claude account | One account, used in the browser and in the desktop app (otherwise "Account mismatch") | Claude setup > Start here; Team Guide rm-2 | Current |
| Claude Desktop (the Claude app) | Runs the two scheduled tasks; has the Code tab where the setup message is pasted | Claude setup > Start here, 2. Waiting jobs; film `claude-setup` | Current. Claude's own screens are not verifiable from the repository |
| Claude Code | `claude mcp add --transport http facilio-delivery-studio https://mcp.facilio.work/facilio-delivery-studio`, then `/mcp` | Team Guide set-up tile; Claude setup > 1. Connect Claude | Current (command and address match `src/claudehand.js`) |
| MCP connector (Facilio Delivery Studio) | Custom connector at `https://mcp.facilio.work/facilio-delivery-studio`, signed in with the Facilio account | Claude setup > 1. Connect Claude; Team Guide rm-4 | Current. The live connector was not called |
| Delivery Studio's own AI | Assistant modes: Auto, Project AI (answers from the records), DeepSeek (routine text work), Claude | Team Guide rm-14 only | **Partly current**: the watcher override and the usage card are not explained |
| External AI provider | DeepSeek, chosen by an admin | Not explained anywhere | **Gap** |

These are mixed together in the Team Guide's set-up tiles. Claude setup keeps them better apart, but never names them side by side.

## Findings

| ID | Where | Instruction | Verdict | Evidence | Fix |
|---|---|---|---|---|---|
| C2 | `src/claudesetup.js:2` (comment), `src/claudehand.js:111` (message), `work/server/api.mjs:1623` | "Help > Claude setup" | **Outdated** | Claude setup sits in **Claude & tools** (`src/shell.js:176`) | "Claude & tools > Claude setup" |
| C3/C4 | `src/claudesetup.js:35`, `src/claudewatch.js:46`, `src/implskills.js:20`, `src/teamhelp.js:69` | "Claude setup > Facilio skills: download the ZIPs / Install the skills / pick them on the Claude setup page" | **Contradicts code** | Tab 3 shows only the toolbox guide (`src/implskills.js`); the ZIPs and commands are in the skills drawer (`src/claudeskills.js`), opened from the Team Guide tile | Put the skills note and button (`V.skillsNote`) on tab 3 |
| C5 | `src/implskills.js:1`, `src/teamhelp.js:134` | "Project Settings > Implementation skills" | **Outdated** | Settings tabs are Project details, People & access, History (`src/settings.js:50`); checked on screen | "Claude & tools > Claude setup > 3. Facilio skills" |
| C6 | `src/claudesetup.js:74,77` | "Nothing starts it by itself" | **Contradicts** the scheduled tasks the setup message creates | `src/claudewatch.js:37,50` | "Starts by itself while the Claude app is open and the two tasks exist" |
| C7 | `src/claudesetup.js:81`, `src/teamhelp.js:71`, `src/helper.js:47` | The task "pauses itself after about 30 idle minutes"; approve `update_scheduled_task`; make the task by hand | **Outdated** | The queue and watcher prompts have no self-pause (`src/claudewatch.js`; checked: no "pause" in the file) | Drop these sentences; point to Start here |
| C8 | `src/helper.js:26,31,36` | "checks every 3 minutes" | **Outdated** | Watcher every 15 minutes, queue every 30 (`src/claudewatch.js`); the light is green only within 15 minutes (`work/server/_helper.mjs` `FRESH_MIN`) | "every 15 minutes" |
| C9 | `src/helper.js:8`, `work/work.json:340` | List of skill ids | Incomplete | `facilio-uat-guide` is used by the jobs (`work/server/_jobs.mjs:131`) | Add it |
| C10 | `src/claudesetup.js:23,39,94`; `work/server/api.mjs:1582` | Hourly mail-search task; "Find mail with Claude on Customer mail" | **Switched off** | `MAIL_OFF` (`work/server/_jobsapi.mjs`); `mailtab` hidden | Remove, or say it is switched off |
| C11 | `src/teamhelp.js:115,118,132`; film clips `tg-jira`, `tg-otto` | Jira key, "a Jira admin adds the webhook once", Otto Jira nudges | **Contradicts the decision of 2 Dec 2026** (Jira nudges parked) | `docs/plans/OTTO-JIRA-NUDGES-PLAN-2026-12-01.md`; the code stays, in `src/jiracard.js` and `work/server/_jira.mjs` | Remove the Jira and Otto-Jira text; keep Otto for Studio work (tasks, plan slips); drop or re-cut the two clips |
| C12 | `src/teamhelp.js:71`, `src/claudesetup.js:18,38`, film | Tasks "Delivery Studio watcher (instant answers)" every 15 min, "Delivery Studio job queue" every 30 min | Current | `src/claudewatch.js:37,50` | Keep |
| C13 | `src/claudesetup.js:18,81`, Team Guide "Background Claude" | Watcher "Optional" | Partly outdated | The setup message creates it | Say the setup message makes it |
| C14 | `src/claudehand.js:89`, `src/claudelogic.js:16` | Answer "arrives here by itself with the extension" | **Outdated** | The extension was removed (`src/whatsnew.js:62`) | Reword the placeholder |
| C15 | `work/server/api.mjs:1582` | `handoff_get` / `handoff_submit` "the old hand-off" | **Contradicts code**: every Open in Claude button uses them | `src/claudelogic.js:19` | Call them the current hand-off |
| C16 | `src/claudehand.js:113`, `src/projectguide.js:29`, `src/whatsnew.js:63` | "Project Settings > Claude connection" | **Outdated** | The panel is Claude setup > 1. Connect Claude | Point there (What's new stays as history) |
| C17 | Connector address, name, Claude Code command | | Current | `src/claudehand.js:15,119`; `src/teamhelp.js:8-9` | Keep |
| C18 | `src/teamhelp.js:76`, `src/assistant.js` modes | Auto routing; "Claude (about 5 minutes)" | Partly outdated | With the watcher on, Claude takes every question (`src/assistant.js:364`); 5 minutes clashes with the 30-minute queue | Mention the watcher; fix the time |
| C19 | `src/claudesetup.js:25` job table "Stage 1 to Stage 8" | Job kinds by stage | **Outdated and incomplete** | Menu stages 1 to 7; job kinds in `work/server/_jobs.mjs` | Re-number to the menu; add the missing kinds |
| C20 | `src/implskills.js:20` | "On the Handover & Closure page, drop the organisation package" | **Outdated** | Solution document is its own page under 7. Go-live & handover; the org package screens are off | "7. Go-live & handover > Solution document" |
| C21 | `src/claudesetup.js:59` vs `src/implskills.js:23` | Who grants Bitbucket access | **Contradiction** | "your lead" vs "the implementation platform team" | One owner: needs the user's answer (open question Q3) |
| C22 | Film "2 minutes", `src/helper.js` "about 2 minutes", Team Guide "about five minutes", roadmap "about 10 minutes" | Set-up time | **Contradiction** | | One figure: "about 10 minutes" (the setup message installs and checks everything) |
| C23 | `work/work.json:242`, `work/server/api.mjs:1581` | Task pack list | Incomplete | `govupdate`, `dashsummary` exist (`work/server/api.mjs:458`) | Add both |
| C24 | `connector_help`, `get_impl_skills` | | Current | `work/work.json:420,435` | Keep |
| C25 | Passwords and sign-in | "Never ask me for a password"; Bitbucket clone "with my own sign-in" | Current; no credential-extraction claim anywhere | `src/claudewatch.js:43,46` | Keep |
| C26 | Team Guide stages | Stage names and numbers | **Outdated** (see the traceability register) | `src/shell.js:163-170` | Rebuild from the menu |
| C27 | Claude's own screens ("Settings > Connectors > Add custom connector", "Customize > Skills", Code tab) | | **Unverifiable** from the repository | | Left as written; flagged |

## Duplicates and conflicts between surfaces
- **Connector set-up** is written six times: Claude setup tab 1, the Open in Claude dialog, Team Guide rm-4 to rm-7, the Team Guide set-up tiles, the film, and the Claude setup export. The wording differs. The plan makes Claude setup the single source; the Team Guide keeps a short pointer.
- **Scheduled tasks** are explained four ways. Only `src/claudewatch.js` (the setup message) matches the code.
- **Skills install** is split three ways: tab 3, the skills drawer and the setup message.
- **Jira / Otto** appears in three Team Guide places and two clips, all parked.

## Claude features with no guide
- The **Claude use** and **Answers waiting** tabs.
- The **Claude usage card** in the chat (deploy 563).
- **Project AI vs DeepSeek vs Claude**, and the admin AI provider page.
- These connector tools are not explained in any guide: `get_feedback`, `get_mom_pack` / `save_minutes`, `session_questions`, `project_changes`, `transfer_push`, `send_task_digest`, `search_transcripts`, `portfolio_status`.
- The **Test the watcher** button and **Export the written guide**.

## Verification on screen
- Claude setup opens with its seven tabs.
- The film card plays.
- Settings has no Implementation skills tab.

These were checked in a headless Edge on the data copy (`tests/ui/devserver.mjs 4191`). Claude's own apps were not opened.
