# Guides, UAT guide and FTR: one simple flow with Claude (27 Nov 2026)

The user's asks: guides were still drafted by DeepSeek; guide creation was too complicated; "give inputs to Claude and Claude uses the skill"; the guide document did not scroll like the BRD; a roadmap across FTR, UAT guide and training guides; the live org package should feed guides, the solution document, UAT and FTR. DeepSeek stays as a quick draft; Claude is the main writer.

## The roadmap (shown at the top of all three pages)

1. **FTR report**: prove what was agreed works (Claude, skills ftr-generator and ftr-executor).
2. **UAT guide**: what the customer testers try, with a test workbook (Claude, skill facilio-uat-guide).
3. **Training guides**: how people use the system (Claude, skill guidebook-builder).

Each step shows Done, Next or Later from what the project holds.

## How a guide is made now

1. Pick what (User guide, Training guide, UAT guide, Video script), the module, and who reads it. For UAT: testing dates, where they test, the testers. Anything left blank becomes [To confirm].
2. Optional: the live org package (.zip) and other documents.
3. Press **Ask Claude**. The request is a `make_guide` job; the person's Claude picks it up at once with the watcher (src/claudewatch.js) or at its next queue check.
4. A status line shows waiting, writing, a question (answered in the Assistant) or a failure.
5. Claude saves a draft (`save_draft`); the page files it as a guide by itself (`ugd`, id `ugc<draft id>`, `byClaude`). It opens as a document like the BRD to read, correct and approve.

The User Guide Builder keeps section-by-section work: **Write the guide with Claude** (one hand-off for every section; the reply's `## <title>` parts fill the sections, edited ones come back as proposals), **Write with Claude** / **Paste Claude's reply** per section, and **Quick draft (app AI)** for a fast first pass by the platform model.

## The live org package

- Added on the guide form (Live org package) or on the Solution document page; stored as a project file of category `config_package` (.zip, .json or .gz), up to 100 MB a file, in 16 MB parts; 1 GB of files per project.
- The newest package is ticked by default for guide requests and travels as the `ref` of FTR requests.
- Claude fetches it with `project_jobs` action `file_urls` (one-hour links per part), joins and unzips it, reads modules, fields, forms, state flows, roles and automations, writes from what is really configured and ends with "Differences from the Studio".

## Done in this change

- `src/guideslist.js`, `src/uatftr.js`, `src/guidedraft.js`, `src/masterds.css` (path, status, form, package line; the document scroll fix for `.word`).
- `work/server/_jobs.mjs`: make_guide (SKILL, FACTS FROM THE PERSON, LIVE ORG PACKAGE) and make_ftr (reads the package in the ref).
- Old Training maker and UAT page archived in `archive/hidden-tabs/` (README rows added).
- Tests: `tests/guides_list.mjs`, `tests/ui/guides-browser-check.mjs` (30 checks).

## Not done yet

- The UAT test workbook is written by Claude on the person's computer (skill script); the Studio shows the guide text, not the workbook file.
- A whole-guide reply over 40,000 characters is refused by the import; Claude then needs to answer per section.
- The solution document page still has its own package upload; both uploads land in the same project files.
