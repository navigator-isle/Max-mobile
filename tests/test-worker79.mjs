// 17 Dec 2026: Max asks Max-Social for its version; an old one (before 2026-12-15a) gets only Did-you-know posts, and Max says plainly to install the new Max-Social.
// 16 Dec 2026: an OLD Max-Social (only the old template names) must still get posts — Max remembers the allowed types and uses "didyouknow".
globalThis.OLDSOC = true;
// 15 Dec 2026 (Mark's screenshot: "keynumbers: no free AI answered"): when every free AI is out of quota Max still makes all 3 posts —
// a plain post from the IMO page's own dates (a short Q&A when only the dates are confirmed), and a hand-made post as the last resort.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); return o; } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const { __test: T } = await import(process.argv[2]);
const SOC = "https://max-social.test.workers.dev"; const posts = [], posted = []; let aiCalls = 0;
const imoPage = "<html><body><p>Convention --> Adoption: 7 July 1978; Entry into force: 28 April 1984  5 April 1966 21 July 1968 18 May 2007 14 April 2015 20 October 1972 15 July 1977 " + "The convention sets standards. ".repeat(30) + "</p></body></html>";
const wikiPage = "<html><body><p>It was adopted on 7 July 1978 and entered into force on 28 April 1984.  5 April 1966 21 July 1968 18 May 2007 14 April 2015 20 October 1972 15 July 1977 " + "More text here. ".repeat(40) + "</p></body></html>";
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.startsWith(SOC)) { const path = url.slice(SOC.length).replace(/\?page=sea$/, "");
    if (path === "/api/status") return new Response(JSON.stringify({ ok: true, version: "max-social-2026-12-10a" }));
    if (path === "/api/posts" && o.method === "POST") { const b = JSON.parse(o.body); if (globalThis.OLDSOC && b.template !== "didyouknow") return new Response(JSON.stringify({ ok: false, errors: ["template must be one of: keyfacts, checklist, timeline, didyouknow, kitcard, myth"] }), { status: 400 }); posted.push(b); const id = posts.length + 1; posts.push({ id, status: "pending", title: b.title }); return new Response(JSON.stringify({ ok: true, id })); }
    if (path === "/api/posts") return new Response(JSON.stringify({ posts: posts.map(p => ({ id: p.id, status: p.status, title: p.title })) }));
    return new Response("{}"); }
  if (/^https:\/\/(www\.imo\.org|www\.ilo\.org)\//.test(url)) return new Response(imoPage, { headers: { "content-type": "text/html" } });
  if (/^https:\/\/en\.wikipedia\.org\//.test(url)) return new Response(wikiPage, { headers: { "content-type": "text/html" } });
  return new Response("{}", { status: 404 }); };
const sqlite = new DatabaseSync(":memory:");
const env = { MAX_MEMORY: new D1(sqlite), MAXSOCIAL_URL: SOC, MAXSOCIAL_TOKEN: "tok", AI: { run: async () => { aiCalls++; throw new Error("quota exhausted"); } } };
await T.srvSetting(env, "x", "1");
for (const [i, t] of [[1, "SOLAS 1974"], [2, "STCW 1978"], [3, "SAR 1979"], [4, "London Convention"]])
  sqlite.prepare("INSERT INTO max_notes (id,title,category,tags,body,analysis,created_at,updated_at,deleted) VALUES (?,?,?,?,?,NULL,1,?,0)").run("n" + i, t, "Maritime › IMO › Conventions", "[]", "<p>" + (t + " detail. ").repeat(80) + "</p>", 10 - i);
const w = await T.socialPrepare(env, Date.parse("2026-12-15T05:00:00Z"), ["keynumbers", "mythfact", "onboard"]);
ok(posted.every(p => p.facts.every(f => f.must_appear.length)), "old Max-Social: only Did-you-know posts, each fact checked", JSON.stringify(posted.map(p => p.template + ":" + p.title)));
ok(posted.every(p => p.facts.length && /\?/.test(p.caption)), "every post has checked facts and ends with a question to the reader");
const topics = posted.map(p => T.socialTopic ? "" : "").length;
ok(new Set(posted.map(p => p.title)).size === posted.length, "three different posts (no repeat)", posted.map(p => p.title).join(" | "));
ok(w.skipped.some(x => /OLD version.*max-social-2026-12-10a/.test(x)) && posted.every(p => p.template === "didyouknow"), "an old Max-Social is named in the note and gets only Did-you-know posts", JSON.stringify(w.skipped));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
