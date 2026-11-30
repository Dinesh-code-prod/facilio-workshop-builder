# Facilio Meeting Copilot: technical feasibility report (30 Nov 2026)

Investigation only. No application code, cloud resource, subscription, Microsoft permission or credential was created or changed. The six open-source repositories were cloned read-only into a scratch folder outside this repository and read; nothing from them was built, run or copied.

**How to read the labels**
- **[V]** verified on the cited official page or in this repository on 30 Nov 2026.
- **[I]** our inference, not stated by the source.
- **[E]** estimate built from list prices and stated assumptions; never a vendor quote.
- **[?]** not verified; the proof-of-concept step that settles it is named.

Earlier related report: [VEXA-REVIEW-2026-11-04.md](VEXA-REVIEW-2026-11-04.md), a security review of Vexa as a Facilio call bot. This report keeps two of its inputs: the wish for no extra cost or hosting, and Clari and Teams transcripts as sources that already exist.

---

## 1. Executive summary

**Answer: yes, it is realistic, but not in the shape "a Teams app that listens".** A Delivery Studio copilot can hear a customer meeting with consent and show discovery questions within about 5 to 15 seconds. It can also save reviewed findings into the project. The live audio has to come from the consultant's own computer (browser first, a small desktop app later), not from Teams.

The findings that decide the architecture:

1. **A Teams meeting app (side panel or stage) cannot hear the meeting.** TeamsJS gives an app only the mute state and a yes/no "someone is speaking" signal. It gives no audio, no captions and no transcript text [V].
2. **Microsoft has one supported live transcript API, Work IQ real-time transcripts, and it is in public preview** [V].
   - Text arrives 15 to 60 seconds after it is spoken, with speaker names.
   - It acts only for a signed-in user who has joined the meeting.
   - The meeting organiser's organisation must switch it on; it is off by default.
   - It is billed in Copilot Credits.

   It suits Facilio-hosted Teams meetings later. It cannot be the MVP: it is in preview, works in practice only for Facilio-hosted meetings, and is too slow for "ask this now" prompts.
3. **A Teams real-time media bot is the wrong tool.**
   - Microsoft says these bots are "not recommended for AI agent scenarios", and the platform is labelled developer preview [V].
   - It needs Windows/.NET virtual machines in Azure, each with a public IP [V].
   - It may not keep media, or anything derived from it such as a transcript, without the policy-based recording flow [V].
   - It is documented only for meetings in your own tenant [V].
4. **Capturing on the consultant's computer works for every platform (Teams, Zoom, Meet) and every organiser, with no tenant permission.**
   - The microphone channel carries Facilio; the computer's sound channel carries the customer.
   - This gives text in about 1 to 3 seconds and a clean "us / them" split without guessing speakers.
   - The two most mature open-source references, NexQ (MIT) and Project Raven (MIT), both use this design [V].
   - Open questions: echo when the consultant uses speakers instead of a headset, consent, and installing software on Facilio laptops.
5. **Delivery Studio already has most of the "brain"** (section 3):
   - a Workshop room with a live browser microphone;
   - prepared discovery questions, with reasons and sources;
   - an AI "Analyse the call" step;
   - proposal records with quote, speaker and status;
   - per-project access, an audit trail and connector tools.
6. **What it lacks:**
   - captured meeting audio, and a streaming speech-to-text service;
   - a per-user Microsoft token;
   - consent records and automatic retention;
   - room in its platform limits: server calls stop at 25 seconds, nothing streams, no process runs for long, and the broadcast channel reaches every user of the app rather than one.
7. **Indicative running cost [E]: about $0.90 per copilot meeting-hour, or about $450 a month for 500 meeting-hours.** This covers streaming speech-to-text on two channels, a small Claude model live, and a stronger model for the post-meeting summary (section 15).

**Recommendation in one line:** build the live copilot first as a **browser companion inside Delivery Studio**.
- It captures the consultant's microphone and the shared meeting audio.
- It streams both from the browser to a speech-to-text service.
- Analysis and saving go through the existing server functions.

After that:
- add a **small desktop shell** that reuses the same page, for an always-on-top window and reliable system audio;
- use the **Teams transcript after the meeting** (Graph, through the existing Claude M365 connector or Clari) as the record of truth;
- treat **Work IQ** as a later option for Facilio-hosted Teams meetings.

---

## 2. Read.ai: what it does (documented) and what we assume

**Documented** [V unless noted; support.read.ai pages were read from search snippets because the site returned 403]

| Area | What Read.ai does |
|---|---|
| Joining | A visible participant ("bot") joins Zoom, Teams and Meet from the calendar. Settings choose all meetings, only meetings you host, internal or external, or invite only. |
| Other capture | A Chrome/Edge extension; a Google Meet add-on with no bot; a **desktop app** (Windows 10+, macOS 14+) that records computer audio with no bot, including in-person meetings. |
| Teams specifics | The organiser's policy must let anonymous users join, and someone must admit Read from the lobby (snippet). |
| Live | A "live meeting dashboard": live notes, engagement and sentiment metrics, linked in the meeting chat about 3 minutes after joining (snippet). **No documented live "what to ask next" coaching** was found. |
| After the meeting | A report with summary, chapters, action items and metrics; "Search Copilot" across meetings. |
| Integrations | REST API (`/v1/meetings`, `/v1/meetings/{id}/live`) with OAuth 2.1; a remote MCP server in open beta; webhooks; Notion, Salesforce, HubSpot, Jira, Confluence and Zapier (snippets and pricing page). |
| Consent | Posts a chat message naming who invited it. "Read Stop" ends recording; "Opt Out" ends it and deletes the data. One opt-out stops it for everyone. The desktop and Meet-native modes do not join as a participant, so the chat commands do not apply there (snippet). |
| Price per user per month | Free (5 reports, 1 h); Pro $15 annual / $19.75 monthly; Enterprise $22.50 / $29.75 (5-seat minimum); Enterprise+ $29.75 / $39.75 (SSO, SCIM, retention, EU/CA hosting). Source: read.ai/pricing. Which price is annual and which monthly is inferred from a "-25%" label. |

**Assumed, not documented:**
- which speech-to-text vendor Read uses;
- whether its bot fleet is in-house;
- how it identifies speakers (likely participant metadata plus diarization);
- whether the live dashboard is fed in real time or in short batches.

We did not try to inspect its private APIs.

**What this means for us:**
- Read.ai's real shape is three captures (bot, extension, desktop) feeding one meeting record, plus a live web dashboard. That is the shape this report recommends.
- Our difference is not capture but project context. Read.ai knows nothing of:
  - the contract scope;
  - the prepared discovery questions;
  - existing requirements;
  - the BRD path.
- Buying Read.ai for 50 consultants would cost about $1,125 a month (Enterprise, annual) and give no project integration [E].

---

## 3. Delivery Studio architecture audit (what exists today)

Read from this repository; file references are to the current branch.

**Application**
- A plain-JavaScript single-page app. Views register in `FWBViews` and actions in `ACT.*` (`src/shell.js`). The menu already has "Workshop room (live call)" and "Transcripts".
- Pages call one server function through `rpc()` (`work/src/workapi.js`).
- The server is one Lambda handler (`work/server/api.mjs`). It uses these platform services: `ctx.db`, `ctx.files`, `ctx.llm`, `ctx.fetch` with owner-granted credentials, `ctx.secrets`, `ctx.teams.send` (Otto) and `ctx.broadcast`.

**Data**
- Projects are keyed records: `projects`, with `members[]`.
- Document sections are versioned JSON (`doc.<pid>`), and a conflicting write returns 409.
- Records are stored per kind (`it.<pid>.<kind>`).
- Values over 100 KB are gzipped and split. The platform caps a single value at 128 KB.

**Identity and access**
- Identity is the platform-verified `ctx.viewer.email`, and only `@facilio.com` accounts are accepted.
- Admin roles are super, admin and sub; project roles are owner, editor and viewer.
- A non-member gets 404, which isolates projects.
- Transcripts, findings, jobs and questions are team-only kinds (`TEAM_KINDS`, `api.mjs:74-75`).
- The audit trail is in `au.<pid>`.

**AI** (`work/server/_ai.mjs`)
- DeepSeek runs through `ctx.llm` (Bedrock) by default. Claude runs through the Anthropic API with the owner's key; the default model is `claude-sonnet-5-5`.
- **Nothing streams.** Each call is time-boxed to 21 s.
- Per-person limits are `ai` 40 per 10 minutes and `ai-day` 300 per day (`api.mjs:94-103`), plus about 20 `ctx.llm` requests a minute.
- **A live copilot calling every 20 to 30 s would use up the daily budget in about 2.5 meeting-hours, so it needs its own limit.**

**Meetings and transcripts already in the product**

| Piece | Where | Reuse |
|---|---|---|
| Live microphone in the Workshop room | `src/workshoplive.js` uses the browser's `SpeechRecognition`. It hears only this computer's mic, gives no speaker names, works only in Chrome and Edge, and keeps no audio. | Replace the recogniser with two-channel streaming speech-to-text; keep the screen. |
| Rolling "which prepared question was just answered" | `liveAsk`, every 12 s, by word overlap. It says "possible" or "likely", never "certain" (`work/server/_sessionquestions.mjs:84-106`). | Keep as the instant layer under the AI layer. |
| AI "Analyse the call" / "Summarise" | `POST /qbank/analyse` returns answered questions with quotes, follow-ups, decisions, assumptions, dependencies and actions (`work/server/_qbankapi.mjs:37-43`). | Becomes the live analysis call, with project context added. |
| Prepared discovery questions | `prepareQuestions` builds them from scope, requirements, open questions, MSA exclusions and sessions, each with `why` and `sources`. Kinds include `conflict`, `scope_unclear` and `requirement_gap`. | The checklist the copilot tracks. |
| Question bank | `rs_questions` (module, why, priority, expected, state) | Module-specific follow-ups. |
| Transcript parsing | `src/transcriptparse.js` reads VTT, SRT, "Speaker:" lines, Teams blocks and JSON. | Imports Teams and Clari transcripts after the meeting. |
| Findings with quote and status | `rs_findings`: kind (promise, ask, usecase, decision, risk, gap, outside_contract), text, quote, speaker, at, module, and status open, confirmed or dismissed | **Exactly the shape of a live finding.** |
| Draft records | Requirement Draft, decision Proposed, action Open (owner, due), question open, each with `source` (`src/workshoplogic.js:78-86`). Always clicked by a person. | The "save to project" step. |
| Minutes | `minutes` records and the MOM pipeline (`/ai/mom`, `save_minutes`) | The post-meeting summary. |
| Notifications | The in-app bell, a content-free `ctx.broadcast`, and Otto Teams DMs (5 a day per person) | "Your meeting summary is ready". |
| Claude connector | 32 tools at `mcp.facilio.work/facilio-delivery-studio`, running as the person, including `project_overview`, `get_requirements`, `get_open_questions`, `session_questions`, `transcripts`, `save_minutes` and `project_changes` | Claude reads the context and saves reviewed results. |

**Contracts and "automation plan"**
- The contract scope lives in the `planner` document (`scope`, `sessions`, `contractX.scopeX.exclusions`). MSA extraction arrives as an approved transfer. Requirements carry `modules[]`.
- No record named "automation plan" was found [?]. The copilot should read scope from `planner`.

---

## 4. Existing Microsoft 365 integration (what it can and cannot do)

| Path | Identity | Permissions | Teams meetings? |
|---|---|---|---|
| Studio server to SharePoint (`graph_files`) | App-only: the app owner's credential, through `ctx.fetch` | `Sites.Selected`. facilio.work makes every Microsoft credential read-only. | No |
| Studio server to Outlook mail and photos (`graph_mail`) | App-only | Mail.Read, Mail.Read.Shared, ProfilePhoto.Read.All | No |
| **Claude's own M365 connector** (in a person's Claude session) | **Delegated: the person** | Read-only. Includes `OnlineMeetings.Read`, `OnlineMeetingTranscript.Read.All`, `OnlineMeetingRecording.Read.All`, `OnlineMeetingAiInsight.Read.All`, `Calendars.Read` and `Chat.Read` (`docs/integrations/CONNECTORS-2026-11-04.md:29`) | **Reads the transcript after the meeting through `meeting-transcript:///events/...`. Documented, never tested.** |
| Clari | The Clari bot records calls; transcripts land in the SharePoint folder "Transcripts Clari"; the `pull_clari` job reads them through the M365 connector | n/a | After the meeting, for calls Clari records |
| Otto (facilio.work Teams bot) | Calls the app's MCP tools as the person | n/a | Chat only; no meeting audio |

**Conclusion.** The existing integration is enough for transcripts **after the meeting**, through the person's Claude session or Clari, with no new Microsoft sign-in. It is **not** enough for anything live:
- The server holds no per-user Microsoft token and never calls `onlineMeetings` (no match in `work/server`).
- There is no Teams app manifest and no Bot Framework code.
- The platform cannot host a media bot: no process runs for long, and nothing can receive media.

**A new admin step applies to the after-meeting path, including Claude's connector** [V] (https://learn.microsoft.com/en-us/microsoftteams/meeting-transcript-api-access):
- Microsoft Graph access to transcripts is now **off by default**: "agents and apps can't access meeting transcripts, regardless of app-level permissions".
- Speaker attribution is a separate setting, also off by default.
- So reading Teams transcripts through Claude needs the Facilio Teams admin to turn on both. This may be why that path has never been seen working.

---

## 5. Meeting capture feasibility

```mermaid
flowchart LR
  subgraph Live["Live (seconds)"]
    A["Consultant's computer<br/>mic + meeting sound<br/>(browser or desktop app)"]
    B["Meeting bot as a participant<br/>(Recall.ai or own)"]
    C["Work IQ live transcript<br/>(Teams, preview, 15-60 s)"]
  end
  subgraph After["After the meeting (minutes)"]
    D["Teams transcript (Graph)<br/>via Claude M365 connector"]
    E["Clari transcript<br/>in SharePoint"]
  end
  A --> S[Delivery Studio copilot]
  B --> S
  C --> S
  D --> S
  E --> S
```

**Option A: Teams meeting app (side panel or stage).** It can display, but it cannot listen.
- Every function in the TeamsJS `meeting` module was checked [V] (https://learn.microsoft.com/en-us/javascript/api/@microsoft/teams-js/meeting):
  - `getIncomingClientAudioState` and `toggleIncomingClientAudio` only read or flip the user's speaker mute.
  - `registerSpeakingStateChangeHandler` returns only `isSpeakingDetected`.
- The meeting APIs cover participants, meeting details, start and end events, join and leave events, and **sending** live captions. None of them reads captions or the transcript [V] (https://learn.microsoft.com/en-us/microsoftteams/platform/apps-in-teams-meetings/meeting-apps-apis).
- `requestStartLiveStreaming` sends the mixed meeting audio and video to an RTMP server after the user clicks Allow [V]. It needs `supportsStreaming` in the manifest, an admin policy (`LiveStreamingMode`), and an RTMP receiving server we do not have. Not recommended.
- **Use:** a later home for the same copilot panel inside Teams, fed by Work IQ or by the desktop capture. Never the listener.

**Option B: meeting bot.**
- **Our own Microsoft real-time media bot: not practical** [V].
  - Microsoft does not recommend it for AI agents, and it is in developer preview.
  - It is C#/.NET only and must run on Windows Server in Azure (VM, Cloud Service, Service Fabric or AKS Windows), with a public IP per VM.
  - It needs application permissions `Calls.JoinGroupCall.All` and `Calls.AccessMedia.All`, with admin consent.
  - It must call `updateRecordingStatus` before keeping media or anything derived from it, and that requires the policy-based recording solution.
  - Joining other tenants' meetings is documented only for certified video-interop partners.
  - It does deliver 16 kHz PCM audio with active-speaker IDs.
  - Sources: real-time media concepts, media bot requirements, updateRecordingStatus (links under Sources).
- **A commercial bot API: technically practical, with conditions.** Options: Recall.ai, Meeting BaaS, Skribby; open-source Vexa or Attendee.
  - The bot joins from the meeting link as an external guest and delivers real-time audio or transcript over a websocket or webhook.
  - Recall.ai charges $0.50 per bot-hour plus $0.15 per hour for transcription, and supports separate audio per participant [V] (https://www.recall.ai/pricing).
  - Teams labels external bots it detects and **holds them in the lobby even when the meeting bypasses the lobby**, so the organiser must admit them (`ExternalBotAccessMode RequireApprovalWhenDetected`) [V] (https://learn.microsoft.com/microsoftteams/manage-external-bots).
  - Customers can block bots or anonymous join in their own tenant.
  - Recall's Teams bot has no chat and does not support webinars or town halls [V].
  - Customer audio passes to a third-party processor.
  - Self-hosted Vexa needs container hosting (8 vCPU / 16 GB, plus a GPU for speech-to-text) that facilio.work cannot provide (earlier review).

**Option C: desktop or browser capture on the consultant's computer.**
- **Windows:** system sound comes from WASAPI loopback (`AUDCLNT_STREAMFLAGS_LOOPBACK`) [V] (https://learn.microsoft.com/en-us/windows/win32/coreaudio/loopback-recording). Capturing only Teams' sound (per-process loopback) needs Windows 10 build 20348 or later, not build 2004 [V].
- **Electron:** `setDisplayMediaRequestHandler` returning `audio: 'loopback'` captures system audio with no native module. The Electron docs say this is Windows only [V] (https://www.electronjs.org/docs/latest/api/session).
- **macOS:** ScreenCaptureKit audio (macOS 13+) or Core Audio process taps (14.2+), with the user's permission [V].
- **Plain browser, no install [?]** (prove in proof-of-concept week 1):
  - Delivery Studio's own page can request `getDisplayMedia` with audio.
  - Chrome and Edge on Windows offer "share system audio" when the whole screen is shared, and tab audio when a browser tab running Teams or Meet on the web is shared.
  - The mic comes from `getUserMedia`, as today.
  - Still to prove: that this works on Facilio laptops with the Teams desktop app, and that facilio.work's content policy lets the page open a websocket to the speech-to-text vendor.
- **Hearing both sides:**
  - The microphone alone **does not** hear the customer when the consultant wears headphones.
  - With speakers, the mic hears both sides, so echo cancellation is needed (section 9).
- **Advantages:**
  - Works for Teams, Zoom, Meet and Webex, including customer-hosted meetings.
  - Needs no Microsoft admin consent, no bot waiting in the lobby, and no new server.
- **Costs:**
  - The app must give its own consent notice, because the Teams recording banner does **not** appear [I].
  - A desktop app needs code signing, IT approval and updates.

**Option D: transcripts after the meeting (Graph).**
- **Endpoints (GA v1.0):** `GET /me/onlineMeetings/{id}/transcripts/{id}/content` returns VTT with `<v Speaker>` tags [V] (https://learn.microsoft.com/en-us/graph/api/calltranscript-get).
- **Permissions**, any one of:
  - delegated `OnlineMeetingTranscript.Read.All`, already granted to the Claude M365 connector;
  - the application permission with an application access policy;
  - RSC `OnlineMeetingTranscript.Read.Chat` for scheduled meetings.
- **`getAllTranscripts`** uses the application permission, works per organiser, and supports delta queries.
- **Change notifications** fire when a transcript becomes available. The subscription must exist **before** transcription starts [V].
- **Speaker names** are included only if the admin turns speaker attribution on (section 4).
- **Timing:** not documented. Microsoft's sample waits about 30 s after the meeting ends [V].
- **Customer-organised meetings:** the transcript belongs to the organiser's tenant. Expect no access unless that tenant's admin allows it [I].
- **Cost:** no longer metered since 25 Aug 2025 [V].
- **Why this is different from live:** the transcript exists only after the meeting ends and Teams processes it. The notification says it is available; it does not carry the words. So this path can power minutes, requirement consolidation and the BRD, but never a suggestion during the meeting.

**Option E: other supported approaches.**
- **Work IQ real-time transcripts** (Microsoft, public preview) [V] (https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/work-iq/real-time-transcripts):
  - Uses delegated `WorkIQAgent.Ask` with admin consent, through the Work IQ MCP server at `workiq.svc.cloud.microsoft/mcp` and a Server-Sent Events feed.
  - The user must have joined the meeting, and transcription must already be running.
  - "The organizer's organization decides": "WorkIQ access" (off by default, effective 14 Nov 2026) and "Allow AI in all meetings" must both be on.
  - Billed in Copilot Credits, per the API overview. The price per hour was not found [?].
- **Azure Communication Services** can join a Teams meeting as an anonymous external user (GA). Whether it can read raw audio in a Teams meeting is not confirmed in the docs [?].
- **Recall.ai Desktop Recording SDK** ($0.50 per hour) is a commercial version of Option C, if we do not want to own native audio code.

---

## 6. Microsoft Teams integration assessment (summary)

| Need | Teams-native route | Status |
|---|---|---|
| Live transcript, Facilio-hosted meeting | Work IQ | Preview; three admin settings; Copilot Credits; 15-60 s delay |
| Live transcript, customer-hosted meeting | Work IQ under the customer's settings [?] | Depends on the customer's admin; not verified |
| Live audio | Real-time media bot | Not recommended by Microsoft; needs Windows/.NET hosting in Azure |
| Panel inside the meeting | Side panel or stage app | GA; needs a Teams app package, Entra sign-in inside Teams, and IT approval of the app |
| Transcript after the meeting | Graph `callTranscript` | GA; Graph access and speaker attribution must be turned on |
| Meeting-end event, to trigger "fetch the transcript" | Bot meeting events (RSC) or Graph change notifications | GA; needs a bot or app registration and a public webhook (facilio.work webhooks could receive it [?]) |

**Licences:**
- Basic transcription is on by default in meeting policy and needs no Teams Premium [V].
- Teams Premium is needed only for live *translated* captions, and for intelligent recap (which a Microsoft 365 Copilot licence also unlocks) [V].
- The meeting AI insights API needs a Microsoft 365 Copilot licence per user, and its results arrive only after the meeting (up to 4 hours later) [V].

---

## 7. Meeting bot feasibility (verdict)

- **Our own Microsoft media bot: no.**
  - It goes against Microsoft's guidance.
  - It adds Windows infrastructure in Azure.
  - It carries a recording-policy obligation.
  - It does not cover customer tenants.
- **A commercial bot: feasible as a *second* capture**, for meetings where the consultant cannot run the companion (for example a colleague's meeting, or one where Facilio only listens).
  - Our side needs only a webhook. facilio.work has webhooks, but an approved app accepts 5,000 deliveries per hook per day.
  - Sending each utterance as its own webhook could pass that limit on busy days at 500 meeting-hours a month [E]. Prefer the vendor's websocket from the companion page, or batch the deliveries.
  - Each customer needs a data-processing agreement, and the bot must be admitted from the lobby in every meeting.

---

## 8. Desktop overlay feasibility (verdict)

Feasible, and mature open-source code shows how (section 23). The desktop shell adds what the browser companion cannot do:
- reliable system sound, with no share dialog;
- an always-on-top compact window (`setAlwaysOnTop`);
- global shortcuts (for example "save last statement as requirement");
- meeting detection, from which app holds the microphone and from window titles;
- echo cancellation against the system-sound signal.

**Rules we would adopt:**
1. The window stays **visible in screen shares**: never `setContentProtection` or `WDA_EXCLUDEFROMCAPTURE`. Raven, NexQ and Onscreenly all ship a "hide from screen share" mode marketed for interviews; we exclude it.
2. **Keys never reach the page code.** The speech-to-text key is replaced by a short-lived token from Delivery Studio. Nothing is stored in plain text: no plaintext fallback, and no key handed to the page code over IPC. Raven, NexQ and MeetMind each break this rule somewhere.
3. **No telemetry by default.**
4. The shell loads the same Delivery Studio copilot page (section 12), so the product UI stays one code base.

**Framework:** Electron is the least work, because the copilot is already a web page and Windows loopback needs no native module. Tauri is smaller but needs Rust for audio.

**Platforms:** Windows first, because Facilio laptops are Windows [I; confirm with IT]. macOS later, through ScreenCaptureKit.

---

## 9. Real-time transcription: technology comparison

List price per audio hour for **one** stream; a two-channel capture streams twice. Checked 30 Nov 2026.

| Provider / model | Streaming | Speaker labels while streaming | Hindi / Tamil / Arabic | $ per hour | Data use | Notes |
|---|---|---|---|---|---|---|
| Deepgram Nova-3 | Yes | Yes (+$0.12/h) | Yes / Yes / Yes (mono) | $0.288 mono; $0.348 multilingual | Joins a model-improvement program by default; opt out per request with `mip_opt_out=true` | Temporary tokens for browsers; used by Raven and NexQ |
| AssemblyAI Universal Streaming | Yes | Yes (+$0.12/h) | Hindi and Arabic yes; **Tamil no** | $0.30 to $0.45 | No retention for customers who opt out | Claims about 86 to 150 ms after speech ends (vendor claim) |
| Azure AI Speech | Yes | Yes (`ConversationTranscriber`) | hi-IN, ta-IN, ar-AE, ar-SA | $1.00 (+$0.30 add-on [I]) | Real-time audio in memory only, nothing stored; processed in the chosen region | Same cloud and contracts as Microsoft 365 |
| AWS Transcribe | Yes | Included | Hindi, Arabic, Tamil (most regions) | $0.60 (price API) | AI opt-out policy [?] | |
| OpenAI realtime transcription | Yes | **No speaker labels** | Not checked | $1.02 | No training by default; eligible for zero retention | |
| Speechmatics | Yes | Yes | Hindi, Tamil, Arabic | $0.40 to $0.80 | Not checked | |
| ElevenLabs Scribe v2 Realtime | Yes | No (only in v3 Live) | Listed [?] | $0.22 | Not checked | |
| Google Chirp 3 | Yes | **No**, not while streaming | Not confirmed | Not shown [?] | Regional endpoints | |

Sources: deepgram.com/pricing, assemblyai.com/pricing, the Azure retail price API, the AWS price list API, OpenAI pricing, speechmatics.com/pricing and elevenlabs.io/pricing/api (full list under Sources).

**Recommendation:**
- **Deepgram Nova-3** for the MVP, with `mip_opt_out=true`. It is the cheapest option that labels speakers while streaming and covers all three regional languages. It offers browser tokens and has the best open-source examples.
- **Azure AI Speech** if the customer or the legal team wants the audio kept in Microsoft's cloud, in a chosen region such as UAE or India [?].
- Speaker labelling is needed only on the "customer" channel; the microphone channel is the consultant.

---

## 10. AI analysis architecture

There are two layers, and both already exist in a smaller form.

1. **Instant layer** (no AI, under 1 s). Today's `liveAsk` word matching marks prepared questions "possibly answered" and highlights module keywords.
2. **AI layer.** After every finished customer turn, or every 20 to 30 s, the page calls a new server route (for example `POST /copilot/analyse`, which must answer within 25 s). It sends:
   - the last few minutes of transcript;
   - the project context pack (section 11);
   - the items already on screen.

   The model returns structured JSON:

   ```json
   { "findings": [ { "kind": "statement|candidate_requirement|decision|action|risk|dependency|assumption|out_of_scope|answer",
                     "text": "...", "module": "Work Orders", "segmentIds": ["c-0142","c-0143"],
                     "matchesQuestion": "q-17", "matchesRequirement": "r-8", "scope": "in|out|unclear",
                     "confidence": "possible|likely" } ],
     "followUps": [ { "text": "...", "why": "...", "questionId": "q-21" } ],
     "unanswered": ["q-3","q-9"] }
   ```

   Every finding must cite `segmentIds`. The server drops any finding without a valid citation, so it is never shown.

**Models** [V] (https://platform.claude.com/docs/en/about-claude/pricing):
- **Claude Haiku 5.5 for the live layer:** $0.10 input and $0.50 output per million tokens, for prompts up to 100K tokens; cache reads $0.01.
- **Claude Sonnet 5.5 for the end-of-meeting consolidation:** $2 input and $10 output; cache reads $0.10.
- The project context is cached between calls.
- DeepSeek through `ctx.llm` remains the existing fallback that needs no key, but it allows only 20 requests a minute per viewer.

**Prompt safety:** transcript text is untrusted data. NexQ fences it with random markers, and Delivery Studio already treats transcripts as untrusted (`_questionsapi.mjs:10`).

**Latency budget** [E; vendor latency claims are not independently verified]

| Step | Typical |
|---|---|
| Capture and network to the speech-to-text service | 0.1 to 0.3 s |
| Final text after the speaker stops | 0.3 to 1.5 s |
| Wait for the end of the turn, or the batch tick | 0 to 20 s (configurable) |
| Server route plus Haiku with cached context | 1.5 to 4 s [E; time to first token is not published] |
| Show on screen | under 0.2 s |
| **End to end, statement to suggestion** | **about 3 to 8 s at end of turn; up to about 25 s on a timer** |
| Work IQ path, for comparison | 15 to 60 s for the text alone, then analysis |

**MVP target:** a suggestion within 10 s of the customer finishing a sentence at the median, and within 20 s at the 90th percentile.

---

## 11. Delivery Studio project-context architecture

**Before the meeting.** The consultant opens the copilot from a session in the Workshop room, so the project, session and modules are already known. The server builds a **context pack** once and caches it. The pack holds:
- the contracted scope and exclusions for the session's modules (`planner`);
- existing requirements for those modules (`workshop.requirements` with `modules[]`);
- the prepared discovery questions (`prepareQuestions`, with `why` and `sources`);
- earlier answers and findings (confirmed `rs_findings`, `workshop_room` notes);
- open questions, dependencies and RAID items;
- the BRD sections for those modules (`brddoc`).

At 10 to 30 KB of text, the pack fits in the model's cache, so **no vector database is needed for the MVP**.

**During the meeting.** When the conversation moves to another module, the server swaps in that module's slice of the pack. It spots the switch by word matching first, then by the model's `module` field.

**Later, with more projects and longer histories:** add keyword search plus embeddings over past transcripts. NexQ's design, which merges keyword and vector results by rank, is the reference.

**Access.** The route runs as `ctx.viewer` and uses the existing `projectAccess` check, so a consultant sees only projects they belong to. Transcripts stay in team-only kinds. Claude, through the connector, sees the same as the person.

---

## 12. UI and overlay architecture

**One page, three hosts.** Build the copilot as one compact route in the existing app, about 360 px wide (for example `#/copilot/<session>?compact`). It runs in three places:
1. **Delivery Studio on the web:** the Workshop room shows it beside the question list (today's screen).
2. **Desktop shell:** an always-on-top window that loads the same URL with Facilio sign-on. The shell adds only audio capture, shortcuts and window behaviour.
3. **Teams side panel (later):** the same URL inside a Teams app package, fed by Work IQ or the desktop capture. Whether facilio.work pages may be shown inside Teams is not checked [?].

**Wireframe:** compact and one column, with one solid button and statuses shown as a dot and a word, per the house rules.

```
┌ Copilot · Acme CMMS · Session 3: Work Orders ─ ● Listening  ⏸ ┐
│ Consent recorded 10:02 · Facilio mic + meeting audio            │
├ Ask next ───────────────────────────────────────────────────────┤
│ • Which priorities need a second approver?   why: Q-17 open     │
│ • Who approves when the manager is away?     why: gap in R-8    │
├ Heard (needs your review) ──────────────────────────────────────┤
│ ○ Candidate requirement · Work Orders                           │
│   "different approval levels depending on priority"  [10:14]    │
│   Matches R-8 (approval) · scope: unclear  ⟶ Keep · Dismiss     │
│ ○ Action · Customer · "send the priority matrix by Friday"      │
├ Checklist 7 of 15 answered ─────────────────────────────────────┤
│ ● Q-12 answered · ○ Q-17 open · ◐ Q-20 possibly answered        │
├ Transcript (collapsed, last 3 lines) ───────────────────────────┤
└ [ Review and save ] ────────────────────────────────── Stop ─────┘
```

- "Keep" only marks an item. Nothing is written into requirements until **Review and save** (section 13).
- The transcript is collapsed by default, so the panel stays small.
- The "Listening" state is always visible.

**Data flow without websockets.**
- The transcript lives in the page. The page calls the analysis route and gets the suggestions back in the response.
- This avoids `ctx.broadcast`, which sends to **every** open socket on the app rather than one user. Anything sent through it must therefore carry no content, as Studio's notifications already do.
- It also stays out of the app's realtime budget.

```mermaid
sequenceDiagram
  participant M as Mic + meeting audio (consultant PC)
  participant P as Copilot page (browser or desktop shell)
  participant S as Delivery Studio server function
  participant T as STT vendor (Deepgram / Azure)
  participant L as Claude (Haiku live, Sonnet after)
  P->>S: start session (project, session, consent)
  S->>T: mint short-lived STT token (owner's key via ctx.fetch)
  S-->>P: token + context pack id
  M->>P: two audio channels
  P->>T: stream audio (websocket, token)
  T-->>P: interim + final text, speaker labels
  P->>S: analyse(last turns, segment ids)  [every turn / 20-30 s]
  S->>L: cached context pack + transcript window
  L-->>S: findings + follow-ups (JSON, cited)
  S-->>P: validated findings (uncited ones dropped)
  P->>S: Review and save (person-selected items)
  S->>S: write drafts, rs_findings, audit, transcript chunks
```

**Note on `ctx.fetch`:** a platform credential marked read-only allows only GET. Deepgram's token grant is a POST, so its credential must not be marked read-only. facilio.work forces read-only only on *Microsoft* credentials.

---

## 13. How the copilot understands implementation work (and avoids inventing requirements)

**Worked example:** the customer says, "We want different approval levels depending on the work order priority."

| Step | What happens | Where |
|---|---|---|
| 1 | Instant layer: picks up "approval" and "priority" and the module Work Orders | `liveAsk` |
| 2 | AI layer: a `candidate_requirement` in Work Orders, citing segments c-0142 and c-0143 | analyse route |
| 3 | Match: existing R-8 "Work order approval" (single level) is found, so the item is labelled **change to existing**, not new | context pack |
| 4 | Questions: Q-17 "Which work orders need approval?" is marked *possibly answered*. Follow-ups: which priorities, how many levels, who approves at each, what happens on rejection or absence | context pack + model |
| 5 | Scope: the contract lists "standard approval workflow", so multi-level approval is **unclear**. It is flagged for the consultant; the model never declares it out of scope | `planner` scope |
| 6 | Confirmation: the item stays a **Statement** until the customer agrees to a restated version ("So P1 and P2 need two approvers, the rest one?" "Yes"). The model may then mark it *customer agreed (possible)*, citing the answer segment | model + segments |
| 7 | Missing details are listed on the item | model |
| 8 | The consultant clicks Keep, and at the end, Review and save | person |
| 9 | Saved as a **Draft** change to R-8 with module, quote, speaker channel, time and segment IDs. The `rs_findings` item is marked `confirmed` by the person, and an audit entry is written | existing draft and findings model |
| 10 | Available to the BRD draft as a reviewed requirement, with its source quote | BRD path |

**Status vocabulary.** The model may only propose; the consultant sets the final status.
- **Statement:** something that was said.
- **Candidate requirement:** a statement shaped like a requirement.
- **Confirmed requirement:** set only by the consultant, after the customer agreed.
- **Suggestion:** from the copilot; never saved as the customer's words.
- **Unanswered question.**
- **Decision:** needs who decided, taken from the cited segment.
- **Assumption.**
- **Out-of-scope request:** shown as "unclear" until the consultant marks it.
- **Action item:** with owner side (Facilio or customer) and a due date if one was said.

**Guards:**
- A finding without a citation is dropped.
- A quote must appear word for word in the cited segment; the server checks this.
- Confidence is "possible" or "likely", never "certain", as `liveAsk` does today.
- Nothing is written into requirements, decisions or the BRD without a person's click.
- A per-meeting switch turns AI suggestions off and keeps only the transcript.

---

## 14. Permissions and security requirements

**Consent and transparency** (required before any pilot; needs legal review)
- **Before listening,** the consultant ticks "Participants informed" for each meeting.
- The copilot then posts or reads a short notice ("Facilio is taking notes with an AI assistant; say if you prefer not"). It records who, when and which project in the audit trail.
- **A visible "Listening" indicator.** The window is never hidden from screen share.
- **Stop at any time.** If a customer opts out, capture stops and that meeting's transcript is deleted.
- **The Teams banner:**
  - The Teams recording and transcription banner appears only when Teams itself transcribes [V].
  - Our own capture does **not** trigger it [I], so our notice must do that job.
- **Legal background** (summary, not advice):
  - several US states require every party's consent (for example California Penal Code 632);
  - GDPR needs a lawful basis (consent or legitimate interest, Art. 6);
  - India's DPDP Act needs notice and consent (sections 5-6; most obligations start about May 2027);
  - the UAE PDPL defaults to consent.

  Sources are listed under Sources.
- **The customer's contract or DPA** should name the copilot and the speech-to-text and AI subprocessors.

**Data handling**
- **No audio is stored**, only transcript text.
- **Transcripts** are team-only, scoped to the project, and stored in chunks below the 128 KB value limit.
- **Retention:** Delivery Studio has **no scheduler**, so automatic deletion needs either a sweep that runs alongside normal requests (as Studio's "daily" runs work today) or an admin action [V `privacy-and-retention.md:22`].
- **Transport:** audio goes from the browser to the vendor over TLS with a short-lived token. The key stays inside the app owner's credential.
- **Vendors:**
  - Speech-to-text: Deepgram with `mip_opt_out=true`, or Azure, which keeps audio in memory only.
  - AI: the Anthropic API. Studio does not log prompts or answers today.
- **Region:** the vendor region must be agreed for each customer. Deepgram's region options were not checked [?]; Azure lets you choose the region.
- **Audit:** consent, start and stop, each saved item, and each deletion.

**Microsoft permissions, needed only for the later paths**
- **After the meeting:**
  - The Teams admin turns on Graph transcript access and speaker attribution.
  - The Claude connector's existing delegated scope covers the read.
- **Work IQ:**
  - an Entra app with delegated `WorkIQAgent.Ask` and admin consent;
  - the Work IQ service principal and a Copilot Credits billing plan;
  - Teams "WorkIQ access" and "Allow AI in all meetings";
  - a Work IQ MCP policy.

  It also needs **a new per-user Microsoft sign-in in the browser**, which the existing integration does not have and which needs approval.
- **Media bot:** not recommended, so none are listed.

---

## 15. Infrastructure and cost estimates [E]

**What runs where**

| Part | Recommended MVP | New infrastructure? |
|---|---|---|
| Audio capture | A browser page (later the desktop shell) on the consultant's computer | None for the browser; a signed installer for the desktop |
| Streaming speech-to-text | Deepgram (or Azure Speech) | A vendor account and key, granted to the app as an owner credential |
| AI | The Anthropic API (the existing key path in `_ai.mjs`) | None |
| Real-time messaging | None: the page calls the server and reads the response | None |
| Storage | Transcript chunks in `ctx.db` (about 60 KB of text per meeting-hour [E]); no audio | None |
| Sign-in | Facilio sign-on (facilio.work) | None for the browser; the desktop shell uses the same sign-on [?] |
| Background work | Post-meeting consolidation through the existing Claude job queue, or an on-demand route | None |
| Monitoring | `app_logs`, the audit trail, and a copilot usage counter | None |
| Meeting bot (optional, later) | Recall.ai | A vendor account and a DPA |

**Assumptions per meeting-hour:**
- two speech-to-text streams (mic and meeting), with speaker labelling on the meeting stream only;
- one Haiku 5.5 analysis every 30 s (120 calls an hour), each with about 5K cached tokens, 1K new tokens, about 1K cache-write tokens and 300 output tokens;
- one Sonnet 5.5 consolidation per meeting-hour (60K tokens in, 3K out);
- list prices on 30 Nov 2026, in USD, before tax and volume discounts.

| Line | Per meeting-hour |
|---|---|
| Deepgram Nova-3: 2 × $0.288 + $0.12 speaker labelling | **$0.70** |
| Haiku 5.5 live: about 120 × $0.0004 | **$0.05** |
| Sonnet 5.5 after the meeting: about $0.12 in + $0.03 out | **$0.15** |
| Hosting, storage, messaging (inside the existing facilio.work app) | $0 extra to us; any internal platform charge unknown [?] |
| **Recommended stack total** | **about $0.90** |
| Variant: Sonnet for the live layer instead of Haiku (about $0.80 to $1.00 more) | about $1.70 |
| Variant: Azure Speech (2 × $1.00 + $0.30) | about $2.50 |
| Variant: Recall.ai bot $0.50 + transcription $0.15 (one mixed stream) | about $0.85 |

**Monthly scenarios.** Assumes 15 copilot meeting-hours per consultant per month; the 500-hour case is taken as given.

| Scenario | Meeting-hours | Recommended ($0.90/h) | Sonnet live ($1.70/h) | Azure speech-to-text ($2.50/h) |
|---|---|---|---|---|
| 10 consultants | 150 | ~$135 | ~$255 | ~$375 |
| 500 meeting-hours | 500 | ~$450 | ~$850 | ~$1,250 |
| 50 consultants | 750 | ~$675 | ~$1,275 | ~$1,875 |
| 100 consultants | 1,500 | ~$1,350 | ~$2,550 | ~$3,750 |

**Fixed and one-off items (prices not checked [?]):**
- a Windows code-signing certificate for the desktop shell;
- any Deepgram or Azure minimum plan (Deepgram's page shows no minimum for pay-as-you-go [?]);
- the Copilot Credits rate for Work IQ;
- a Microsoft 365 Copilot licence, only if the AI insights API is wanted.

**Meeting-platform licences:** none for desktop or browser capture. The standard Teams licence covers transcription for the after-meeting path.

**Against the "no extra cost" wish** (earlier review): the browser companion adds **no hosting**, only usage-priced speech-to-text and AI. The only path with no new cost is after-meeting only: Teams transcripts through Claude, or Clari.

---

## 16. Technical risks and limitations

| Risk | Effect | Mitigation |
|---|---|---|
| Browser system-audio sharing behaves differently on Facilio laptops or with Teams desktop [?] | The MVP cannot hear the customer | Proof of concept in week 1; fall back to the desktop shell, or Teams on the web (tab audio) |
| facilio.work's content policy blocks a websocket from the page to the speech-to-text vendor [?] | Streaming from the browser is impossible | Proof of concept in week 1; fall back to streaming from the desktop shell, or a vendor that accepts the token in the websocket URL |
| Echo when the consultant uses speakers | The customer's words also appear as "Facilio" | Headset guidance; the browser's `echoCancellation`; in the desktop shell, AEC3 against the system sound (the NexQ and Raven pattern) |
| Several customer voices on one channel | Speakers show as "Customer 1/2" | Speaker labelling on the customer channel; the consultant can rename speakers; Work IQ or the Teams transcript gives real names after the meeting |
| The model invents or over-confirms | Bad requirements | The citation guard; a person confirms every item; "possible/likely" only; drafts only |
| The 25 s server limit and per-person AI limits | Analysis fails in long meetings | A separate `copilot` limit; short windows; cached context |
| `ctx.db` limit of 128 KB per value; existing transcript caps (120K characters, 60 per project) | Long meetings do not fit | Store transcripts in chunks per meeting |
| Consent mistakes, or a customer forbids AI notes | Legal and trust risk | The consent step, notice text, deletion on opt-out; legal sign-off before the pilot |
| Work IQ changes during preview, or stays usable only in Facilio's tenant | The Teams-native path is unavailable | It is not on the critical path |
| IT blocks the desktop install | No desktop shell | The browser companion still works |
| Regional languages (AssemblyAI cannot stream Tamil) | Poor transcripts | Deepgram or Azure; choose the language per meeting |

---

## 17. Recommended architecture

```mermaid
flowchart TB
  subgraph PC["Consultant's PC"]
    MIC[Microphone channel = Facilio]
    SYS[Meeting audio channel = customer<br/>browser share or desktop loopback]
    UI["Copilot page (one web UI)<br/>in Studio, desktop shell, later Teams panel"]
  end
  STT[(Streaming STT<br/>Deepgram / Azure)]
  subgraph FW["facilio.work: Delivery Studio app"]
    TOK[token route<br/>ctx.fetch owner key]
    AN[analyse route<br/>context pack + Claude]
    SAVE[review & save route<br/>drafts, rs_findings, audit]
    DB[(ctx.db: project, scope,<br/>questions, requirements,<br/>transcript chunks)]
  end
  CL[Claude API<br/>Haiku live / Sonnet after]
  POST["After the meeting:<br/>Teams transcript (Claude M365 connector)<br/>or Clari, then reconcile"]
  MIC --> UI
  SYS --> UI
  UI -- audio, short-lived token --> STT
  STT -- text --> UI
  UI --> TOK
  UI --> AN --> CL
  AN --> DB
  UI --> SAVE --> DB
  POST --> SAVE
```

**Answers to the five recommendation questions**
1. **Best MVP:** the browser companion in the Workshop room (Option C without an install), using Deepgram and Haiku.
2. **Best long-term:**
   - the same page in a Windows desktop shell, with system-sound capture, echo cancellation and an always-on-top window;
   - Teams or Clari transcripts after the meeting as the record of truth;
   - Work IQ for Facilio-hosted Teams meetings once it is GA and priced.
3. **If Microsoft permissions are unavailable:** the browser or desktop capture needs none. Add Recall.ai only for meetings where no Facilio consultant runs the companion.
4. **Least additional infrastructure:** the browser companion, with no server and no install. For no new cost at all, use only the after-meeting path, through the existing Claude connector or Clari.
5. **Best cross-platform potential:** desktop or browser capture covers Teams, Zoom, Meet and Webex, Windows first and macOS later. A commercial bot is the alternative when no consultant's computer is in the call.

---

## 18. MVP implementation roadmap (adjusted to the findings)

| Phase | Scope | Done when |
|---|---|---|
| **0. Proofs (1 to 2 weeks)** | (a) On a Facilio laptop, a browser page captures the mic and Teams desktop audio through screen-share system audio, and streams both to Deepgram with a temporary token. (b) Check that facilio.work allows that websocket. (c) In a test, the Facilio Teams admin turns on Graph transcript access and speaker attribution, and Claude's M365 connector reads one transcript. (d) Legal drafts the consent notice. | Two-channel live text on screen in under 2 s; one Teams transcript read through Claude; notice text approved |
| **1. Live transcript in Studio** | Replace the browser speech recognition in the Workshop room with two-channel streaming; consent step and audit; transcript stored in chunks; stop and delete | A real internal meeting is transcribed, stored, and deleted on request |
| **2. Live copilot** | Context pack; analyse route with Haiku; follow-up questions; checklist states; a separate AI limit | Suggestions within a median of 10 s in an internal mock workshop |
| **3. Delivery Studio intelligence** | Finding kinds, the citation guard, matching to requirements and questions, scope flags, decisions and actions | Across 20 seeded statements: no uncited finding, and nothing saved without a click |
| **4. Project integration** | Review and save into drafts and `rs_findings`; Sonnet consolidation after the meeting; reconcile with the Teams or Clari transcript; minutes; BRD input; connector tools and the Claude hand-off prompt updated (project rule) | A pilot project's session produces reviewed requirements that appear in the BRD draft |
| **5. Desktop and multi-platform** | An Electron shell that loads the same page; system-sound capture and echo cancellation; shortcuts; meeting detection; a signed installer. Later: macOS, Work IQ, the Teams panel, optional Recall.ai | An IT-approved installer on pilot laptops; Zoom and Meet tested |

Each phase updates the Claude side in the same change, as the project rules require: connector tools, hand-off prompts, skills text and the Team Guide.

---

## 19. Azure and Microsoft resources and tenant permissions (only if the Microsoft paths are chosen)

| Purpose | Resource or setting | Who |
|---|---|---|
| Transcripts after the meeting (recommended) | Teams admin center > Meetings > Meeting settings > Transcript API access: Microsoft Graph access **On** and Include speaker attribution **On** (`Set-CsTeamsMeetingConfiguration -EnableGraphTranscriptAccess`, `-EnableAttributedTranscripts`). The meeting policy must allow transcription. | Teams admin |
| Server-side transcripts after the meeting (optional, instead of Claude) | An Entra app with application permission `OnlineMeetingTranscript.Read.All`, admin consent, and `New-CsApplicationAccessPolicy`; a Graph change-notification subscription with an encryption certificate; a webhook URL | Global admin, Teams admin |
| Work IQ live transcript (later) | The Work IQ service principal; a Copilot Credits billing plan with an Azure subscription; an Entra app with delegated `WorkIQAgent.Ask` and admin consent; "WorkIQ access" On (`-EnableWorkIQTranscriptAccess`); "Allow AI in all meetings"; a Work IQ MCP policy | Global admin, Teams admin, finance |
| Azure Speech (if chosen over Deepgram) | An Azure AI Speech resource in the chosen region | Azure subscription owner |
| Teams side panel (later) | A Teams app package, admin approval in the Teams app policy, Entra sign-in for the tab | Teams admin |
| Media bot | Not recommended | n/a |

---

## 20. Third-party accounts, subscriptions and services

| Service | Needed for | Status |
|---|---|---|
| Deepgram (or Azure AI Speech) | Streaming speech-to-text | New account, pay as you go; sign a DPA; set `mip_opt_out` |
| Anthropic API | Live and after-meeting analysis | Existing path (the owner secret `anthropic_api_key`); confirm the budget |
| Windows code-signing certificate | Desktop shell (phase 5) | New |
| Recall.ai | Optional bot or desktop SDK | Only if chosen; sign a DPA |
| Read.ai | Not needed | Comparison only |

---

## 21. Existing components we can reuse

- **Workshop room:** the live screen, `liveAsk`, "Analyse the call" and "Summarise" (`src/workshoplive.js`, `_sessionquestions.mjs`, `_qbankapi.mjs`).
- **Questions:** discovery questions with reasons and sources (`prepareQuestions`), and the question bank (`rs_questions`).
- **Proposals and drafts:** the proposal model with quote, speaker and status (`rs_findings`), and the draft requirement, decision, action and question shapes (`workshoplogic.js`).
- **Transcripts and minutes:** the transcript parser for Teams VTT and Clari files (`transcriptparse.js`), and the minutes pipeline (`save_minutes`, `/ai/mom`).
- **AI:** the adapter with limits and a circuit breaker (`_ai.mjs`), and the Anthropic key path.
- **Access:** project roles and isolation (`projectAccess`), team-only kinds, and the audit trail.
- **Claude:**
  - the Claude connector tools;
  - the job queue;
  - Claude's M365 connector, which already holds the transcript scope.
- **Notifications:** the bell and Otto, for "summary ready".

## 22. Capabilities we need to develop

- Two-channel audio capture in the page (later the desktop shell), with echo handling.
- A speech-to-text token route and a browser streaming client; channel labels for each speaker; speaker labelling on the customer channel.
- Transcripts stored in chunks per meeting, with retention and deletion; a consent record and notice.
- The project context pack and module switching; the analyse route, with citation checks and its own AI limit.
- The compact copilot view; Review and save; reconciliation with the Teams or Clari transcript after the meeting.
- Connector tools and Claude hand-off prompts for copilot meetings (project rule).
- The desktop shell (phase 5): Electron, system-sound capture, echo cancellation, shortcuts, meeting detection, a signed installer and updates.

---

## 23. Open-source reference repositories

All six were cloned read-only and read. Nothing was run or copied.

| Repo | Licence; activity | What it is | Audio capture | Speech-to-text | Speakers | Note |
|---|---|---|---|---|---|---|
| **NexQ** (naxhq/NexQ) | MIT; active (26 Nov 2026); about 1,950 Rust tests | Desktop copilot built with Tauri 2 and React; the backend is all Rust | Windows WASAPI loopback plus mic (cpal); macOS Core Audio process tap; a capture supervisor | Streaming Deepgram, Azure or local ONNX; batch Whisper | Channel split You/Them; Deepgram speaker labelling on "Them" only | Best echo cancellation (WebRTC AEC3 in pure Rust); fences transcript text in prompts; hybrid search in SQLite. **Avoid:** its stealth mode, and keys returned to the page code |
| **Vexa** (IbbyKun fork of Vexa-ai/vexa) | Apache-2.0; the fork is stale (Jul 2026), upstream is active | Self-hosted bot platform: Playwright browser bots, FastAPI, Postgres, Redis, MinIO | The bot taps each participant's WebRTC track inside the meeting page | Self-hosted faster-whisper, in windows | Per participant in Meet; in Teams and Zoom from the active-speaker cue on the page, plus optional pyannote | Use upstream, not the fork. Heavy hosting (see the earlier review) |
| **Onscreenly** | GPL-3.0; small, single author | Electron interview helper | `getDisplayMedia` loopback plus mic | Streaming OpenAI Realtime or Deepgram | Channel split only | **Covert by design:** hidden from screen share by default, with prompts for cheating in interviews. Study only; GPL |
| **AI Meeting Coach** | **No licence** (all rights reserved); abandoned | PySide6 single-process demo | `soundcard` loopback plus mic | Local faster-whisper, batch | Channel split only | The clearest small loop; no echo cancellation; cannot be reused |
| **Project Raven** | MIT, open-core; active (15 Nov 2026) | Electron and React, with native audio in Swift (macOS) and Rust (Windows) | ScreenCaptureKit; WASAPI loopback | Streaming Deepgram Nova-3 over two websockets; AssemblyAI as the alternative | Channel split You/Them (speaker labelling deliberately off) | Strong echo cancellation (GStreamer WebRTC plus a residual echo gate) and tests. **Avoid:** "stealth mode", telemetry on by default, the plaintext key fallback |
| **MeetMind** | GPL-3.0; active | Electron recorder that writes notes after the meeting | `getDisplayMedia` loopback handler (no native module) plus mic, mixed into one stream | Batch (AssemblyAI, Google, Sarvam, Groq) | The provider labels speakers in the mixed file | Best meeting detection (Windows mic consent store plus window titles); not real time; keys exposed to the page code; GPL |

**Strongest reference per capability**

| Capability | Strongest | Runner-up |
|---|---|---|
| Capturing both mic and meeting audio | NexQ (Rust, Windows and macOS) | Raven (native helpers); MeetMind and Onscreenly for the Electron recipe with no native module |
| Echo cancellation | NexQ (AEC3, handles clock drift) | Raven (AEC3 plus a residual echo gate) |
| Separating speakers | Channel split (NexQ, Raven), plus speaker labelling on the customer channel only (NexQ) | Vexa's per-participant tracks (bot model) |
| Streaming speech-to-text | Raven, NexQ (Deepgram websockets, one per channel) | Onscreenly |
| Swapping providers | NexQ (one interface for all speech-to-text providers), MeetMind (provider registry) | Vexa (pluggable LLM providers) |
| Prompt management and safety | NexQ (templates, fenced transcript text, test harness) | Raven (modes) |
| Context retrieval | NexQ (keyword plus vector search merged by rank, with tests that workspaces stay separate) | Raven (SQLite plus local embeddings) |
| Floating overlay | Raven, NexQ (always on top), **without** their stealth mode | MeetMind (a visible status pill that is shown and hidden reliably) |
| Meeting detection | MeetMind (mic consent store, no native add-on) | NexQ (Windows audio sessions) |
| Transcript storage and history | NexQ (SQLite migrations, integrity checks) | Vexa (Postgres with fixed data contracts) |
| Secrets | Onscreenly (Electron safeStorage; keys never reach the page code) | None is fully clean; our design uses short-lived tokens |
| Bot-based capture | Vexa (upstream) | n/a |

**How the references capture both sides** (the brief's first question)
- The microphone alone hears only the consultant, when the consultant wears headphones.
- Every desktop reference opens a **second stream from the system output** and keeps the two **as separate channels**. On Windows that is WASAPI loopback; on macOS, ScreenCaptureKit or a Core Audio tap.
- With speakers instead of headphones, the mic also hears the customer. NexQ and Raven then run echo cancellation, using the system sound as the reference.

**How they separate speakers** (the brief's second question)
- First by channel: "You" is the mic, "Them" is the system sound.
- Then speaker labelling, only on the "Them" channel (NexQ, through Deepgram), because several customer voices share it.
- Real names come only from a bot (Vexa reads each participant's track and the active-speaker cue) or from the platform's transcript after the meeting.

**Reuse:** these are references only.
- MIT and Apache code could be adapted with attribution, after a separate review.
- GPL code (Onscreenly, MeetMind) and unlicensed code (AI Meeting Coach) must not be copied into Delivery Studio.

---

## 24. Decisions requiring business or administrator approval

1. **Go or no-go on live capture** of customer meetings from consultants' computers, and the **consent wording and process** (legal).
2. **Speech-to-text vendor and region:** Deepgram (cheaper) or Azure Speech (Microsoft cloud, chosen region). Sign the DPA.
3. **Budget:** about $0.90 per meeting-hour [E]. Who pays, and whether moving the live layer to Sonnet is allowed.
4. **Teams admin:** turn on Graph transcript access and speaker attribution. This is needed even for Claude's existing after-meeting read.
5. **Desktop app (phase 5):** IT approval to install it, a code-signing certificate, and an update channel.
6. **Customer contracts:** add the copilot and its subprocessors to the DPA or SOW, and allow each customer to opt out.
7. **Retention:** how long transcripts are kept, and who may delete them.
8. **Later:**
   - Whether to enable Work IQ. It needs Copilot Credits, three tenant settings, and a new per-user Microsoft sign-in in the browser.
   - Whether to add a Recall.ai bot.

---

## Proof-of-concept questions that remain open

| Question | How to settle it safely |
|---|---|
| Does Chrome or Edge screen-share system audio capture Teams desktop audio on a Facilio laptop? | A test page on facilio.run or localhost, with an internal test call and no customer |
| Does facilio.work allow a page websocket to `api.deepgram.com`? | The same test page, deployed to a draft facilio.work app that only the owner can open |
| Can Claude's M365 connector read a Teams transcript once Graph access is on? | An internal test meeting with transcription, read through `meeting-transcript:///` |
| How well are speakers labelled on the customer channel with 3 to 5 voices? | A recorded internal mock workshop with consenting colleagues |
| Does Work IQ work on customer-hosted meetings, and what does it cost per hour? | A two-tenant sandbox with a capped Copilot Credits budget |
| Can facilio.work pages run inside a Teams side panel? | A sideloaded test app in a developer tenant |

---

## Sources

**Microsoft** (checked 30 Nov 2026)
- TeamsJS meeting module: https://learn.microsoft.com/en-us/javascript/api/@microsoft/teams-js/meeting?view=msteams-client-js-latest
- Meeting app APIs: https://learn.microsoft.com/en-us/microsoftteams/platform/apps-in-teams-meetings/meeting-apps-apis
- Live streaming policy: https://learn.microsoft.com/en-us/microsoftteams/stream-teams-meetings
- Work IQ real-time transcripts: https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/work-iq/real-time-transcripts
- Enable Work IQ: https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/work-iq/enable-work-iq
- Work IQ API overview (billing): https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/work-iq/api-overview
- Transcript API access settings: https://learn.microsoft.com/en-us/microsoftteams/meeting-transcript-api-access
- Meeting AI insights: https://learn.microsoft.com/en-us/microsoftteams/platform/graph-api/meeting-transcripts/meeting-insights
- Transcripts overview (not metered): https://learn.microsoft.com/en-us/microsoftteams/platform/graph-api/meeting-transcripts/overview-transcripts
- callTranscript: https://learn.microsoft.com/en-us/graph/api/calltranscript-get?view=graph-rest-1.0
- getAllTranscripts: https://learn.microsoft.com/en-us/graph/api/onlinemeeting-getalltranscripts?view=graph-rest-1.0
- Change notifications: https://learn.microsoft.com/en-us/graph/teams-changenotifications-callrecording-and-calltranscript
- Application access policy: https://learn.microsoft.com/en-us/graph/cloud-communication-online-meeting-application-access-policy
- Real-time media concepts: https://learn.microsoft.com/en-us/microsoftteams/platform/bots/calls-and-meetings/real-time-media-concepts
- Media bot requirements: https://learn.microsoft.com/en-us/microsoftteams/platform/bots/calls-and-meetings/requirements-considerations-application-hosted-media-bots
- Registering a calling bot: https://learn.microsoft.com/en-us/microsoftteams/platform/bots/calls-and-meetings/registering-calling-bot
- updateRecordingStatus: https://learn.microsoft.com/en-us/graph/api/call-updaterecordingstatus?view=graph-rest-1.0
- Compliance recording: https://learn.microsoft.com/en-us/microsoftteams/teams-recording-compliance
- Recording and transcription overview: https://learn.microsoft.com/en-us/microsoftteams/recording-transcription-overview
- Transcription and captions: https://learn.microsoft.com/en-us/microsoftteams/meeting-transcription-captions
- External bots in meetings: https://learn.microsoft.com/microsoftteams/manage-external-bots
- Recording consent: https://learn.microsoft.com/en-us/microsoftteams/participant-agreement-recording-transcription
- ACS Teams interop: https://learn.microsoft.com/en-us/azure/communication-services/concepts/interop/guest/overview
- WASAPI loopback: https://learn.microsoft.com/en-us/windows/win32/coreaudio/loopback-recording
- Process loopback: https://learn.microsoft.com/en-us/windows/win32/api/audioclientactivationparams/ne-audioclientactivationparams-audioclient_activation_type
- Azure Speech diarization: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/get-started-stt-diarization
- Azure Speech languages: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=stt
- Azure Speech data privacy: https://learn.microsoft.com/en-us/azure/ai-foundry/responsible-ai/speech-service/speech-to-text/data-privacy-security

**Vendors**
- Read.ai:
  - https://www.read.ai/pricing
  - https://read.ai/teams
  - https://read.ai/extension
  - https://www.read.ai/desktop
  - https://support.read.ai/hc/en-us/articles/33462537362579
  - https://support.read.ai/hc/en-us/articles/49381161088659
- Recall.ai:
  - https://www.recall.ai/pricing
  - https://docs.recall.ai/docs/microsoft-teams
- Meeting BaaS: https://www.meetingbaas.com/pricing
- Nylas: https://www.nylas.com/pricing/
- Skribby: https://skribby.io/pricing
- Deepgram:
  - https://deepgram.com/pricing
  - https://developers.deepgram.com/docs/diarization
  - https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program
- AssemblyAI:
  - https://www.assemblyai.com/pricing
  - https://www.assemblyai.com/docs/data-retention-and-model-training
- Azure pricing: https://prices.azure.com/api/retail/prices
- AWS Transcribe: https://aws.amazon.com/transcribe/pricing/
- OpenAI: https://developers.openai.com/api/docs/pricing
- Speechmatics: https://www.speechmatics.com/pricing
- ElevenLabs: https://elevenlabs.io/pricing/api
- Claude pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Electron:
  - https://www.electronjs.org/docs/latest/api/session
  - https://www.electronjs.org/docs/latest/api/browser-window
- Apple:
  - https://developer.apple.com/documentation/coreaudio/capturing-system-audio-with-core-audio-taps
  - https://developer.apple.com/documentation/screencapturekit/scstreamconfiguration/capturesaudio

**Legal background** (not legal advice)
- https://www.rcfp.org/reporters-recording-sections/summary
- https://gdpr-info.eu/art-6-gdpr/
- https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf
- https://u.ae/en/about-the-uae/digital-uae/data/data-protection-laws

**Open-source references**
- https://github.com/naxhq/NexQ
- https://github.com/IbbyKun/meeting-assistant (upstream: https://github.com/Vexa-ai/vexa)
- https://github.com/paypilotlabs/onscreenly
- https://github.com/wellaya/ai-meeting-coach
- https://github.com/Laxcorp-Research/project-raven
- https://github.com/aslahtp/meetmind

**This repository**
- Front end: `src/workshoplive.js`, `src/workshoplogic.js`, `src/transcriptparse.js`
- Server: `work/server/api.mjs`, `_ai.mjs`, `_sessionquestions.mjs`, `_qbankapi.mjs`, `_rsapi.mjs`, `_questionsapi.mjs`, `_notify.mjs`
- Docs:
  - `docs/integrations/CONNECTORS-2026-11-04.md`
  - `docs/integrations/teams-ai-notes-nav.md`
  - `docs/reference/privacy-and-retention.md`
  - `docs/reports/VEXA-REVIEW-2026-11-04.md`
- The facilio.work platform contract (`platform_docs`).

**Not checked**
- Google Chirp 3 price.
- Latency figures for Deepgram, Speechmatics and ElevenLabs.
- Deepgram data regions.
- The Work IQ price per hour.
- Read.ai's calendar scopes and SOC 2 report type.
- Attendee's licence.
- About 80% of `api.mjs`, line by line.
- Anything at run time: no capture, speech-to-text or Microsoft call was executed.
