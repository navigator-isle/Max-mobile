// 3 Dec 2026: Apps department — stages, release checklist (12 testers × 14 days), privacy page check, Play reviews with reply drafts that wait for OK, crash rate.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const pem = "-----BEGIN PRIVATE KEY-----\n" + Buffer.from(await crypto.subtle.exportKey("pkcs8", kp.privateKey)).toString("base64") + "\n-----END PRIVATE KEY-----\n";
const calls = { replies: [] }; let privacyUp = true;
const pkgsRead = new Set();
globalThis.fetch = async (u, o = {}) => { const url = String(u); const pm = /applications\/([\w.]+)\//.exec(url) || /apps\/([\w.]+)\//.exec(url); if (pm) pkgsRead.add(pm[1]);
  if (url.includes("com.markjun.quickdraft")) return new Response(JSON.stringify({ error: { message: "The caller does not have permission" } }), { status: 403 });   // 10 Dec 2026: Quick Draft not shared with Max's service account
  if (/\/edits$/.test(url) && o.method === "POST") return new Response(JSON.stringify({ id: "e1" }));
  if (/\/edits\/e1\/tracks$/.test(url)) return new Response(JSON.stringify({ tracks: [{ track: "internal", releases: [{ status: "completed" }] }, { track: "production", releases: [{ status: "completed" }] }] }));
  if (/\/edits\/e1$/.test(url)) return new Response("", { status: 204 });
  if (url.includes("privacy.html")) return new Response("ok", { status: privacyUp ? 200 : 404 });
  if (url.includes("oauth2.googleapis.com/token")) return new Response(JSON.stringify({ access_token: "pt", expires_in: 3600 }));
  if (url.includes(":reply")) { calls.replies.push(JSON.parse(o.body)); return new Response("{}"); }
  if (url.includes("/reviews?")) return new Response(JSON.stringify({ reviews: [{ reviewId: "r1", authorName: "Capt. Reyes", comments: [{ userComment: { text: "Great ETA calculator but the map is slow", starRating: 4 } }] }] }));
  if (url.includes("crashRateMetricSet:query")) return new Response(JSON.stringify({ rows: [{ metrics: [{ metric: "crashRate", decimalValue: { value: "0.004" } }, { metric: "distinctUsers", decimalValue: { value: "37" } }] }] }));
  if (url.includes("generativelanguage")) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ reply: "Thank you! We are making the map faster." }) }] } }] }));
  return new Response("{}", { status: 404 }); };
const { __test: T, default: W } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db, PLAY_SERVICE_ACCOUNT: JSON.stringify({ client_email: "max@x.iam.gserviceaccount.com", private_key: pem }), GEMINI_API_KEY: "k", MAX_PASSCODE: "pw", ALLOWED_ORIGIN: "https://app.example" };
await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
const r = await T.appsDaily(env);
const S = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='apps_state'").first()).value);
ok(S.passage.privacyOk === true && S.passage.steps.privacy > 0, "privacy policy page checked and ticked on the checklist");
ok(S.passage.reviews?.[0]?.stars === 4 && /map is slow/.test(S.passage.reviews[0].text) && /faster/.test(S.passage.reviews[0].draft), "new store review read and a reply drafted (not posted)", JSON.stringify(S.passage.reviews));
ok(Math.abs(S.passage.crash.rate - 0.004) < 1e-9 && S.passage.crash.users === 37, "crash rate read from Android vitals", JSON.stringify(S.passage.crash));
ok(pkgsRead.has("com.markjun.quickdraft") && pkgsRead.has("app.passageplanner.navigation"), "Quick Draft is read from Google Play too (package com.markjun.quickdraft, 5 Dec 2026)", [...pkgsRead].join(","));
ok(calls.replies.length === 0, "no reply is posted by itself");
const st = await T.deptStatus(env), ap = st.depts.find(d => d.id === "apps"), pp = ap.subs.find(x => x.id === "passage");
{ const S1 = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='apps_state'").first()).value).passage;
  ok(S1.stage === "production" && S1.stageFrom === "Google Play" && Object.values(S1.steps).every(Boolean) && !pp.info.some(x => /Stage:|Release checklist/.test(x)) && /Live on Google Play/.test(pp.summary) && pp.checks.some(c => /Crash rate/.test(c.name) && c.ok), "10 Dec 2026: stage read from Google Play (Production); a finished stage and checklist are not shown; crash rate", JSON.stringify([S1.stage, S1.stageFrom, pp.summary, pp.info.slice(0, 3)])); }
ok(!pp.actions.some(a => /Stage →|Done:|Undo:/.test(a.label)), "no Stage / Done / Undo buttons any more (Mark, 10 Dec 2026)", JSON.stringify(pp.actions.map(a => a.label)));
{ const qd = ap.subs.find(x => x.id === "quickdraft"), c = qd.checks.find(c => /Google Play connection/.test(c.name));
  ok(!qd.checks.some(c => /Installs and revenue/.test(c.name)) && pp.checks.some(c => /Installs and revenue/.test(c.name)), "11 Dec 2026: the reports item shows only for the live app (Passage Planner), not for Quick Draft still being built");
  ok(c && /403/.test(c.detail) && /Users and permissions/.test(c.fix) && /24 hours/.test(c.fix) && /com\.markjun\.quickdraft/.test(c.fix), "Quick Draft's Play 403 comes with what to do (give the service account access, or ignore until it is on Play)", JSON.stringify(c)); }
const post = pp.actions.find(a => /Post reply/.test(a.label));
ok(post && pp.info.some(x => /reply draft/.test(x)), "window: the review with its draft and a Post reply button");
const call = async body => (await W.fetch(new Request("https://w.example/api/apps/update", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://app.example", "X-Max-Pass": "pw" }, body: JSON.stringify(body) }), env)).json();
await call(post.body);
ok(calls.replies.length === 1 && /faster/.test(calls.replies[0].replyText), "after Mark taps Post reply, the reply is sent to Google Play");
// (10 Dec 2026: the manual Stage / Done buttons were removed — the stage comes from Google Play)
privacyUp = false; await T.appsDaily(env);
const st3 = await T.deptStatus(env); ok(st3.depts.find(d => d.id === "apps").subs[0].light === "red", "privacy page down → the Guard turns Passage Planner red");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
