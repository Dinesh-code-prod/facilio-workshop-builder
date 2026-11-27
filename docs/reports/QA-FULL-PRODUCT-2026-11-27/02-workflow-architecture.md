# 2. Workflow architecture: Contract intake to BRD (as built, 27 Nov 2026)

How the stages hand data to each other in the code today. File and line references are to `main` at the time of the QA pass. The product requirement documents are `docs/01-product-requirements.md` and `docs/03-app-flow.md`; this page is what the code actually does.

```mermaid
flowchart TD
  A[Contract intake<br/>msaintake: upload MSA, Analyse contracts] -->|job pull_msa| B[Claude reads the MSA<br/>connector msa_extraction_save]
  B -->|fillExisting, _msaapi.mjs| C[kickoff_pack draft<br/>planner, ctrcore, scope]
  C -->|browser: syncStruct, on render| D[plan_struct: project plan rows]
  C -->|browser: syncSessions, on the Requirement schedule| E[planner.sessions]
  E --> F[Sessions held: transcripts<br/>session_questions save_transcript]
  F -->|save_findings| G[rs_findings: proposals, status open]
  G -->|a person confirms on Checks and validations| H[rs_findings confirmed + the team's answer]
  H -->|brdDraft.sync, browser| I[workshop.requirements: Confirmed, with quote and transcript]
  Q[Discovery questions<br/>qbank generate, rs_questions, Workshop room] --> I
  S[Solutions<br/>solution draft, design_proposals, accept] --> J
  I --> J[BRD built from the records every time it opens<br/>brd.js buildBlocks]
  J --> K[brddoc: edits, inserted blocks, hidden blocks, review ticks]
  K -->|owner, every part ticked| L[Approved BRD: locked on the page and on the server]
  M[Import a Word BRD<br/>brdimport.js] --> K
  M -->|brdAgree, job sync_brd| N[design proposals from the imported BRD] --> S
```

## The state rules (who can move what)

| Record | States | Who moves it | Enforced where | Tested by |
|---|---|---|---|---|
| Finding (`rs_findings`) | open, confirmed, dismissed (Reopen goes back to open) | Team member with edit rights; Claude only adds open ones | page (`src/requirements.js` rsAsk, rsDecide); server keeps Claude's to proposals (`_rsapi.mjs`) | `tests/kickoff_docs_route.mjs`, `tests/ui/journey-check.mjs` 4 to 7 |
| Requirement (`workshop.requirements`) | Draft, Confirmed | Follows its finding (`src/brddraft.js`); a hand edit is never overwritten | page | `tests/brd_draft.mjs`, `journey-check` 5c, 7 |
| Kick-off pack | draft, approved, discarded | Owner only; every section ticked; no open change request | server (`api.mjs` PUT docs kickoff_pack) | `tests/approval_states.mjs` (new) |
| BRD (`brddoc`, main and each `docs[id]`) | draft, approved (reopen to draft) | Owner or admin; every part ticked (`BRD_REVIEW`) | server; **since this QA pass the text of an approved BRD is locked on the server too** | `tests/approval_states.mjs` (new), `journey-check` 8 |
| Transfer (Claude to Studio) | Retrieved, Draft Generated, Awaiting Review, Approved, Requires Attention ... | Claude submits; a person approves | server (`_transferapi.mjs`) | `tests/transfer_routes.mjs`, `tests/msa_extract.mjs` |
| Change request track | per `src/crtracklogic.js` steps | Team | page and server | `tests/cr_track.mjs` |

## What is out of date when something upstream changes

| Change | What the product does | Detector |
|---|---|---|
| Contract documents change after the analysis | Contract intake says "out of date" | `_msadocs.mjs` analysisState (tested, `tests/msadocs.mjs`) |
| Kick-off pack drafted again (contract analysed again) | Plan and sessions are rebuilt only if nobody changed them; changed ones are kept (since this pass, DEF-15) and Checks & validations says the kick-off changed | `src/stalelogic.js` plan_vs_kickoff, sessions_vs_kickoff |
| Scope changes after the schedule was finalised | A notice on the schedule | `src/msaflow.js` `final.sig` |
| Contract changes after a BRD issue | BRD shows contract changes since its basis | `contracts.js` contractChanges, `brdview.js` |
| A finding is taken back after the BRD | Its requirement goes back to Draft and leaves the BRD | `brddraft.js` (tested in `journey-check` 7) |
| Edited BRD text and the generated text changes under it | Per-block "changed since you edited it" mark, Revert | `brd.js` applyEdits (no test: see outstanding OI-05) |
| Questions drafted before the contract was analysed again; requirements or session answers changed after a BRD was approved | Checks & validations warns, with Mark as checked (since this pass, DEF-16) | `src/stalelogic.js` questions_vs_kickoff, brd_after_approval |

## Claude's part

Claude never approves. It writes through the connector (`POST /api/` with `x-work-mcp-tool`) into proposals, drafts and transfers that a person reviews: `msa_extraction_save`, `session_questions` (save_transcript, save_findings, save_questions), `save_draft`, `design_save_proposals`, `transfer_*`. Jobs from the page wait in `project_jobs` until a person's own Claude claims them.
