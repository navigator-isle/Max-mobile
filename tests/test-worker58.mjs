// 8 Dec 2026 (Mark: "why is the All about sea page not posting?"): the post-drafting part was never in this Max — it only read the queue.
// Now Max drafts 3 posts from IMO/ILO notes and sends them to Max-Social (Mark still approves each one); held posts → memory.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); return o; } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const SOC = "https://max-social.test.workers.dev"; let posts = [], posted = [], firstTry = true, aiCalls = 0;
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.startsWith(SOC)) { const path = url.slice(SOC.length).replace(/\?page=sea$/, "");
    if (path === "/api/status") return new Response(JSON.stringify({ ok: true, version: "max-social-2026-12-15a", problems: [], counts: { pending: posts.length } }));
    if (path === "/api/posts" && o.method === "POST") { const b = JSON.parse(o.body); posted.push({ b, auth: o.headers.Authorization });
      if (firstTry) { firstTry = false; return new Response(JSON.stringify({ ok: false, errors: ["title is too long"] }), { status: 400 }); }
      const id = posts.length + 1; posts.push({ id, status: id === 1 ? "held" : "pending", title: b.title, hold_reasons: ["Fact 1: imo.org: not found on page: 23 February 2006"] }); return new Response(JSON.stringify({ ok: true, id })); }
    if (path === "/api/posts") return new Response(JSON.stringify({ posts: posts.map(p => ({ id: p.id, status: p.status, title: p.title })) }));
    const m = path.match(/^\/api\/posts\/(\d+)$/); if (m) return new Response(JSON.stringify(posts[m[1] - 1])); }
  if (/^https:\/\/(www\.imo\.org|www\.ilo\.org|en\.wikipedia\.org)\//.test(url)) return new Response("<html><body><p>" + "The convention was adopted on 1 November 1974 and is known worldwide. ".repeat(12) + "</p></body></html>", { headers: { "content-type": "text/html" } });   // 11 Dec 2026: Max opens the source pages himself
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const sqlite = new DatabaseSync(":memory:");
const env = { MAX_MEMORY: new D1(sqlite), MAXSOCIAL_URL: SOC, MAXSOCIAL_TOKEN: "tok",
  AI: { run: async (m, req) => { aiCalls++; const tpl = /Template: (\w+)/.exec(req.messages[1].content)[1];
    return { response: JSON.stringify({ post: { title: aiCalls === 1 ? "A far too long title for the picture" : tpl + " post", source_line: "Source: IMO, SOLAS", caption: "Rules. Has your ship been checked this year?", data: {}, facts: [{ text: "t", must_appear: ["1974"], sources: ["https://www.imo.org/x", "https://en.wikipedia.org/y"] }] } }) }; } } };
await T.srvSetting(env, "x", "1");
for (const [i, t, c] of [[21, "6 Nov 2026 IMO Council 138 reaffirms that straits must stay open", "Maritime › IMO › News"], [22, "5 Nov 2026 New tanker strikes", "Maritime › IMO › Conventions"], [1, "SOLAS 1974", "Maritime › IMO › Conventions"], [2, "MLC 2006", "Maritime › ILO › Conventions"], [3, "STCW 1978", "Maritime › IMO › Conventions"], [4, "Pasta", "Food"], [11, "COLREG 1972", "Maritime › IMO › Conventions"], [12, "ISPS Code", "Maritime › IMO › Codes"], [13, "FAL 1965", "Maritime › IMO › Conventions"], [14, "Load Lines 1966", "Maritime › IMO › Conventions"], [15, "BWM 2004", "Maritime › IMO › Conventions"], [16, "IMDG Code", "Maritime › IMO › Codes"]])
  sqlite.prepare("INSERT INTO max_notes (id,title,category,tags,body,analysis,created_at,updated_at,deleted) VALUES (?,?,?,?,?,NULL,1,?,0)").run("n" + i, t, c, "[]", "<p>" + (t + " detail. ").repeat(80) + "</p>", 10 - i);
const tue10 = Date.parse("2026-12-08T19:45:00Z"), tue5 = Date.parse("2026-12-08T05:45:00Z");
let out = await T.socialCron(env, Date.parse("2026-12-05T05:45:00Z")); let wk = JSON.parse(await T.srvSetting(env, "max_srv_social_week"));
ok(/All About Sea prepared 3/.test(out) && wk.ids.length === 3, "11 Dec 2026: posts missing → Max drafts at once, any hour; first batch: 3 posts sent to the review page", out + JSON.stringify(wk));
out = await T.socialCron(env, tue10); ok(/All About Sea ready: 3/.test(out), "the next hour: 3 ready → no AI, nothing new", out);
ok(posted.length === 4 && posted[0].auth === "Bearer tok" && posted.map(p => p.b.template).join() === "didyouknow,didyouknow,keynumbers,mythfact", "a refused layout is fixed and resent; the 3 posts are different types (15 Dec 2026: Did you know?, Key numbers, Myth or fact)", posted.map(p => p.b.template).join());
ok(posted.every(p => !/Pasta/.test(JSON.stringify(p))), "only IMO/ILO maritime notes are used");
const mem = sqlite.prepare("SELECT text FROM max_memories").all().filter(m => /Max-Social held/.test(m.text));
ok(mem.length === 1 && /Cause: Fact 1/.test(mem[0].text) && /Nothing was posted/.test(mem[0].text), "held post: cause + fix saved in Max's memory", JSON.stringify(mem));
const before = aiCalls; out = await T.socialCron(env, Date.parse("2026-12-09T19:45:00Z")); ok(aiCalls === before && /ready: 3/.test(out), "3 ready → no new drafts", out);
out = await T.socialCron(env, Date.parse("2026-12-12T22:45:00Z")); ok(/All About Sea ready: 3/.test(out), "3 posts already ready → nothing new (Max keeps 3 ready, any day)", out);
// 11 Dec 2026 (Mark: "why is my post slow to create")
ok(posted.slice(1).every(p => p.b.facts.every(f => f.sources.length === 2 && /imo\.org|ilo\.org/.test(f.sources[0]) && /wikipedia/.test(f.sources[1]))), "every fact is sourced from the pages Max opened: the IMO/ILO page + a second website", JSON.stringify(posted[1].b.facts));
ok(posted.every(p => !/IMO Council|tanker strikes/.test(JSON.stringify(p))), "news and update notes are never used for “Did you know?”");
// reject (or a post going out) → fewer than 3 ready → Max writes a new one at once (9 Dec 2026: drafting was only on Saturdays)
{ posts[1].status = "skipped"; const n0 = posted.length, w = await T.socialFill(env, Date.parse("2026-12-10T03:00:00Z"), true);
  ok(w.made.length === 1 && posted.length === n0 + 1, "one post rejected → one new post written right away, back to 3 ready", JSON.stringify(w)); }
// 8 Dec 2026: Cloudflare blocks Worker → workers.dev of the same account (404) → Max uses the Service binding MAXSOCIAL when it exists
{ const seen = []; const env2 = { ...env, MAXSOCIAL_URL: "https://max-social.mjgaly-mg.workers.dev/review", MAXSOCIAL: { fetch: async (u, o) => { seen.push([String(u), o.headers.Authorization]); return new Response(JSON.stringify({ posts: [] })); } } };
  const r = await T.socialApi(env2, "/api/posts");
  ok(r.status === 200 && seen[0][0] === "https://max-social/api/posts" && seen[0][1] === "Bearer tok", "with the binding, calls go through it (not the blocked workers.dev address), with the password", JSON.stringify(seen)); }
// 8 Dec 2026: no look-alike posts — topic (STCW, SOLAS…) compared, not just the note
ok(T.socialTopic("STCW 1978 at a glance") === T.socialTopic("STCW Code: watchkeeping") && T.socialTopic("Load Lines 1966") === T.socialTopic("International Convention on Load Lines") && T.socialTopic("MLC 2006") !== T.socialTopic("SOLAS 1974"), "topics: STCW = STCW, Load Lines = Load Line, MLC ≠ SOLAS");
{ for (const [i, t] of [[5, "STCW Code part A"], [6, "STCW Manila amendments"], [7, "MARPOL Annex VI"], [8, "ISM Code"]]) sqlite.prepare("INSERT INTO max_notes (id,title,category,tags,body,analysis,created_at,updated_at,deleted) VALUES (?,?,?,?,?,NULL,1,?,0)").run("n" + i, t, "Maritime › IMO › Conventions", "[]", "<p>" + (t + " detail. ").repeat(80) + "</p>", 20 - i);
  const before = posted.length; posts.length = 0; posts.push({ id: 90, status: "scheduled", title: "STCW 1978 at a glance" }); await T.srvSetting(env, "max_srv_social_week", "null"); await T.srvSetting(env, "max_srv_social_used", "[]");
  const w = await T.socialPrepare(env, Date.parse("2026-12-19T08:45:00Z"), ["keyfacts", "checklist", "timeline"]), topics = posted.slice(before).map(p => T.socialTopic(p.b.title || "")), notesUsed = Object.values(w.notes).map(T.socialTopic);
  ok(!notesUsed.includes("STCW") && new Set(notesUsed).size === notesUsed.length && notesUsed.length >= 2, "a batch never repeats a topic, and skips topics already scheduled or used in the last 3 weeks (STCW)", JSON.stringify(notesUsed)); }
{ const env3 = { ...env, MAXSOCIAL: { fetch: async () => new Response("not found", { status: 404 }) } };
  const r = await T.socialApi(env3, "/api/posts"); ok(r.status === 200 && Array.isArray(r.j.posts), "binding answers 404 → Max tries the address too (whichever works is used)", String(r.status)); }
// a post day close with no post ready → Max drafts at once, even in the day
{ for (const p of posts) p.status = "posted"; const out2 = await T.socialCron(env, Date.parse("2026-12-10T06:00:00Z"));
  ok(/All About Sea prepared [1-9]/.test(out2), "posts gone (posted or rejected) → Max drafts again the same hour", out2); }
// facts that do not agree with the sources → Max tries other notes, and tries again the next hour (not only once a day)
{ for (const p of posts) p.status = "posted"; const W0 = JSON.parse(await T.srvSetting(env, "max_srv_social_week")); W0.triesDay = "2026-12-10"; W0.tries = 3; await T.srvSetting(env, "max_srv_social_week", JSON.stringify(W0));
  const out3 = await T.socialCron(env, Date.parse("2026-12-10T08:00:00Z")); ok(/All About Sea prepared [1-9]/.test(out3), "after 3 tries in a day Max still tries again (up to 8 a day)", out3); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
