/* MSA extraction, storage and connector tools (roadmap E2 workspace 1, E11 step 2). The rules are in _msaextract.mjs; the engine is _transferapi.mjs.
   api.mjs calls installMsaExtract(deps, transfer) once, after installTransfer, with its own helpers.
   Claude reads the MSA in the person's own session (Microsoft 365 connector) and calls msa_extraction_save. The extraction is stored as a TRANSFER (dir pull, kind msa, source sharepoint or
   onedrive with the file reference as given, destination studio), so it has a status, versions, an audit trail and a review step. A person approves it in Delivery Studio (Claude cannot).
   Only then does create_project_from_msa make a NEW project from the approved version. With no project the transfer lives in the person's own holding space (the engine's collections under
   the id _msaextract.holdingId(person)): the same code and the same routes as a project's transfers, reachable by that person alone. */
import { SYSTEMS, validateExtraction, checkQuotes, planFromExtraction, txt, holdingId } from './_msaextract.mjs';
import { buildKickoffPack, draftSessions } from './_kickoffpack.mjs';
import { randomUUID } from 'node:crypto';

const URL_BASE = 'https://facilio-delivery-studio.facilio.work/#/p/';

export function installMsaExtract(d, transfer) {
  const { route, ok, me, HttpError, dbGet, dbPut, dbList, withLock, audit, viaApp, projectAccess, CONNECTOR } = d; const { ops, load, access, pidOf } = transfer;
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const compact = t => ({ id: t.id, status: t.status, ver: t.ver, approvedVer: t.approvedVer, next: t.next, source: t.source, projectId: t.projectId || '' });
  const projectRow = async id => { const r = await dbGet('projects', id); return r && r.value ? r.value : null; };
  // the project's id, name and link are shown only to a person who can open it (a member, or an admin)
  const canSee = async (s, p) => (p.members || []).some(m => m.id === s.id) || projectAccess(s, p.id, 'read').then(() => true, () => false);
  const existing = async (rec, s, p) => { const seen = await canSee(s, p); return { created: false, project: seen ? { id: p.id, name: p.name, archived: !!p.archived, url: URL_BASE + p.id } : null, transferId: rec.id, complete: rec.projectComplete !== false,
    note: seen ? 'A project was already created from this transfer; nothing was changed.' : 'A project was already created from this transfer by someone else. You have no access to it, so it is not shown. Ask its owner.' }; };
  /** Zero-click path: the project already exists (the person made it and uploaded the MSA), so the extraction fills THAT project's kick-off pack as a draft. The planner records are written only when the project has none yet,
      and an approved pack is never replaced. A failure here never loses the saved extraction: it is reported in the answer. */
  async function fillExisting(s, pid, id, extraction, version, source) {
    try {
      const base = '/api/projects/' + pid; const old = await viaApp('GET', base + '/docs/kickoff_pack'); if (old && old.data && old.data.status === 'approved') return { filled: false, why: 'The kick-off was already approved, so it was not changed.' };
      if (!extraction.customer || !extraction.projectName) return { filled: false, why: 'The extraction has no ' + (!extraction.customer ? 'customer' : 'project name') + ', so no kick-off was drafted. Save a new version with it.' };
      const plan = planFromExtraction(extraction, { now: new Date().toISOString(), source, transferId: id, version });
      const prevPack = await viaApp('GET', base + '/docs/kickoff_pack').catch(() => null); const prevStart = (prevPack && prevPack.data && prevPack.data.deck && prevPack.data.deck.date) || '';   // a re-read keeps the plan's start when the contract has no date
      const pack = buildKickoffPack(extraction, { now: new Date().toISOString(), transferId: id, version, prevStart });
      const pl = await viaApp('GET', base + '/docs/planner'); const fresh = !pl || !pl.data || !Object.keys(pl.data).length;
      if (fresh) { await putDoc(base, 'planner', withSessions(plan.planner, pack)); if (plan.ctrcore) await viaApp('PUT', base + '/items/ctrcore/main', '', { data: plan.ctrcore }); if (plan.scope) await viaApp('PUT', base + '/items/scope/main', '', { data: plan.scope }); }
      await putDoc(base, 'kickoff_pack', pack); await audit(pid, s.id, 'kickoff-drafted', id + ' v' + version);
      const more = await (async () => { await planStruct(base, pack); if (!fresh) { const cur = await viaApp('GET', base + '/docs/planner'); const next = withSessions((cur && cur.data) || {}, pack); if (next !== cur.data) await viaApp('PUT', base + '/docs/planner', '', { baseVersion: cur.version || 0, data: next }); } })()
        .then(() => '', e => 'The plan timeline and the requirement sessions will be drafted when the Kick-off page is opened (' + (e.message || 'error') + ').');
      return { filled: true, why: more };
    } catch (e) { return { filled: false, why: 'The extraction was saved but the kick-off could not be drafted: ' + (e.message || 'error') }; }
  }
  /** The plan timeline rows (plan_struct) and the requirement sessions (planner.sessions) drafted from the pack, so Claude's job alone fills the plan and the sessions. The same rules as the Kick-off page
      (src/kickoff.js syncStruct and syncSessions), which still does it when the page is opened: rows or sessions a person made are never replaced; ones made from an older pack are. */
  async function planStruct(base, pack) {
    const ps = await viaApp('GET', base + '/docs/plan_struct'); const d = (ps && ps.data) || {};
    if (!(d.rows || []).length || (d.fromPack && d.fromPack !== pack.builtAt)) await viaApp('PUT', base + '/docs/plan_struct', '', { baseVersion: ps.version || 0, data: { rows: pack.rows.map(r => Object.assign({}, r)), versions: d.versions || [], fromPack: pack.builtAt } });
  }
  /** the planner with the sessions drafted from the pack; the same object back when there is nothing to change (a person's own sessions, or sessions already made from this pack) */
  function withSessions(p, pack) {
    const was = Array.isArray(p.sessions) ? p.sessions : []; if (p.sessionsEditedAt || was.some(x => x && !x.fromPack) || (was.length && was[0].fromPack === pack.builtAt)) return p;
    const r = draftSessions(pack, (p.settings || {}).mode, () => 'ses_' + randomUUID().replace(/-/g, '').slice(0, 10)); if (!r.sessions.length && !was.length) return p;
    const sessions = r.sessions.map(x => { const o = was.find(y => y && y.no === x.no && y.date); return o ? Object.assign(x, { date: o.date, time: o.time || x.time, start: o.start || x.start }) : x; });   // a session that already had a date keeps it
    return Object.assign({}, p, { sessions, sessionNotes: r.notes, sessionPlanNotes: r.planNotes });
  }
  /** records the project on the transfer's head record (and its log) under the transfer's own lock */
  const link = (pid, id, s, patch, note) => withLock('xf.' + pid + '.' + id, async () => { const row = await dbGet('xf.' + pid, id); const r = row.value; Object.assign(r, patch); const at = new Date().toISOString(); r.updatedAt = at; r.log.push({ at, by: s.email, from: r.status, to: r.status, note }); if (r.log.length > 40) r.log.splice(0, r.log.length - 40); await dbPut('xf.' + pid, id, r); });
  const CLAIM_MS = 120000;   // a claim younger than this means another call is (probably) still creating the project
  /** writes one project document or record; safe to repeat (a retry after a partly finished fill writes over its own earlier write) */
  const putDoc = async (base, section, data) => { const cur = await viaApp('GET', base + '/docs/' + section); await viaApp('PUT', base + '/docs/' + section, '', { baseVersion: cur.version || 0, data }); };
  const tools = {
    /** validates and stores an MSA extraction as a transfer version, then submits it for review; project optional (no project: the person's holding space) */
    async msa_extraction_save(s, b) {
      const v = validateExtraction(b.extraction); if (!v.ok) throw new HttpError(400, 'The extraction was not saved. ' + v.errors.join(' '), { errors: v.errors, warnings: v.warnings });
      const src = isObj(b.source) ? b.source : {}; const system = typeof src.system === 'string' ? src.system.trim().toLowerCase() : ''; if (!SYSTEMS.includes(system)) throw new HttpError(400, 'source.system must be ' + SYSTEMS.join(' or ') + ' (where Claude read the MSA).');
      const ref = typeof src.ref === 'string' ? src.ref.trim() : ''; if (!ref || ref.length > 500) throw new HttpError(400, 'source.ref is required: the file reference as the Microsoft 365 connector gave it (up to 500 characters).');
      const project = String(b.project || '').trim() || 'holding', space = project === 'holding' ? 'holding' : 'project';
      // the quote check: an item that says "contract" must have its exact words on the page it names, in the text the Studio holds for the contract
      if (space === 'project') { try { const cur = await viaApp('GET', '/api/projects/' + await pidOf(s, { project }) + '/docs/msa_text'); const dd = (cur && cur.data) || {}; const pgs = Array.isArray(dd.docs) ? dd.docs.flatMap(x => (Array.isArray(x.pages) ? x.pages : [])) : (Array.isArray(dd.pages) ? dd.pages : []); if (pgs.length) { const qc = checkQuotes(v.extraction, pgs); v.extraction = qc.extraction; v.warnings = v.warnings.concat(qc.warnings); } } catch (e) { /* no stored text to check against: the extraction is saved as it is */ } }
      const begun = await CONNECTOR.transfer_begin(s, { project, dir: 'pull', kind: 'msa', source: { system, ref, label: src.label, etag: src.etag }, dest: { system: 'studio', ref: 'msa-extraction' }, scope: '' }); const id = begun.transfer.id;
      let r = await CONNECTOR.transfer_store(s, { project, id, content: JSON.stringify(v.extraction), baseVersion: b.baseVersion, sourceEtag: src.etag, validation: { ok: true, checked: 'extraction structure', warnings: v.warnings.slice(0, 2) }, note: txt(b.note, 200) || 'MSA extraction saved by Claude' });
      if (b.submit !== false && ['Retrieved', 'Draft Generated'].includes(r.transfer.status)) r = await CONNECTOR.transfer_submit(s, { project, id, note: 'Extraction submitted for review by Claude' });
      const drafted = space === 'project' && !r.duplicate ? await fillExisting(s, await pidOf(s, { project }), id, v.extraction, r.version || r.transfer.ver, begun.transfer.source) : null;
      if (drafted && drafted.filled) return { space, transfer: compact(r.transfer), version: r.version || r.transfer.ver, warnings: v.warnings, kickoffDrafted: true, note: 'Saved, and the kick-off deck, the project plan timeline and the requirement sessions were drafted in the project. Nothing else to do: the person reviews and approves once on the Kick-off page. Do not call create_project_from_msa for this project.' + (drafted.why ? ' ' + drafted.why : '') };
      return { space, transfer: compact(r.transfer), version: r.version || r.transfer.ver, duplicate: !!r.duplicate, warnings: v.warnings, kickoffDrafted: false, draftNote: drafted ? drafted.why : '',
        note: 'Saved as an unapproved extraction (' + (space === 'holding' ? 'in your holding space; use project "holding" with the transfer tools' : 'in the project') + '). A person must approve it in Delivery Studio; Claude cannot approve it. Only then can create_project_from_msa make the project.' };
    },
    /** a NEW project from an APPROVED msa transfer; idempotent (a second call returns the project already made); never touches an existing project.
        A claim is written before the project is made; a failure after that reports the project id, and a retry RESUMES the fill of that project instead of answering "already created". */
    async create_project_from_msa(s, b) {
      if (b.confirm !== true) throw new HttpError(400, 'Ask the person to confirm creating the project, then call again with "confirm": true.');
      const id = String(b.id || ''); const pid = await pidOf(s, { project: String(b.project || '').trim() || 'holding' }); await access(s, pid, 'edit');
      const first = await load(pid, id); if (first.kind !== 'msa' || first.dir !== 'pull') throw new HttpError(400, 'That transfer is not an MSA extraction.');
      if (first.projectId && first.projectComplete !== false) { const p = await projectRow(first.projectId); if (p) return existing(first, s, p); }   // a deleted project falls through to the lock
      return withLock('msaproj.' + pid + '.' + id, async () => {
        let cur = await load(pid, id); let np = cur.projectId || '', p = np ? await projectRow(np) : null;
        if (np && !p) { await link(pid, id, s, { projectId: '', projectComplete: false, projectClaim: null }, 'Project ' + np + ' no longer exists; the link was cleared'); cur = await load(pid, id); np = ''; }
        if (np && cur.projectComplete !== false) return existing(cur, s, p);
        if (cur.status !== 'Approved' || cur.approvedVer == null) throw new HttpError(409, 'The extraction is ' + cur.status + '. A person must approve it in Delivery Studio before a project can be created from it.');
        const got = await ops.get(s, pid, id, String(cur.approvedVer)); if (!got.intact) throw new HttpError(409, 'The stored extraction does not match its recorded checksum. Save it again.');
        let parsed; try { parsed = JSON.parse(got.content); } catch (e) { parsed = null; } const v = validateExtraction(parsed); if (!v.ok) throw new HttpError(422, 'The approved extraction is not valid: ' + v.errors.join(' '));
        if (!v.extraction.customer || !v.extraction.projectName) throw new HttpError(422, 'The approved extraction has no ' + (!v.extraction.customer ? 'customer' : 'project name') + '. Save a new version with it and have it approved.');
        const plan = planFromExtraction(v.extraction, { now: new Date().toISOString(), source: cur.source, transferId: id, version: cur.approvedVer }); let resumed = !!np;
        if (!np) {
          const claim = cur.projectClaim;
          if (claim) { const mine = (await dbList('projects')).map(r => r.value).find(x => x && x.createdBy === s.id && String(x.createdAt) >= claim.at && String(x.description || '').includes('(transfer ' + id + ')')); if (mine) { np = mine.id; p = mine; resumed = true; } }   // an earlier call died between making the project and recording it
          if (!np && claim && claim.at && Date.now() - Date.parse(claim.at) < CLAIM_MS) throw new HttpError(409, 'A project is being created from this transfer right now. Wait a minute and call again; nothing was changed.');
        }
        if (!np) {
          await link(pid, id, s, { projectClaim: { at: new Date().toISOString(), by: s.id, state: 'creating' }, projectComplete: false }, 'Creating a project from version ' + cur.approvedVer);   // the claim comes first
          const made = await viaApp('POST', '/api/projects', '', plan.project); np = made.project.id;   // the normal creation path: limits, owner, people record, audit
        }
        try { await link(pid, id, s, { projectId: np, projectCreatedAt: new Date().toISOString(), projectComplete: false, projectClaim: null }, 'Project ' + np + ' ' + (resumed ? 'fill resumed' : 'created') + ' from version ' + cur.approvedVer); }
        catch (e) { throw new HttpError(500, 'The project was created (id ' + np + ') but it could not be recorded on the transfer: ' + e.message + '. Call create_project_from_msa again; it will finish the project.', { projectId: np, resume: true }); }
        await audit(np, s.id, 'project-from-msa', id + ' v' + cur.approvedVer); await audit(pid, s.id, 'transfer-project', id + ' ' + np);
        const base = '/api/projects/' + np; let step = 'planner';
        try {
          const prevPack = await viaApp('GET', base + '/docs/kickoff_pack').catch(() => null); const pack = buildKickoffPack(v.extraction, { now: new Date().toISOString(), transferId: id, version: cur.approvedVer, prevStart: (prevPack && prevPack.data && prevPack.data.deck && prevPack.data.deck.date) || '' });   // the kick-off deck data and the drafted plan, a draft for a person to approve
          await putDoc(base, 'planner', withSessions(plan.planner, pack));   // with the requirement sessions drafted from the pack
          if (plan.ctrcore) { step = 'ctrcore'; await viaApp('PUT', base + '/items/ctrcore/main', '', { data: plan.ctrcore }); }
          if (plan.scope) { step = 'scope'; await viaApp('PUT', base + '/items/scope/main', '', { data: plan.scope }); }
          step = 'kickoff_pack'; await putDoc(base, 'kickoff_pack', pack);
          step = 'plan timeline'; await planStruct(base, pack);
        } catch (e) { throw new HttpError(e.status || 500, 'The project was created (id ' + np + ') but writing the ' + step + ' record failed: ' + e.message + '. Call create_project_from_msa again with the same id to finish it.', { projectId: np, resume: true, step }); }
        await link(pid, id, s, { projectComplete: true }, 'Project ' + np + ' filled from the extraction');
        return { created: !resumed, resumed, project: { id: np, name: plan.project.name, url: URL_BASE + np }, transferId: id, complete: true, written: plan.counts, warnings: v.warnings,
          note: 'The project was ' + (resumed ? 'finished' : 'created') + '. The contract dates, obligations and scope items are in the Contract workspace and in Know Your Contract; items that are not confirmed contract text are marked uncertain for a person to review. Modules, commitments, dependencies, commercial constraints, training and support stay in the approved extraction (transfer_read, action get).' };
      });
    }
  };
  // ---------- routes for the Transfers page (the person's own click is the confirmation) ----------
  // The page reaches the holding space through the ordinary transfer routes under this id; only the id's owner can use them (_transferapi access).
  route('GET', '/api/me/holding', async () => { const s = await me(); return ok({ id: holdingId(s.id) }); });
  // the same code path as the connector tool; :id is a project id, or the person's own holding id. Idempotent: a second call returns the project already made (created: false).
  route('POST', '/api/projects/:id/transfers/:tid/start-project', async (b, G) => { const s = await me(); return ok(await tools.create_project_from_msa(s, { project: G.id === holdingId(s.id) ? 'holding' : G.id, id: G.tid, confirm: true })); });
  for (const [name, fn] of Object.entries(tools)) { if (Object.prototype.hasOwnProperty.call(CONNECTOR, name)) throw new Error('connector tool already exists: ' + name); CONNECTOR[name] = fn; }
  return { tools };
}
