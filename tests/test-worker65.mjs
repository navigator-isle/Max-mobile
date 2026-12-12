// 11 Dec 2026 (Mark): Secretary › Calendar — events waiting for his OK leave by themselves when finished or past (checked every hour, no AI)
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); return o; } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
globalThis.fetch = async () => new Response("{}", { status: 404 });
const { __test: T, default: W } = await import(process.argv[2]);
const env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")) };
await T.srvSetting(env, "x", "1");
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), set = (k, v) => T.srvSetting(env, k, JSON.stringify(v));
const todo = `<p>☐ Renew the bridge chart folio (due ${day(5)})</p><p>☑ Email: tell Claude when Max makes a mistake (due ${day(2)})</p>`;
const notes = [{ id: "t", title: "To-do list", category: "To-do", body: todo }];
await set("apps_state", { passage: { stage: "production" }, quickdraft: { stage: "closed" } });
await set("dept_dates", [{ date: day(2), text: "Email: tell Claude when Max makes a mistake", from: "library" }, { date: day(3), text: "Passage Planner: 14 days of closed testing done — apply for production", from: "apps" },
  { date: day(4), text: "Quick Draft: 14 days of closed testing done — apply for production", from: "apps" }, { date: day(-5), text: "Google Play: check the PLAY_SERVICE_ACCOUNT", from: "library" }, { date: day(6), text: "Facebook post: MLC 2006", from: "advertising" }]);
await T.deptDates(env, { notes });
const D = JSON.parse(await T.srvSetting(env, "dept_dates")), txt = D.map(d => d.text).join(" | ");
ok(!/tell Claude/.test(txt), "a ticked to-do is no longer a date", txt);
ok(!/Passage Planner/.test(txt) && /Quick Draft/.test(txt), "an app already in production drops its closed-test date; an app still in closed test keeps it", txt);
ok(!/PLAY_SERVICE/.test(txt) && /Renew the bridge chart folio/.test(txt) && /Facebook post/.test(txt), "past dates go; open to-dos and other departments' dates stay", txt);
const k = d => d.date + "|" + d.text.toLowerCase();
await set("sec_cal_pending", [{ key: day(2) + "|email: tell claude when max makes a mistake", date: day(2), text: "Email: tell Claude…" }, { key: day(-5) + "|google play: check the play_service_account", date: day(-5), text: "Google Play…" }, ...D.map(d => ({ key: k(d), date: d.date, text: d.text }))]);
const left = await T.secCalPrune(env);
ok(left.length === D.length && left.every(x => D.some(d => k(d) === x.key)), "waiting-for-OK list keeps only events still open and not past", JSON.stringify(left.map(x => x.text)));
await set("sec_cal_pending", [{ key: "x|old", date: day(-1), text: "old" }]);
const ps = []; await W.scheduled({ cron: "*/10 * * * *", scheduledTime: Date.parse(new Date().toISOString().slice(0, 13) + ":20:00Z") }, env, { waitUntil: x => ps.push(x) }); await Promise.allSettled(ps);
ok(JSON.parse(await T.srvSetting(env, "sec_cal_pending")).length === 0, "the hourly run cleans the list (even with Google Calendar not linked)");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
