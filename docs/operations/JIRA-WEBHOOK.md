# Jira webhook: one-time setup

> **PARKED (user, 2 Dec 2026): do not set this up.** Otto helps only with what Delivery Studio itself does. Reasons and status: `docs/plans/OTTO-JIRA-NUDGES-PLAN-2026-12-01.md`.

Jira pushes issue updates to Delivery Studio. The Studio never calls Jira and needs no Jira API token. Otto then tells each assignee in Teams about new assignments and, each morning, lists their Jira issues due within 3 days or overdue.

Code: `work/server/_jira.mjs`. The webhook is declared in `work/work.json` (`webhooks`, name `jira`). Test: `tests/jira_hook.mjs`. Plan: `docs/plans/OTTO-JIRA-NUDGES-PLAN-2026-12-01.md`.

## 1. App owner (once)
1. At secrets.facilio.work, create a **plain** secret named `jira-webhook`. Its value is a long random string (for example 40 characters from a password generator). Grant it to the app `facilio-delivery-studio`.
2. Deploy the Studio (`/deploy`). `get_app` then lists the webhook address under `webhooks`: `https://hooks.facilio.work/h/<id>`. The id stays the same on later deploys.
3. Give the address and the secret value to the Jira admin, over a private channel.

## 2. Jira admin (once, for all projects)
In Jira: Settings > System > WebHooks > Create a WebHook.
- **URL:** the webhook address from step 1.
- **Secret:** the same string as `jira-webhook`. Jira then signs every delivery (header `X-Hub-Signature: sha256=…`), and the platform refuses anything unsigned or wrongly signed.
- **Events:** Issue created, Issue updated, Issue deleted.
- **JQL** (optional): `project in (ALM, …)` to send only the projects that use the Studio. Issues of Jira projects not linked to a Studio project are ignored anyway.

## 3. Each project (the project team)
Project Settings > Team > Jira:
1. Type the **Jira project key** (for example `ALM`) and press Save. One Studio project per Jira key.
2. After the first updates arrive, **Who is who** lists the people Jira assigned issues to. Pick the team member each one is, then Save. People are matched automatically when Jira sends their e-mail or their name matches a team member exactly.

## Check that it works
- Change an issue in Jira. Project Settings > Team > Jira should show "1 issue received".
- Or run `send_test_webhook` (facilio.work connector) with a sample `jira:issue_updated` body. `webhook_deliveries` shows each delivery and its error, and replays one after a fix.
- Otto messages need the Teams switch (plain secret `teams_notify` on) and respect each person's notification settings and mutes.

## Limits
- Until the app is approved: 10 deliveries a minute and 200 a day. After approval: 5,000 a day.
- Jira may hide e-mail addresses (a privacy setting), so the Who is who table is the reliable match.
- Comments, attachments and work logs are not sent to Otto.
