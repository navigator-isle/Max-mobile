// 1 Dec 2026: SeaLex research team - desks read feeds, dedupe, forward to notes, check against notes, build conventions from notes.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const day = n => new Date(Date.now() - n * 864e5).toUTCString();
const rss = items => `<?xml version="1.0"?><rss><channel>${items.map(i => `<item><title>${i.t}</title><link>${i.l}</link><pubDate>${i.d}</pubDate><description><![CDATA[${i.x}]]></description></item>`).join("")}</channel></rss>`;
const imoList = `<html><a href="/en/MediaCentre/PressBriefings/Pages/Default.aspx">Home</a><a href="/en/MediaCentre/PressBriefings/Pages/MEPC-adopts-new-MARPOL-amendments.aspx">MEPC adopts new MARPOL amendments</a></html>`;
const imoPage = `<html><meta property="og:description" content="MEPC adopted MARPOL Annex VI amendments." />${(d => d.getUTCDate() + " " + d.toLocaleString("en-GB", { month: "long", timeZone: "UTC" }) + " " + d.getUTCFullYear())(new Date(Date.now() - 5 * 864e5))}</html>`;
globalThis.fetch = async (u) => { const x = new URL(u);
  if (x.host === "www.imo.org" && /MeetingSummaries/.test(x.pathname)) return new Response("<html></html>");
  if (x.host === "www.imo.org" && /Default/i.test(x.pathname)) return new Response(imoList);
  if (x.host === "www.imo.org") return new Response(imoPage);
  if (x.host === "www.ics-shipping.org") return new Response("nope", { status: 500 });
  if (x.host === "gcaptain.com") return new Response(rss([{ t: "New SOLAS rule for lifeboats announced", l: "https://gcaptain.com/a", d: day(2), x: "SOLAS amendment on lifeboat release" }, { t: "Celebrity yacht party", l: "https://gcaptain.com/b", d: day(1), x: "gossip" }, { t: "Old PSC story", l: "https://gcaptain.com/c", d: day(90), x: "PSC detention" }]));
  if (/hellenic|splash|marinelink|ship-technology/.test(x.host)) return new Response("", { status: 404 });
  return new Response("", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db };
const feed = T.sxParseFeed(rss([{ t: "A &amp; B", l: "https://x.com/1", d: day(1), x: "<p>hello</p>" }]));
ok(feed.length === 1 && feed[0].title === "A & B" && feed[0].text === "hello", "feed parser reads title, link, text", JSON.stringify(feed));
ok(T.sxParseImo(imoList).length === 1, "IMO list parser skips the home link");
// a note in Mark's notes about SOLAS, in the same format as the seeded ones
await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
await db.prepare("INSERT INTO max_notes (id,title,category,tags,body,created_at,updated_at,deleted) VALUES (?,?,?,?,?,?,?,0)").bind("n-solas", "SOLAS 1974 — Safety of Life at Sea", "Maritime › IMO › Conventions", "[]", "<h1>SOLAS</h1><h2>At a glance</h2><table><thead><tr><th>Item</th><th>Detail</th></tr></thead><tbody><tr><td>Adopted</td><td>1 Nov 1974</td></tr><tr><td>In force</td><td>25 May 1980</td></tr></tbody></table><h2>What is SOLAS</h2><ul><li>Minimum safety standards</li></ul>", 1, 1).run();
await db.prepare("INSERT INTO max_notes (id,title,category,tags,body,created_at,updated_at,deleted) VALUES (?,?,?,?,?,?,?,0)").bind("n-cook", "Adobo", "Recipes", "[]", "<p>SOLAS rice</p>", 1, 1).run();
const r1 = await T.sxDeskRun(env, "industry", { ai: false });
ok(r1.added === 1, "industry desk keeps the regulation story, drops gossip and the 90-day-old item", JSON.stringify(r1));
ok(r1.errors.length === 4, "four failing sources are reported, not hidden", JSON.stringify(r1.errors));
const r2 = await T.sxDeskRun(env, "industry", { ai: false });
ok(r2.added === 0, "second run does not add the same story twice");
const r3 = await T.sxDeskRun(env, "imo", { ai: false });
ok(r3.added === 1 && r3.errors.some(e => /IMO meeting summaries/.test(e)) && !r3.errors.some(e => /ICS/.test(e)), "IMO desk reads the page date and tolerates a source that fails (ICS removed 12 Dec 2026)", JSON.stringify(r3));
const upd = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='sx_updates'").first()).value);
const imo = upd.find(u => u.desk === "imo");
ok(imo && imo.date === (d => d.getUTCDate() + " " + d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }) + " " + d.getUTCFullYear())(new Date(Date.now() - 5 * 864e5)) && imo.official && imo.codes.includes("MARPOL"), "IMO update has page date, official flag and MARPOL tag", JSON.stringify(imo));
const note = await db.prepare("SELECT * FROM max_notes WHERE id='sealex-weekly-updates'").first();
ok(note && /SOLAS rule for lifeboats/.test(note.body) && /Maritime › SeaLex › Updates/.test(note.category), "updates are forwarded to a Max note");
const solas = await db.prepare("SELECT body FROM max_notes WHERE id='n-solas'").first();
ok(!/Recent changes/.test(solas.body), "a news-site story does not edit Mark's note");
const cook = await db.prepare("SELECT body FROM max_notes WHERE id='n-cook'").first();
ok(cook.body === "<p>SOLAS rice</p>", "unrelated notes are never touched");
// official update about SOLAS adds one line, once
await db.prepare("DELETE FROM max_settings WHERE key='sx_updates'").run();
const old = globalThis.fetch; globalThis.fetch = async (u) => /MeetingSummaries/.test(u) ? new Response("<html></html>") : /imo\.org.*Default/i.test(u) ? new Response(imoList.replace("MARPOL", "SOLAS")) : /imo\.org/.test(u) ? new Response(imoPage.replace("MARPOL", "SOLAS")) : new Response("", { status: 404 });
await T.sxDeskRun(env, "imo", { ai: false });
const solas2 = await db.prepare("SELECT body FROM max_notes WHERE id='n-solas'").first();
ok((solas2.body.match(/data-sx=/g) || []).length === 1 && /Recent changes \(SeaLex\)/.test(solas2.body), "official SOLAS update adds one 'Recent changes' line to the SOLAS note", solas2.body.slice(-300));
const v = await db.prepare("SELECT COUNT(*) c FROM max_note_versions WHERE note_id='n-solas'").first();
ok(v.c === 1, "old version of the note was kept");
globalThis.fetch = old;
const data = await T.sxData(env);
const e = data.codes.find(c => c.ab === "SOLAS");
ok(e && e.cat === "conv" && /Adopted 1 Nov 1974 · In force 25 May 1980/.test(e.yr), "convention entry is built from the note with its dates", JSON.stringify(e)?.slice(0, 300));
ok(data.updates.length >= 1 && data.runs.imo, "data endpoint gives updates and desk runs");
// weekly schedule: one desk due at a time
const runs = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='sx_runs'").first()).value);
const c = await T.sxCron(env); ok(/^(flag|usa)/.test(c), "weekly cron picks a desk that has not run yet", c);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
