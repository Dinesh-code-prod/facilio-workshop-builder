# Otto nudges for Jira work: plan (1 Dec 2026)

> **PARKED (user, 2 Dec 2026): not needed.** Otto helps only with what Delivery Studio itself does. The team's Jira issues are mostly unassigned, without due dates, and run on Kanban boards, so these nudges would rarely fire; Jira's own e-mails and Teams app cover Jira. Do not ask the Jira admin for the webhook. The code (`work/server/_jira.mjs`, the `jira` webhook in `work/work.json`) stays in place but does nothing without the `jira-webhook` secret and a Jira project key. Bring it back only if the user asks.

**Ask (user):** Tasks are switched off in Delivery Studio because the team works in Jira. Otto should still push Jira work to the right people, so the Studio stays the place the team hears from.

**Constraint:** calling the Jira API from the Studio needs a Jira API token or a paid service account, which the user does not want. So the Studio must **not pull from Jira**. Jira **pushes** to the Studio instead.

**Status:** plan only. Nothing is built. Facts marked *check* need a Jira admin to confirm on Facilio's Jira plan.

## What the platform already gives us

From the facilio.work platform docs:
- **Webhooks:** an app declares them in `work.json`, and each gets its own address, `https://hooks.facilio.work/h/<id>`.
  - The platform checks the signature before our code runs.
  - HMAC strategies work while the app is still in review: up to 10 a minute and 200 a day.
  - A plain shared token in a header (`plaintext_token`) works only once the app is approved.
- **Otto:** `ctx.teams.send({ to, title, text, facts, actions })` sends a private Teams message to anyone who can open the app. It respects each person's mute settings. The Studio already sends through it (`notify()` and `teamsTo`).
- **Storage:** `ctx.db` keeps what Jira sent, so the daily sweep can nudge on due dates without asking Jira again.

## Three ways, cheapest first

| | How | Build in the Studio | Cost | Limits |
|---|---|---|---|---|
| **A. Jira's own Teams app** | Install "Jira Cloud for Microsoft Teams". Jira itself messages each assignee in Teams. | None | Free app (*check* the admin policy) | Separate from Otto. No link to the project plan, and no single daily view. |
| **B. Jira webhook → Studio → Otto** (recommended) | A Jira admin adds one system webhook (JQL filter `project in (...)`, events created, assigned, updated, resolved) with a secret. The Studio stores each issue and Otto tells the assignee. The daily sweep sends due-soon and overdue Jira items next to the plan milestones. | One webhook function, a small store, a mapping in Project Settings and a few lines in the sweep | No API token. Webhooks do not count toward Jira automation limits (*check*). | Needs a Jira admin once. Jira may hide e-mail addresses, so people are matched by Jira account. |
| **C. Jira Automation → Studio → Otto** | A project admin adds a rule ("issue assigned" or "scheduled: due in 2 days") with the action "Send web request" and a token header. | Same as B | Each run counts toward the plan's monthly automation limit (*check* the number) | The token header works only after the app is approved. No HMAC signature from automation. |

**Recommendation:** **B**. It needs no token and no running cost, keeps one Otto voice, and puts Jira work and the plan timeline in the same morning message. Use **A** in the meantime if people want Jira pings in Teams this week.

## B in detail (if approved)

1. **`work.json`:** add a webhook named `jira`, function `hook_jira`, and a secret `jira-webhook` (a plain secret at secrets.facilio.work, granted to the app).
   - Verify with `hmac_sha256` on the header Jira sends with its secret (*check* the header name, e.g. `x-hub-signature`).
   - Dedupe on the delivery id header.
2. **`server/hook_jira.mjs`:** read the issue key, summary, status, assignee (account id, display name, e-mail if Jira shares it), due date, project key and link.
   - Save the issue in `jira.<studio project id>` (keyed by issue key; the newest `updated` wins, because order is not guaranteed).
   - On a new assignment, Otto tells the assignee once, privately, with a link to the issue.
3. **Who is who:** Project Settings > Team gets a "Jira project key" field and a small table that maps Jira accounts to team members. It is filled in automatically when Jira sends an e-mail, or from `ctx.people.search` on the display name, and confirmed by the project owner. Nobody outside the project team gets a message.
4. **Daily sweep (`api.mjs`):** next to the plan milestones (`milestoneEvents`), one line per person: "3 Jira items due this week, 1 overdue", each with its link. Same limits as now: own settings, at most 5 a day, mute respected.
5. **Claude side:** a read-only connector action, e.g. `get_records` kind `jira`, so Claude and Otto can answer "what Jira work is late on Al Moallam?". Update the skills text and the Team Guide.
6. **Tests:** a signed sample payload goes through `send_test_webhook`. Unit tests cover parsing, mapping, the once-only assignment message and the digest line.

## Not decided
- Whether customers' Jira (if any) is in scope. This plan assumes Facilio's own Jira only.
- Whether Jira comments should reach Otto. Default: no, too noisy.
