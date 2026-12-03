// 3 Dec 2026: System department — Chief Guard register (errors at once, warnings after 3 days), AI budget per department, backup drop alarm.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
globalThis.fetch = async () => new Response("{}", { status: 404 });
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db };
await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
const st = soft => ({ depts: [{ id: "websites", name: "Websites", subs: [{ id: "hobbyisle", name: "Hobby Isle", checks: [{ name: "Site online", ok: false, detail: "DOWN", soft: false }, { name: "Weekly page check ran", ok: false, detail: "10 days ago", soft: true }] }] }] });
const day = n => Date.UTC(2026, 11, 3 + n, 1);
ok((await T.chiefGuard(env, st(), day(0))) === 1, "day 1: the error (site down) is reported at once, the warning is not");
ok((await T.chiefGuard(env, st(), day(1))) === 0, "day 2: nothing new to report");
ok((await T.chiefGuard(env, st(), day(2))) === 1, "day 3: the warning has lasted 3 days in a row → reported once");
const R = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='chief_register'").first()).value);
ok(Object.values(R).find(r => !r.hard).days === 3, "register counts the days in a row");
await T.chiefGuard(env, { depts: [{ id: "websites", name: "Websites", subs: [{ id: "hobbyisle", name: "Hobby Isle", checks: [] }] }] }, day(3));
ok(Object.keys(JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='chief_register'").first()).value)).length === 0, "fixed problems leave the register");
const act = await db.prepare("SELECT COUNT(*) c FROM max_activity WHERE kind='chief guard'").first();
ok(act.c === 2, "Max was told twice (the error, then the 3-day warning)", act.c);
// AI budget
let n = 0; for (let i = 0; i < 4; i++) if (await T.aiAllow(env, "websites")) n++;
ok(n === 2, "Brain system: Websites may use the AI only 2 times a day", n);
// backup: a big drop is an alarm
await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
await db.prepare("CREATE TABLE IF NOT EXISTS max_memories (id TEXT PRIMARY KEY, text TEXT NOT NULL, source TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted INTEGER DEFAULT 0)").run();
for (let i = 0; i < 50; i++) await db.prepare("INSERT INTO max_notes VALUES (?,?,?,?,?,?,?,?,0)").bind("n" + i, "t" + i, "x", "[]", "b", null, 1, 1).run();
ok((await T.backupCheck(env, day(0))) === "ok", "backup count: 50 notes");
await db.prepare("UPDATE max_notes SET deleted = 1 WHERE CAST(substr(id, 2) AS INTEGER) < 20").run();
ok((await T.backupCheck(env, day(1))) === "DROP", "notes fell from 50 to 30 → alarm");
const s2 = await T.deptStatus(env), bk = s2.depts.find(d => d.id === "system").subs.find(x => x.id === "backup");
ok(bk.light === "red" && /restore/.test(bk.problems.join(" ")), "System › Backup turns red and says how to restore");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
