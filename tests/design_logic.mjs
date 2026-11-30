// Design proposals (work/server/_dsapi.mjs): cleaning, merging, never overwriting a decided one, limits.
import assert from 'node:assert/strict'; import { cleanProposal, mergeProposals, KINDS, LIMITS } from '../work/server/_dsapi.mjs';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok  ' + name); }; const NOW = '2026-11-06T10:00:00Z';
const flow = (o = {}) => Object.assign({ kind: 'flow', module: 'Work Order', name: 'Work order flow', basedOn: 'changed', states: ['Open', 'Approved', 'In Progress', 'Closed'], transitions: [{ from: 'Open', to: 'Approved', name: 'Approve' }, { from: 'Approved', to: 'In Progress', name: 'Start' }, { from: 'In Progress', to: 'Closed', name: 'Close' }], why: 'Session 3 added an approval step', quote: 'every work order needs a manager approval' }, o);
t('a flow is cleaned: states and transitions must match, duplicates and bad transitions are dropped', () => {
  const c = cleanProposal(flow({ states: ['Open', 'open', 'Approved', 'Closed'], transitions: [{ from: 'OPEN', to: 'approved', name: 'Approve' }, { from: 'Open', to: 'Nowhere', name: 'x' }, { from: 'Open', to: 'Open', name: 'self' }, { from: 'Approved', to: 'Closed' }] }));
  assert.deepEqual(c.states, ['Open', 'Approved', 'Closed']); assert.deepEqual(c.transitions.map(x => x.from + '>' + x.to), ['Open>Approved', 'Approved>Closed']); assert.equal(c.transitions[1].name, 'Approved to Closed'); assert.equal(c.basedOn, 'changed');
  assert.equal(cleanProposal(flow({ states: ['Open'] })), null); assert.equal(cleanProposal(flow({ transitions: [] })), null); assert.equal(cleanProposal(flow({ module: '' })), null); assert.equal(cleanProposal({ kind: 'idea' }), null); assert.equal(cleanProposal(null), null); assert.equal(cleanProposal(flow({ basedOn: 'anything' })).basedOn, 'new');
});
t('a cross-module action needs two different modules and a name', () => {
  const c = cleanProposal({ kind: 'crosslink', from: 'Service Request', to: 'Work Order', name: 'Create the work order', linkKind: 'bad', condition: 'when approved' }); assert.equal(c.linkKind, 'create_record'); assert.equal(c.condition, 'when approved');
  assert.equal(cleanProposal({ kind: 'crosslink', from: 'Work Order', to: 'work order', name: 'x' }), null); assert.equal(cleanProposal({ kind: 'crosslink', from: 'A', to: 'B' }), null); assert.ok(KINDS.includes('flow') && KINDS.includes('crosslink'));
});
t('saving again replaces the same open proposal, keeps other open ones and never touches a decided one', () => {
  const a = mergeProposals([], [flow(), { kind: 'crosslink', from: 'Service Request', to: 'Work Order', name: 'Create the work order' }], NOW); assert.equal(a.added, 2);
  const applied = a.items.map(p => (p.kind === 'flow' ? Object.assign({}, p, { status: 'applied', by: 'a@x.com' }) : p));
  const again = mergeProposals(applied, [flow({ description: 'new text' }), { kind: 'crosslink', from: 'Work Order', to: 'Inventory', name: 'Reserve parts' }, { kind: 'crosslink', from: 'Service Request', to: 'Work Order', name: 'Create the work order', condition: 'v2' }], NOW);
  assert.equal(again.added, 2, 'the applied flow is not added again; the crosslink v2 and the new one are'); assert.equal(again.items.filter(p => p.kind === 'flow').length, 1); assert.equal(again.items.find(p => p.kind === 'flow').status, 'applied');
  assert.equal(again.items.filter(p => p.kind === 'crosslink' && p.name === 'Create the work order').length, 1, 'replaced, not doubled'); assert.equal(again.items.find(p => p.name === 'Create the work order').condition, 'v2'); assert.equal(new Set(again.items.map(p => p.id)).size, again.items.length);
});
t('limits: per call and in total', () => {
  const many = Array.from({ length: 100 }, (_, i) => flow({ name: 'F' + i })); assert.equal(mergeProposals([], many, NOW).added, LIMITS.perCall);
  const full = Array.from({ length: LIMITS.total }, (_, i) => ({ id: 'dp_' + (i + 1), kind: 'flow', module: 'M', name: 'n' + i, status: 'applied' })); assert.throws(() => mergeProposals(full, [flow()], NOW), /design proposals already/);
});
t('a field and a form are cleaned: type must be a known one, a form needs sections with fields', () => {
  const f = cleanProposal({ kind: 'field', module: 'Asset', label: ' Warranty end ', fieldType: 'date', required: true, options: ['a', ''], why: 'asked' }); assert.equal(f.name, 'Warranty end'); assert.equal(f.fieldType, 'Date'); assert.equal(f.required, true); assert.deepEqual(f.options, ['a']);
  assert.equal(cleanProposal({ kind: 'field', module: 'Asset', label: 'X', fieldType: 'weird' }).fieldType, 'Single Line Text'); assert.equal(cleanProposal({ kind: 'field', module: '', label: 'X' }), null);
  const o = cleanProposal({ kind: 'form', module: 'Asset', name: 'Quick add', sections: [{ name: 'Details', fields: ['Name', { field: 'Warranty end', required: true }, ''] }, { name: 'Empty', fields: [] }] }); assert.equal(o.sections.length, 1); assert.deepEqual(o.sections[0].fields.map(x => x.field), ['Name', 'Warranty end']); assert.equal(o.sections[0].fields[1].required, true);
  assert.equal(cleanProposal({ kind: 'form', module: 'Asset', name: 'F', sections: [] }), null);
  const a = mergeProposals([], [{ kind: 'field', module: 'Asset', label: 'Warranty end' }, { kind: 'form', module: 'Asset', name: 'Quick add', sections: [{ name: 'D', fields: ['Name'] }] }], NOW); assert.equal(a.added, 2);
});
t('a requirement and the BRD introduction are cleaned', () => {
  const r = cleanProposal({ kind: 'requirement', title: 'Weekly status report', objective: 'The customer gets a status report every week.', modules: ['Work Order', ''], classification: 'weird', rules: 'Sent on Monday' }); assert.equal(r.name, 'Weekly status report'); assert.equal(r.classification, 'change'); assert.deepEqual(r.modules, ['Work Order']); assert.equal(r.module, 'Work Order');
  assert.equal(cleanProposal({ kind: 'requirement', title: 'No objective' }), null); assert.equal(cleanProposal({ kind: 'requirement', objective: 'No title' }), null);
  const i = cleanProposal({ kind: 'brdintro', background: 'Al Moallam runs hotels.' }); assert.equal(i.name, 'BRD introduction'); assert.equal(cleanProposal({ kind: 'brdintro' }), null);
  const a = mergeProposals([], [{ kind: 'requirement', title: 'A', objective: 'o' }, { kind: 'requirement', title: 'A', objective: 'o2' }, i], NOW); assert.equal(a.added, 2, 'the same requirement twice is one');
});
t('a connected app needs a module, a name and a purpose; the trigger must be a known one', () => {
  const a = cleanProposal({ kind: 'connectedapp', module: 'Work Order', name: 'Multi-technician view', trigger: 'button', triggerLabel: 'Assign', purpose: 'Assign several technicians at once', shows: 'Calendar of technicians', users: ['Dispatcher', ''] }); assert.equal(a.trigger, 'button'); assert.equal(a.triggerLabel, 'Assign'); assert.deepEqual(a.users, ['Dispatcher']);
  assert.equal(cleanProposal({ kind: 'connectedapp', module: 'Work Order', name: 'X', trigger: 'weird', purpose: 'p' }).trigger, 'button'); assert.equal(cleanProposal({ kind: 'connectedapp', module: 'Work Order', name: 'X' }), null); assert.equal(cleanProposal({ kind: 'connectedapp', name: 'X', purpose: 'p' }), null);
});
t('a notification proposal (from an imported document) is cleaned into the Notification builder shape', () => {
  assert.ok(KINDS.includes('notification'));
  const c = cleanProposal({ kind: 'notification', module: 'Service Request', name: 'Tell the requester when resolved', trigger: 'state', state: 'Resolved', channels: ['Email', 'WhatsApp', 'fax'], recipients: ['Requester', ''], subject: 'Your request is resolved', message: 'Hi', why: 'Sheet 2 row 4' });
  assert.deepEqual(c.channels, { email: true, push: false, sms: false, whatsapp: true, inapp: false }); assert.equal(c.trigger, 'state'); assert.deepEqual(c.recipients, ['Requester']);
  assert.equal(cleanProposal({ kind: 'notification', module: 'Service Request', name: 'X', channels: { sms: true } }).channels.sms, true);
  assert.equal(cleanProposal({ kind: 'notification', module: 'Service Request', name: 'X' }).channels.email, true, 'no channel named: e-mail'); assert.equal(cleanProposal({ kind: 'notification', module: 'Service Request', name: 'X', state: 'Open' }).trigger, 'state');
  assert.equal(cleanProposal({ kind: 'notification', name: 'X' }), null); assert.equal(cleanProposal({ kind: 'notification', module: 'Service Request' }), null);
});
{ // a document for one module can be imported: the job, its stage and its upload category (pictures included), and Claude may fetch the file
  const J = await import('../work/server/_jobs.mjs'); assert.ok(J.KINDS.import_module_spec && /save_design/.test(J.KINDS.import_module_spec.recipe) && /kind notification/.test(J.KINDS.import_module_spec.recipe)); assert.ok(J.STAGE_OF.import_module_spec);
  const fs = await import('node:fs'); const api = fs.readFileSync(new URL('../work/server/api.mjs', import.meta.url), 'utf8'); const cat = (api.match(/module_spec: \{ ext: \[([^\]]*)\]/) || [])[1] || '';
  for (const e of ['xlsx', 'docx', 'pdf', 'csv', 'png', 'jpg']) assert.ok(cat.includes("'" + e + "'"), 'module_spec takes .' + e);
  assert.match(fs.readFileSync(new URL('../work/server/_jobsapi.mjs', import.meta.url), 'utf8'), /f\.category !== 'module_spec'/);
  assert.match(api, /installJobs\(\{ ctx: \(\) => CTX,/, 'the job tools read the request context when used (it is null when they are installed): file_urls and file_put failed in every request');
  assert.ok(!/CTX\.files\./.test(fs.readFileSync(new URL('../work/server/_jobsapi.mjs', import.meta.url), 'utf8')), '_jobsapi uses C().files, not the CTX captured at install'); n++; console.log('  ok  a document for one module can be imported (job, stage, upload category with pictures, file fetch)');
}
console.log(n + ' design proposal checks passed');
