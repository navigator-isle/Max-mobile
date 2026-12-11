// 9 Dec 2026: Max-Social with two Facebook pages (All About Sea + Gundam Isle). Run: node test/pages.test.mjs
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { for (const s of st) await s.run(); } }
let pass = 0, fail = 0; const ok = (c, l, x = '') => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + l + (c ? '' : '  → ' + x)); };

const sqlite = new DatabaseSync(':memory:');
// an existing database from before 9 Dec 2026: posts table without the page column, with one All About Sea post
sqlite.exec(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8').replace("  page TEXT NOT NULL DEFAULT 'sea', -- sea (All About Sea) | gundam (Gundam Isle)\n", ''));
sqlite.prepare(`INSERT INTO posts(status,template,title,caption,content,created_at,updated_at) VALUES('scheduled','keyfacts','MLC 2006','c','{}',1,1)`).run();

const fbCalls = [];
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.startsWith('https://hobbyisle.com/gundam/perfect-grade-list/')) return new Response('<html><body><p>The first Perfect Grade kit came out in 1998 at 1/60 scale.</p></body></html>', { headers: { 'content-type': 'text/html' } });
  if (url.startsWith('https://graph.facebook.com/')) { const f = o.body instanceof FormData ? Object.fromEntries([...o.body.entries()].filter(([k]) => k !== 'source')) : {}; fbCalls.push({ url, f });
    return new Response(JSON.stringify(url.includes('/photos') ? { id: 'ph1' } : url.includes('/feed') ? { id: 'pg_1' } : { id: 'x' })); }
  return new Response('no', { status: 404 }); };
const { default: W, pageCfg, nextSlot, validateContent } = await import('../src/index.js');
const env = { DB: new D1(sqlite), ADMIN_TOKEN: 'secret', FB_PAGE_ID: '868186559708635', FB_PAGE_TOKEN: 'seaTok', PRIMARY_DOMAINS: 'imo.org,ilo.org', ASSETS: { fetch: async () => new Response('asset') } };
const call = (path, method = 'GET', body, e = env) => W.fetch(new Request('https://max-social' + path, { method, headers: { authorization: 'Bearer secret', ...(typeof body === 'string' ? { 'content-type': 'application/json' } : {}) }, body }), e).then(async (r) => ({ s: r.status, j: await r.json() }));

const G = { page: 'gundam', template: 'didyouknow', title: 'Perfect Grade', source_line: 'Source: Hobby Isle, PG list',
  caption: 'The first PG. #Gunpla\n\nhttps://hobbyisle.com/gundam/perfect-grade-list/',
  data: { rows: [{ key: '1', text: 'First kit came out in 1998' }, { key: '2', text: 'Scale is 1/60' }, { key: '3', text: 'Big and detailed' }] },
  facts: [{ text: 'year', must_appear: ['came out in 1998'], sources: ['https://hobbyisle.com/gundam/perfect-grade-list/'] }, { text: 'scale', must_appear: ['1/60 scale', '1/60'], sources: ['https://hobbyisle.com/gundam/perfect-grade-list/'] }] };

let r = await call('/api/posts');
ok(r.s === 200 && r.j.posts.length === 1 && r.j.posts[0].page === 'sea', 'old database: page column added by itself, old posts belong to All About Sea', JSON.stringify(r.j));
r = await call('/api/posts', 'POST', JSON.stringify({ ...G, caption: 'No link here #Gunpla' }));
ok(r.s === 400 && r.j.errors.some((e) => /caption must link to hobbyisle\.com/.test(e)), 'Gundam Isle caption without the Hobby Isle link is refused', JSON.stringify(r.j));
r = await call('/api/posts', 'POST', JSON.stringify({ ...G, facts: [{ ...G.facts[0], sources: ['https://example.com/pg'] }, G.facts[1]] }));
ok(r.s === 400 && r.j.errors.some((e) => /primary source \(hobbyisle\.com, bandai-hobby\.net/.test(e)), 'Gundam Isle facts must come from hobbyisle.com or a reliable Gunpla site (not any website)', JSON.stringify(r.j));
ok(!validateContent(env, { ...G, facts: [{ ...G.facts[0], sources: ['https://www.scalemates.com/kits/x'] }, G.facts[1]] }).length, 'a fact from a reliable Gunpla site (Scalemates) is allowed');
r = await call('/api/posts', 'POST', JSON.stringify(G));
ok(r.s === 200 && r.j.ok, 'Gundam Isle post with 1 Hobby Isle source per fact is accepted (one website is enough: it is our own page)', JSON.stringify(r.j));
const id = r.j.id;
while (await (await import('../src/index.js')).processNextCheck(env));
r = await call('/api/posts/' + id);
ok(r.j.status === 'pending' && r.j.page === 'gundam', 'facts found on the Hobby Isle page → waits for Mark (pending)', JSON.stringify({ s: r.j.status, h: r.j.hold_reasons, c: r.j.checks }));
ok((await call('/api/posts?page=gundam')).j.posts.map((p) => p.id).join() === String(id) && (await call('/api/posts?page=sea')).j.posts.length === 1, 'posts can be listed per page');

// approve: PNG 1080 wide
const png = new Uint8Array(24); png.set([0x89, 0x50, 0x4e, 0x47]); new DataView(png.buffer).setUint32(16, 1080);
const fd = () => { const f = new FormData(); f.set('image', new Blob([png], { type: 'image/png' }), 'p.png'); return f; };
r = await call('/api/posts/' + id + '/approve', 'POST', fd());
ok(r.s === 409 && /FB_PAGE_TOKEN_GUNDAM/.test(r.j.error) && !fbCalls.length, 'no Gundam Isle token yet → clear message, nothing sent to Facebook', JSON.stringify(r.j));
const envG = { ...env, FB_PAGE_TOKEN_GUNDAM: 'gunTok' };
r = await call('/api/posts/' + id + '/approve', 'POST', fd(), envG);
const when = new Date(r.j.scheduled_utc);
ok(r.s === 200 && [2, 4, 6].includes(when.getUTCDay()) && when.getUTCHours() === 12, 'scheduled on Tue, Thu or Sat at 8 pm Manila', r.j.scheduled_utc + JSON.stringify(r.j));
ok(fbCalls.length === 2 && fbCalls.every((c) => c.url.includes('/101056871517232/') && c.f.access_token === 'gunTok'), 'posted to the Gundam Isle page with its own token (not All About Sea)', JSON.stringify(fbCalls.map((c) => [c.url, c.f.access_token])));
const st = await call('/api/status', 'GET', undefined, envG);
ok(st.j.pages.gundam.scheduled === 1 && st.j.pages.sea.scheduled === 1 && st.j.gundam_token === true, 'status shows each page separately', JSON.stringify(st.j.pages));
// slots per page: a Gundam post at a time does not block an All About Sea post at the same time
const s1 = await nextSlot(envG, 'keyfacts', Math.floor(Date.parse('2026-12-09T00:00:00Z') / 1000), 'gundam');
ok([2, 4, 6].includes(new Date(s1 * 1000).getUTCDay()) && s1 * 1000 !== when.getTime(), 'Gundam Isle next free slot is the next free Tue/Thu/Sat (the approved one is skipped)', new Date(s1 * 1000).toISOString());
ok(pageCfg(env, 'sea').id === '868186559708635' && pageCfg(env, 'gundam').id === '101056871517232', 'each page has its own Page ID');
// All About Sea rules unchanged: 2 websites, one official
r = await call('/api/posts', 'POST', JSON.stringify({ template: 'didyouknow', title: 'MLC', source_line: 'Source: ILO, MLC 2006', caption: 'x. Share with your crew.', data: G.data, facts: [{ text: 't', must_appear: ['1998'], sources: ['https://www.ilo.org/a'] }] }));
ok(r.s === 400 && r.j.errors.some((e) => /at least 2 different websites/.test(e)), 'All About Sea still needs 2 websites per fact', JSON.stringify(r.j));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
