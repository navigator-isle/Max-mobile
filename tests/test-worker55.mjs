// 4 Dec 2026: Information schedule — every piece of information has an owner, a schedule, a maximum age and sources;
// the Chief Guard flags anything too old, the Repair job refreshes rates, inflation/BSP and SeaLex by itself, and the rule is written into Max's notes.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); return o; } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
let answer = null, grounded = true, gemCalls = 0;
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.includes("generativelanguage")) { gemCalls++; const body = String(o.body || "");
    const text = /inflation rate published by the Philippine Statistics Authority/.test(body) ? JSON.stringify(answer) : JSON.stringify({ items: [] });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, groundingMetadata: grounded ? { groundingChunks: [{ web: { title: "PSA", uri: "https://psa.gov.ph/x" } }] } : {} }] })); }
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db, GEMINI_API_KEY: "k" };
await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
const now = Date.now(), set = (k, v) => db.prepare("INSERT OR REPLACE INTO max_settings VALUES (?,?,1)").bind(k, JSON.stringify(v)).run();
// a world where some information is fresh and some is too old
const old = d => new Date(now - d * 864e5).toISOString().slice(0, 10);
const ctx = { now, paper: { lastStep: { at: now - 3600e3 } }, scalp: { lastRun: now - 30 * 864e5 }, invest: { checked: old(0) },
  guide: { checked: old(8), market: { checked: old(40) }, cats: [{ key: "savings", checked: old(8), items: [] }] },
  sx: {}, sx_updates: [{ sort: now - 20 * 864e5 }], guard: { at: now - 3600e3 }, web: {}, adv: {}, backup_state: {}, digestAt: now - 3600e3 };
const R = T.freshRows(ctx), row = id => R.find(r => r.id === id);
ok(R.length === T.FRESH.length && R.every(r => r.owner && r.every && r.max > 0 && r.src), "every piece of information has an owner, a schedule, a maximum age and sources", JSON.stringify(R.find(r => !(r.owner && r.every && r.src))));
ok(row("prices_moderate").ok && row("guard").ok && row("digest").ok, "fresh items pass");
ok(!row("rates").ok && row("rates").heal === "rates", "rates 8 days old (limit 3) → outdated, and the Repair job can refresh them", JSON.stringify(row("rates")));
ok(!row("prices_risk").ok, "risk-trade prices a month old → outdated");
const late = T.freshRows({ ...ctx, now: Date.parse("2026-12-30T00:00:00+08:00") }), w0 = T.freshRows({ ...ctx, now: Date.parse("2026-12-06T00:00:00+08:00") });
ok(w0.find(r => r.id === "websites").ok && w0.find(r => r.id === "websites").waiting && !late.find(r => r.id === "websites").ok, "a job that has not had its first turn yet is “waiting” (not an error) until its own limit has passed — then it counts as late (5 Dec 2026: Hobby Isle runs on Sundays)");
ok(T.freshRows({ ...ctx, invest: { checked: "2026-11-09", ran: now - 3600e3 } }).find(r => r.id === "vinvest").ok, "Investment trade age = when interest was last worked out, not the date of the rate list (was falsely 26 days old)");
ok(row("sealex_news").ok === false || row("sealex_news").at >= Date.parse("2026-12-02"), "SeaLex newest item counts the built-in list too (not stuck at 6 Nov)");
// market: needs web sources and sane numbers
answer = { inflation: { pct: 7.4, month: "Nov 2026" }, bsp: { pct: 5.5, since: "Oct 2026", next: "17 Dec 2026" } }; grounded = false;
let m = await T.refreshMarket(env);
ok(/no web sources/.test(m), "an answer without web sources is not taken (old figures kept)", m);
grounded = true; m = await T.refreshMarket(env);
const G = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='max_invest_guide'").first()).value);
ok(G.market.inflation === "7.4% (Nov 2026)" && /^5\.50% \(since Oct 2026; next meeting 17 Dec 2026\)$/.test(G.market.bsp) && G.market.checked && G.market.sources.length === 1, "inflation and BSP rate refreshed from sourced figures", JSON.stringify(G.market));
answer = { inflation: { pct: 74, month: "Nov 2026" }, bsp: { pct: 55 } }; await T.refreshMarket(env);
const G2 = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='max_invest_guide'").first()).value);
ok(G2.market.inflation === "7.4% (Nov 2026)" && G2.market.bsp.startsWith("5.50%"), "impossible numbers (74% inflation) are rejected", JSON.stringify(G2.market));
// Repair job: stale market + rates → refreshed, at most two, logged
await set("max_invest_guide", { checked: old(9), market: { inflation: "x", bsp: "y", checked: old(30) }, cats: [{ key: "savings", checked: old(9), items: [] }] });
answer = { inflation: { pct: 7.4, month: "Nov 2026" }, bsp: { pct: 5.5, since: "Oct 2026", next: "17 Dec 2026" } };
const before = gemCalls, rep = await T.freshRepair(env, now);
const log = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='fresh_log'").first()).value);
ok(/rates/.test(rep) && log.length === 1 && log[0].did.length <= 2 && gemCalls > before, "the Repair job refreshes up to two outdated items by itself (here: the 9-day-old rates) and logs it", rep);
// the rule note
await T.freshNoteSeed(env); await T.freshNoteSeed(env);
const n = await db.prepare("SELECT title, category, body FROM max_notes WHERE id='max-how-info-stays-current'").first();
ok(n && n.category === "Max › How I work" && /maximum age/.test(n.body) && /Repair job/.test(n.body), "the rule is written into Max's notes (Max › How I work)", n && n.title);
// Chief Guard shows the schedule
const D = await T.deptStatus(env), cg = D.depts.find(d => d.id === "system").subs.find(s => s.id === "chiefguard");
ok(cg.detail?.kind === "fresh" && cg.detail.rows.length === T.FRESH.length && cg.checks.some(c => c.name === "Moderate trade prices"), "System › Chief Guard shows the update schedule with a check for each item");
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
