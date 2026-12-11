// 3 Dec 2026: Websites department (SEO, photo manager, content ideas, analytics) and Mark’s own to-dos added to Max’s To-do.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const page = (t, d, extra = "") => `<html><head><title>${t}</title><meta name="description" content="${d}"><link rel="canonical" href="x"></head><body><h1>${t}</h1>${extra}</body></html>`;
const pages = { "/": page("Hobby Isle", "Gunpla lists, release dates and real deals for model kit collectors in one place, checked weekly.", '<img src="/a.jpg" alt="A" width="1" height="1"><img src="/big.jpg" width="1" height="1"><img src="/gone.jpg" alt="x">'),
  "/gundam/pg/": page("Perfect Grade list — every PG Gunpla kit with price and release date, updated weekly for collectors", "short") };
globalThis.fetch = async (u, o = {}) => { const url = new URL(String(u));
  if (url.host === "hobbyisle.com" && url.pathname === "/sitemap.xml") return new Response(`<urlset><url><loc>https://hobbyisle.com/</loc></url><url><loc>https://hobbyisle.com/gundam/pg/</loc></url></urlset>`);
  if (url.host === "hobbyisle.com" && o.method === "HEAD") return url.pathname === "/gone.jpg" ? new Response("", { status: 404 }) : new Response("", { headers: { "content-length": url.pathname === "/big.jpg" ? "900000" : "50000" } });
  if (url.host === "hobbyisle.com") return pages[url.pathname] ? new Response(pages[url.pathname]) : new Response("", { status: 404 });
  if (url.host === "api.cloudflare.com") return new Response(JSON.stringify({ data: { viewer: { zones: [{ httpRequests1dGroups: [{ sum: { requests: 900, pageViews: 300 }, uniq: { uniques: 120 } }, { sum: { requests: 600, pageViews: 200 }, uniq: { uniques: 80 } }] }] } } }));
  if (url.host.includes("generativelanguage")) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ideas: ["Best HG kits under $20", "How to panel line Gunpla"] }) }] } }] }));
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db, GEMINI_API_KEY: "k", CF_ANALYTICS_TOKEN: "t", HOBBY_ZONE_ID: "z1" };
await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
const r = await T.webWeekly(env);
const W = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='web_state'").first()).value).hobbyisle;
ok(/2 pages/.test(r) && W.seo.some(x => /title too long/.test(x)) && W.seo.some(x => /description 5 letters/.test(x)), "SEO worker: long title and short description found", JSON.stringify(W.seo));
ok(W.photo.some(x => /without alt/.test(x)) && W.photo.some(x => /Broken picture: \/gone\.jpg/.test(x)) && W.photo.some(x => /Heavy picture \(879 KB\)/.test(x)), "photo manager: missing alt text, broken and heavy pictures", JSON.stringify(W.photo));
ok(!W.ideas?.length && W.analytics.pageViews === 500 && W.analytics.visitors === 200, "10 Dec 2026: the daily site check uses no AI (no content ideas); 7-day numbers still read", JSON.stringify([W.ideas, W.analytics]));
const st = await T.deptStatus(env), hb = st.depts.find(d => d.id === "websites").subs[0];
ok(hb.light === "red" && hb.info.length === 0 && hb.detail?.kind === "site", "window: broken picture turns it red; no SEO/ideas lines (10 Dec 2026: visitors, countries and pages only)", JSON.stringify(hb.info.slice(0, 3)));
// Mark's to-dos go into Max's To-do list (and only once)
await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
await db.prepare("INSERT INTO max_notes VALUES ('t1','To-do list','To-do','[]','<p>☐ Buy rice (due 2026-12-05)</p>',null,1,1,0)").run();
ok(/added 5/.test(await T.markTodosSeed(env)) && /^already added/.test(await T.markTodosSeed(env)), "Mark's 5 to-dos added once (app to-dos removed 10 Dec 2026)");
const td = await db.prepare("SELECT body FROM max_notes WHERE id='t1'").first();
ok(/Buy rice/.test(td.body) && (td.body.match(/☐/g) || []).length === 5 && (td.body.match(/☑/g) || []).length === 1 && /MAXSOCIAL_URL/.test(td.body) && /\(due 2026-12-06\)/.test(td.body), "they are added to his own To-do list, his items kept, each with a due date");
{ const e2 = { ...env, PLAY_SERVICE_ACCOUNT: "{}", FB_PAGE_ID: "1", FB_PAGE_TOKEN: "t", CF_ANALYTICS_TOKEN: "c" };
  const r = await T.markTodosTick(e2), b = (await db.prepare("SELECT body FROM max_notes WHERE title='To-do list'").first()).body;
  ok(/1 ticked/.test(r) && !/Google Play/.test(b) && /☑ All about sea: add FB_PAGE_ID/.test(b) && /☑ Hobby Isle analytics/.test(b) && !/Passage Planner: start the closed test/.test(b), "Max ticks a setup job himself once he can see it is done (Hobby Isle and Quick Draft were ticked when the list was added; the closed test stays for Mark)", r); }
{ const n = await db.prepare("SELECT id, body FROM max_notes WHERE title='To-do list'").first(); await db.prepare("UPDATE max_notes SET body = ? WHERE id = ?").bind(n.body + "<p>☐ Passage Planner: start the closed test with 12+ testers for 14 days, then tap 'Done: Closed test' in Apps (due 2026-12-10)</p>", n.id).run();
  await T.markTodosTick(env); const b2 = (await db.prepare("SELECT body FROM max_notes WHERE title='To-do list'").first()).body;
  ok(!/Passage Planner: start the closed test/.test(b2), "the old closed-test job is taken out of Mark's list (app to-dos removed, 10 Dec 2026)"); }
await T.genoDaily(env);
const dates = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='dept_dates'").first()).value);
ok(dates.every(d => d.date >= new Date().toISOString().slice(0, 10)) && !dates.some(d => /MAXSOCIAL_URL/.test(d.text) && d.date < new Date().toISOString().slice(0, 10)), "only due dates still ahead reach the Secretary's Date collector (a past one is not asked about — 11 Dec 2026)", JSON.stringify(dates));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
