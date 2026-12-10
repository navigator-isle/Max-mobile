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
ok(/imo: /.test(r) && /flag: /.test(r) && /industry: /.test(r) && /usa: /.test(r) && /registries: /.test(r), "every desk runs the same evening (not one desk a week)", r);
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
// 10 Dec 2026: flag registries read directly
const pan = `<table><tr><td>359</td><td>Guidance for the implementation and certification of the ISPS Code.</td><td>November, 2026</td><td>CIRCULARS ISPS CODE</td><td>November, 2017</td><td><a href="https://www.panamashipregistry.com/wp-content/uploads/2026/10/MMC-359-20-11-2026.pdf">Preview</a></td></tr>
<tr><td>194</td><td>Extended service intervals not exceeding 30 months for novel inflatable liferafts.</td><td>November, 2026</td><td>CIRCULARS</td><td>DECEMBER, 2008</td><td><a href="https://www.panamashipregistry.com/wp-content/uploads/2026/01/MMC-194-November-2026-CM-Rev-dccm.pdf">Preview</a></td></tr></table>`;
const P = T.sxParsePanama(pan);
ok(P.length === 2 && /^Panama MMC-359: Guidance for the implementation and certification of the ISPS Code/.test(P[0].title) && new Date(P[0].at).toISOString().slice(0, 10) === "2026-11-20" && new Date(P[1].at).toISOString().slice(0, 7) === "2026-11", "Panama circulars: number, title and the exact date from the PDF name", JSON.stringify(P.map(x => [x.title, new Date(x.at).toISOString()])));
const iri = `<article><h2><a href="https://www.register-iri.com/blog/rmi-hosts-seminar-in-hamburg/">RMI Hosts Collaborative Shipowner Seminar in Hamburg</a></h2><span>4 December 2026</span></article>
<article><h2><a href="https://www.register-iri.com/blog/new-marine-notice-on-ihm-certification/">New Marine Notice on IHM certification requirements</a></h2><span>2 December 2026</span></article><a href="https://www.register-iri.com/blog/category/registry-update/page/2/">Older posts</a>`;
const I = T.sxParseIri(iri);
ok(I.length === 1 && /IHM certification/.test(I[0].title) && new Date(I[0].at).toISOString().slice(0, 10) === "2026-12-02", "Marshall Islands: keeps rule news with its date, skips events news", JSON.stringify(I));
ok(T.sxArea({ desk: "registries", title: "Panama MMC-359", src: [["Panama Merchant Marine Circulars"]] }) === "Flag States" && T.sxArea({ desk: "registries", title: "New port limits in Singapore Strait", src: [["MPA Singapore"]] }) === "Ports & country rules", "registry news goes under Flag States; MPA port news under Ports & country rules");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
