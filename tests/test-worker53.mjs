// 3 Dec 2026: Advertising department — Max-Social queue, post calendar with ideas from Research, Facebook numbers, best time, comments (answers and hiding only after OK).
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const now = Date.now(), calls = { fb: [] };
const fbPosts = Array.from({ length: 7 }, (_, i) => ({ id: "p" + i, message: "Post " + i, created_time: new Date(Date.UTC(2026, 10, 2 + i * 3, i < 4 ? 12 : 1)).toISOString(), shares: { count: i < 4 ? 5 : 0 }, reactions: { summary: { total_count: i < 4 ? 40 : 3 } },
  comments: { data: i === 0 ? [{ id: "c1", message: "Does MLC apply to fishing vessels?", from: { id: "u1", name: "Juan" }, created_time: new Date(now).toISOString() }, { id: "c2", message: "Earn $500 a day, DM me on WhatsApp", from: { id: "u2", name: "Spam Bot" }, created_time: new Date(now).toISOString() }] : [] } }));
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.includes("max-social.example/api/status")) return new Response(JSON.stringify({ ok: true, problems: [], counts: { held: 1, pending: 2, scheduled: 1 }, next_posts: [{ title: "MLC 2006 at a glance", when_utc: new Date(now + 3 * 864e5).toISOString() }] }));
  if (url.includes("max-social.example/api/posts")) return new Response(JSON.stringify({ posts: [{ id: 1, title: "MLC 2006 at a glance", status: "scheduled", scheduled_at: new Date(Date.UTC(2030, 0, 5, 12)).toISOString() }, { id: 2, title: "SOLAS 1974 at a glance", status: "pending" }] }));
  if (url.includes("graph.facebook.com") && o.method === "POST") { calls.fb.push([url, String(o.body)]); return new Response(JSON.stringify({ success: true, id: "x" })); }
  if (url.includes("graph.facebook.com")) return new Response(JSON.stringify({ data: fbPosts }));
  if (url.includes("generativelanguage")) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ reply: "MLC 2006 applies to ships ordinarily engaged in commercial activities; fishing vessels are excluded (they have ILO C188)." }) }] } }] }));
  return new Response("{}", { status: 404 }); };
const { __test: T, default: W } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db, GEMINI_API_KEY: "k", MAXSOCIAL_URL: "https://max-social.example", MAXSOCIAL_TOKEN: "t", FB_PAGE_ID: "page1", FB_PAGE_TOKEN: "pt", MAX_PASSCODE: "pw", ALLOWED_ORIGIN: "https://app.example" };
await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
for (const [id, t] of [["n1", "SOLAS 1974 — Safety of Life at Sea"], ["n2", "MARPOL 73-78 — Pollution"], ["n3", "COLREG 1972 — Collisions"]]) await db.prepare("INSERT INTO max_notes VALUES (?,?,?,?,?,?,?,?,0)").bind(id, t, "Maritime › IMO › Conventions", "[]", "<p>x</p>", null, 1, 1).run();
const r = await T.advDaily(env);
ok(/Max-Social read/.test(r) && /7 page posts read/.test(r), "reads Max-Social and the Facebook page", r);
const A = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='adv_state'").first()).value);
const dates = await T.dispatchTake(env, "secretary", "date");
ok(dates.some(d => d.from_dept === "advertising" && d.payload.date === "2030-01-05" && /Facebook post: MLC 2006/.test(d.payload.text)), "post schedule goes to the Secretary's Date collector (calendar still waits for your OK)", JSON.stringify(dates));
ok(A.page.likes === 4 * 40 + 3 * 3 && A.page.shares === 20 && A.bestTime[0].slot === "Mon 20:00" || A.bestTime[0].avg > 50, "engagement counted and the best time learned (the evening posts did better)", JSON.stringify(A.bestTime));
const q = A.comments.find(c => c.id === "c1"), sp = A.comments.find(c => c.id === "c2");
ok(q.question && /fishing vessels are excluded/.test(q.draft) && sp.spam && !sp.draft, "comments: the question gets a draft answer, the spam is flagged", JSON.stringify(A.comments));
ok(calls.fb.length === 0, "nothing is answered or hidden by itself");
const st = await T.deptStatus(env), adv = st.depts.find(d => d.id === "advertising").subs[0];
ok(adv.info.some(x => /^Approved: MLC 2006 at a glance — /.test(x)) && adv.info.includes("Not yet approved: 3") && /1 approved · 3 not yet approved/.test(adv.summary || ""), "11 Dec 2026 (Mark): the window shows only this week's posts — approved titles with dates, and how many wait", JSON.stringify([adv.summary, adv.info.slice(0, 3)]));
ok(!adv.checks.some(c => /^(Posts approved|No posts held)/.test(c.name)), "no repeated post-count checks in Needs your attention (the posts themselves show Approve / Remake)", JSON.stringify(adv.checks.map(c => c.name)));
const call = async body => (await W.fetch(new Request("https://w.example/api/advertising/comment", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://app.example", "X-Max-Pass": "pw" }, body: JSON.stringify(body) }), env)).json();
await call({ id: "c1", action: "reply" }); await call({ id: "c2", action: "hide" });
ok(calls.fb.length === 2 && /c1\/comments/.test(calls.fb[0][0]) && /fishing/.test(decodeURIComponent(calls.fb[0][1].replace(/\+/g, " "))) && /is_hidden=true/.test(calls.fb[1][1]), "after Mark's OK: the answer is posted and the spam hidden", JSON.stringify(calls.fb));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
