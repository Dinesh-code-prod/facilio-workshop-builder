# 1. Product feature inventory (27 Nov 2026)

Every page of the team menu as `src/shell.js` defines it, with the browser checks (tests/ui) and node tests (tests/) that open or name it. A tick or a cross is the result of the final browser run (03). Built by `node tools/qa-inventory.mjs <register.json>`. Pages not named by any check are still opened by `master-ds-check`, which clicks every menu entry and stage tab in all three views (staff, customer, Admin) at three widths; it was run in narrowed form in this pass (no page errors, no overlap).

Besides the menu pages, the inventory covers: the Admin console (dashboard, projects, users, access, AI provider, integrations, activity; checked by command-check, owner-handover-check, delivery-status-check, dash-modern-check), the customer view (Preview as customer; guide-customer-check, showcase-check), the connector for Claude (40 tools; tests/connector_skills.mjs, tests/claude_launch.mjs, tests/msa_extract.mjs, tests/transfer_tools.mjs), notifications (tests/notify.mjs, bell-project-check), jobs and the scheduled task runs (tests/jobs.mjs, tests/jobs_all.mjs, tests/task_engine.mjs, tests/mail_hourly.mjs), exports (exports-all, tests/gantt_export.mjs, tests/backup.mjs) and every server route (tests/access_probe.mjs).

54 pages in the team menu; 51 are named by at least one check or test.

| Section | Group | Page (view) | Browser checks | Node tests |
|---|---|---|---|---|
| Project | Home | Dashboard (`projdash`) | bell-project-check ✓, button-colour-audit ✓, clutter-audit ✓, dash-modern-check ✓, exports-all ✗, master-ds-check, moved-tabs-check ✓, ref-theme-sweep, sidebar-stable-check ✓ | nav_exposed |
| Project | Home | Project cycle (`lifecycle`) | lifecycle-check ✓, sidebar-stable-check ✓ | guides_list, lifecycle, task_watch |
| Discover and define | 1. Project introduction | Contract intake (`msaintake`) | contract-intake-check ✓, journey-check ✓, moved-tabs-check ✓, workshops-hubs-check ✓ | onedrive_pick |
| Discover and define | 1. Project introduction | Kick-off, plan and schedule (`intro`) | intro-frames, intro-small-check ✓, journey-check ✓, moved-tabs-check ✓ | approval_states, brd_review, nav_exposed, stage_tasks, task_engine |
| Discover and define | 2. Requirement sessions | Data onboarding (`onboarding`) | exports-all ✗, exports ✓, tabs-layouts-check ✓, workshop-onboarding-check ✓ | onboarding_rules |
| Discover and define | 2. Requirement sessions | Workshop room (live call) (`workshop`) | brd-sessions-check ✓, contract-intake-check ✓, journey-check ✓, lifecycle-check ✓, orgpkg-check ✓, plan-cal-check ✗, session-persistence-check ✓, tabs-layouts-check ✓, uat-guide-check ✓, workshop-onboarding-check ✓ | agreed_brd, backup, chatcmds, connector_skills, guide_docs, lifecycle, load_ai, mockup_push, nav_exposed, prepared_questions_tool, project_actions, qa_stress, scale, stale_warnings, work_adapter |
| Discover and define | 2. Requirement sessions | Transcripts (`rstrans`) | moved-tabs-check ✓, tabs-layouts-check ✓, workshop-onboarding-check ✓ | nav_exposed |
| Discover and define | 2. Process & checks | Process whiteboard (`whiteboard`) | claude-handoff-check ✓, exports-all ✗, moved-tabs-check ✓, security-check ✓, tabs-layouts-check ✓, wb-align-check ✓, wb-controls-check ✓, wb-selection-check ✓, wb-shape-controls-check ✓, whiteboard-check ✓, whiteboard-editing ✓, whiteboard-hover-delete ✓, whiteboard-miro-check ✓, whiteboard-toolbar-check ✓ | — |
| Discover and define | 2. Process & checks | Checks & validations (`rschecks`) | journey-check ✓, moved-tabs-check ✓, tabs-layouts-check ✓, workshops-hubs-check ✓ | jobs, nav_exposed |
| Discover and define | 2. Module design | State flow builder (`flow`) | exports-all ✗, exports ✓, flow-fluid-check ✓, smoke ✗, tabs-layouts-check ✓, wb-align-check ✓, wb-selection-check ✓, whiteboard-check ✓ | agreed_brd, brd_review, claude_submit, design_apply, design_logic, kickoff_docs_route, mockup_push, mockup_spec, nav_exposed, orgpkg_export, project_actions, solctx, sollogic, solread, work_adapter |
| Discover and define | 2. Module design | Forms & templates (`modules`) | exports-all ✗, exports ✓, tabs-layouts-check ✓ | contractmods, ftrreport, mockup_client, msadocs, msa_extract, nav_exposed, pkg_validate, solution_status |
| Discover and define | 2. Module design | Roles & access (`roles`) | exports-all ✗, exports ✓, tabs-layouts-check ✓ | brd_scope, nav_exposed |
| Discover and define | 2. Module design | Notifications (`notifications`) | hidden-features-check ✓, orgpkg-check ✓, tabs-layouts-check ✓ | autosuggest, nav_exposed, notify, orgpkg_export, solution_status, task_watch |
| Design and build | 3. Solution design & BRD | Solution (`solmap`) | hidden-features-check ✓, tabs-layouts-check ✓ | nav_exposed |
| Design and build | 3. Solution design & BRD | Mockup (Meteor) (`mockup`) | tabs-layouts-check ✓ | guides_list, mockup_spec, qengine, webframe |
| Design and build | 3. Solution design & BRD | KPIs & SLA (`slakpi`) | tabs-layouts-check ✓ | slakpi |
| Design and build | 3. BRD & sign-off | BRD Draft (`brd`) | ai-parts-check ✓, brd-figsize-check ✓, brd-import-pictures-check ✓, brd-sessions-check ✓, brd-word-check ✓, exports-all ✗, exports ✓, hidden-features-check ✓, journey-check ✓, lifecycle-check ✓, orgpkg-check ✓, tabs-layouts-check ✓, whiteboard-miro-check ✓ | agreed_brd, brdsessions, brd_scope, cfg_gap, chatcmds, chat_brief, connector_skills, cr_track, dashkit, demo_project, golive, jobs, life, lifecycle, mail_tasks, msa_extract, msa_project_route, planbook, plan_from_msa, qa_stress, rs_logic, sharepoint, soldoc, stage_tasks, stale_warnings, task_engine, transcript_import, transfers_page, transfer_routes, transfer_tools, weekly_digest, workchat, work_adapter |
| Design and build | 3. BRD & sign-off | Governance & RAID (`governance`) | kickoff-check, ref-theme-sweep, report-ai-check ✓, tabs-layouts-check ✓ | cr_track, portfolio, weekly_digest |
| Design and build | 3. BRD & sign-off | Change Requests (`changes`) | lifecycle-check ✓, orgpkg-check ✓, ref-theme-sweep | transfers_page, work_adapter, wsr |
| Design and build | 4. UAT & FTR | FTR Report (`ftr`) | exports-all ✗, exports ✓, guide-docs-check ✓, report-ai-check ✓, tabs-layouts-check ✓ | chatcmds, chat_brief, connector_skills, guide_docs, helper_status, lifecycle, slakpi, work_adapter |
| Design and build | 4. UAT & FTR | UAT guide (`uatguide`) | guides-browser-check ✓ | chatcmds, uat_guide |
| Design and build | 4. UAT & FTR | Build & test tracker (`delivery`) | delivery-status-check ✓, devserver, inbox-check ✓, showcase-check ✓, tabs-layouts-check ✓, uat-guide-check ✓ | claude_watch, connector_skills, task_suggestions, work_adapter |
| Design and build | 4. UAT & FTR | KPI Workbooks (`kpi`) | exports-all ✗, exports ✓, tabs-layouts-check ✓ | brd_scope, slakpi, stage_tasks, task_engine, uat |
| Launch and support | 5. Training guides | Guides & Videos (`guides`) | guide-docs-check ✓, guides-browser-check ✓, uat-guide-check ✓ | chatcmds, golive, guides_list, guide_docs, work_adapter |
| Launch and support | Tasks & mail | Tasks (`tasks`) | bigview-mail-check ✓, chat-understand-check ✓, command-check ✗, photo-check ✓, ref-theme-sweep, task-suggestions-check ✓, taskboard-check ✓, tasks-check ✓ | brief_fanout, chatcmds, claude_submit, jobs_all, mail_hourly, nav_exposed, notify, planbook, plan_reimport, portfolio, project_actions, qengine, quickfacts, stage_tasks, task_suggestions, task_watch, tl_deps, transfers_page, work_adapter |
| Launch and support | Tasks & mail | Customer mail (`mailtab`) | bigview-mail-check ✓ | mail_hourly, transfers_page |
| Launch and support | Tasks & mail | Support Desk (`supportdesk`) | — | nav_exposed, transfers_page, webframe |
| Launch and support | Tasks & mail | Transfers (`transfers`) | — | msa_extract, msa_project_route, msa_resume, nav_exposed, transfers_page, transfer_routes, transfer_tools |
| Launch and support | Tasks & mail | Go-live & hypercare (`golivehc`) | — | roadmap_stage |
| Launch and support | 8. Project handover | Handover & Closure (`handover`) | cfg-diagram-check ✓, contract-intake-check ✓, hidden-features-check ✓ | plan_from_msa, qbank, work_adapter |
| Launch and support | 8. Project handover | Solution document (`soldoc`) | — | soldoc |
| Project | Reports | Status report (WSR) & monthly report (`statusrep`) | — | — |
| Project | Reports | Traceability & quality (`trace`) | exports-all ✗, exports ✓ | — |
| Project | Reports | Deliverables & AI (`aiwork`) | ai-parts-check ✓, exports-all ✗, exports ✓ | nav_exposed |
| Project | Notes & Links | Notes & Links (`resources`) | notes-links-check ✓, smoke ✗, training-tabs-check ✓ | nav_exposed, work_adapter |
| Project | Notes & Links | Documents & Files (`docs`) | brd-sessions-check ✓, contract-intake-check ✓, guide-library-check ✓, journey-check ✓, mom-check ✓, session-persistence-check ✓ | approval_states, backup, bigbody, changelog, connector_skills, demo_project, guide_docs, kickoff_docs_route, lifecycle, load_ai, merge_markers, msa_extract, msa_project_route, msa_resume, notify, prepared_questions_tool, project_actions, qa_stress, reslinks, scale, solpackage, work_adapter |
| Share with the customer | Customer View | Customer Introduction (`custintro`) | exports-all ✗, exports ✓ | nav_exposed |
| Share with the customer | Customer View | Learn & Prepare (`prepare`) | — | chat_brief, msa_questions, prepared_questions_tool |
| Share with the customer | Customer View | Module guides (`learnlib`) | — | — |
| Share with the customer | Show Facilio | Product Tour (`seefacilio`) | — | nav_exposed |
| Share with the customer | Show Facilio | Dashboard Gallery (`dashboards`) | — | nav_exposed, roadmap_stage |
| Share with the customer | Show Facilio | Discover more (`explore`) | explore-scroll-check ✓, showcase-check ✓ | nav_exposed |
| Share with the customer | Show Facilio | Facilio Screens (`demokit`) | — | nav_exposed |
| Share with the customer | Customer portal | Connecting Your Systems (`integguide`) | — | — |
| Share with the customer | Customer portal | Customer User Guide (`guide`) | exports-all ✗, guide-customer-check ✓, guide-docs-check ✓, guide-draft-check ✓, guide-library-check ✓, guides-browser-check ✓ | chat_brief, connector_skills, guides_list, guide_docs, lifecycle, load_ai, uat_guide, work_adapter |
| Share with the customer | Customer portal | Customer Portal (`portal`) | — | nav_exposed |
| Integrations & admin | Help | Team Guide (`teamhelp`) | hidden-features-check ✓, training-tabs-check ✓ | helper_status, nav_exposed, transfers_page |
| Integrations & admin | Help | Feedback (`feedback`) | — | feedback, work_adapter |
| Integrations & admin | Help | Privacy & data (`privacy`) | privacy-a11y-check ✓ | nav_exposed |
| Integrations & admin | Claude & tools | Claude setup (`claudesetup`) | claude-settings-check ✓, claude-watch-check, impl-skills-check ✓ | agreed_brd, film_player, guides_list, helper_status, nav_exposed, transfers_page |
| Integrations & admin | Claude & tools | Facilio tools (`webframe`) | — | guides_list, nav_exposed, webframe |
| Integrations & admin | Settings | Project Settings (`settings`) | customer-mail-check ✓, exports-all ✗, exports ✓, hidden-features-check ✓, impl-skills-check ✓, inbox-check ✓, master-ds-check, project-guide-check ✓, ref-theme-sweep, settings-save-check ✓, showcase-check ✓, transition-check ✓ | soldoc, transfers_page, work_adapter |
| Integrations & admin | Settings | Templates (`templates`) | — | gantt_export, nav_exposed, stage_tasks, work_adapter |
| Integrations & admin | Settings | Tabs & Layouts (`workspace`) | smoke ✗, tabs-layouts-check ✓ | nav_exposed |

