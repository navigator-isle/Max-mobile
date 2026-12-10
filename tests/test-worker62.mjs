// 10 Dec 2026 (Mark): SeaLex scans every source every evening and emails only the updates issued that day, grouped IMO / Ports & country rules / Flag States.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { for (const s of st) await s.run(); } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const hrs = n => new Date(Date.now() - n * 36e5).toUTCString();
const rss = items => `<?xml version="1.0"?><rss><channel>${items.map(i => `<item><title>${i.t}</title><link>${i.l}</link><pubDate>${i.d}</pubDate><description>${i.x}</description></item>`).join("")}</channel></rss>`;
const hit = {};
globalThis.fetch = async (u) => { const x = new URL(u); hit[x.host] = (hit[x.host] || 0) + 1;
  if (x.host === "www.gov.uk") return new Response(rss([{ t: "MCA issues new port State inspection guidance", l: "https://www.gov.uk/a", d: hrs(5), x: "Port State control guidance for UK ports" }, { t: "MCA annual report", l: "https://www.gov.uk/old", d: hrs(24 * 10), x: "old" }]));
  if (x.host === "www.tokyo-mou.org") return new Response(rss([{ t: "Panama flag registry: new circular on tanker age", l: "https://www.tokyo-mou.org/p", d: hrs(3), x: "Panama registry" }]));
  if (x.host === "gcaptain.com") return new Response(rss([{ t: "IMO MSC adopts SOLAS amendments", l: "https://gcaptain.com/s", d: hrs(2), x: "SOLAS amendment adopted by MSC" }]));
  return new Response("", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db };
await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
ok(T.sxArea({ desk: "imo", title: "x" }) === "IMO" && T.sxArea({ desk: "industry", title: "Liberia registry warns on certificates" }) === "Flag States" && T.sxArea({ desk: "usa", title: "USCG rule" }) === "Ports & country rules", "each update is put in IMO, Ports & country rules or Flag States");
const now = Date.now();
const r = await T.sxDaily(env, now);
ok(/imo: /.test(r) && /flag: /.test(r) && /industry: /.test(r) && /usa: /.test(r), "every desk runs the same evening (not one desk a week)", r);
ok(hit["www.gov.uk"] === 1 && hit["gcaptain.com"] === 1 && hit["www.tokyo-mou.org"] === 1, "all sources were scanned", JSON.stringify(hit));
ok(/not emailed \(Gmail isn't connected\)/.test(r), "without Gmail it says so, and keeps the updates for the next try", r);
const all = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='sx_updates'").first()).value);
const b = T.sxEmailBody(all, now - 864e5, now + 1000);
ok(b.fresh.length === 3 && !b.fresh.some(u => /annual report/.test(u.title)), "the email has only updates issued in the last day (10-day-old item left out)", b.fresh.map(u => u.title).join(" | "));
ok(/^SeaLex updates today: /.test(b.subject) && /IMO \(1\)/.test(b.text) && /FLAG STATES \(1\)/.test(b.text) && /PORTS & COUNTRY RULES \(1\)/.test(b.text), "grouped IMO / Ports & country rules / Flag States", b.text.slice(0, 400));
ok(/Source: /.test(b.text) && /turn off SeaLex emails/.test(b.text), "each update has its source; the email says how to stop them");
ok(T.sxEmailBody(all, now + 500, now + 1000).fresh.length === 0, "updates already emailed are not sent again");
const r2 = await T.sxDaily(env, now + 36e5);
ok(/imo: ran today/.test(r2), "a second run the same day does not scan again", r2);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
