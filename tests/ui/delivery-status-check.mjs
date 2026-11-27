// Delivery status from the admin screen (user, 27 Nov 2026: "project delivery status can go to the admin screen"): Admin > a project's Project insights
// drawer has Delivery status, which opens the status form (Active, On hold, Completed, Cancelled ... with a reason) and saves it on the project.
// Before this, only the old Command center drawer set it and nothing opened that drawer. Usage: PW_CHANNEL=msedge node tests/ui/delivery-status-check.mjs [baseUrl]
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:4173';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  (' + String(d).slice(0, 200) + ')' : '')); };
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached' });
const pid = await p.evaluate(async () => (await (await fetch('/api/fn/api/projects', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Delivery status check ' + Date.now().toString(36), customer: 'Acme' }) })).json()).project.id);
await p.evaluate(() => window.FWBViews.ACT.openAdmin()); await p.waitForSelector('.adm-nav', { timeout: 20000 }); await p.waitForTimeout(1500);
await p.evaluate(id => window.FWBViews.ACT.admDetail({ getAttribute: () => id }), pid); await p.waitForSelector('#drawer [data-act="admDelivery"]', { timeout: 15000 }).catch(() => { });
check('the Project insights drawer has a Delivery status button', await p.locator('#drawer [data-act="admDelivery"]').count() === 1);
await p.click('#drawer [data-act="admDelivery"]'); await p.waitForSelector('#cmd_ds', { timeout: 15000 }).catch(() => { });
check('it opens the status form with every status and a reason', await p.locator('#cmd_ds').count() === 1 && await p.locator('#cmd_dn').count() === 1 && (await p.locator('#cmd_ds option').count()) >= 5, await p.locator('#cmd_ds option').allTextContents().then(x => x.join(', ')));
await p.selectOption('#cmd_ds', 'on_hold'); await p.fill('#cmd_dn', 'Customer paused the rollout until January'); await p.click('#drawer [data-act="cmdSetStatus"]'); await p.waitForTimeout(2500);
const pr = await p.evaluate(async id => ((await (await fetch('/api/fn/api/admin/command')).json()).projects || []).find(x => x.id === id) || {}, pid);
check('Save stores the status and the reason on the project (as the admin data shows it)', pr.manual === 'on_hold' && /paused the rollout/.test(pr.note || ''), pr.manual + ' / ' + pr.note);
check('no page errors', !errs.length, errs.slice(0, 2).join(' | '));
await b.close(); console.log(res.filter(Boolean).length + '/' + res.length + ' delivery status checks passed'); process.exit(res.every(Boolean) ? 0 : 1);
