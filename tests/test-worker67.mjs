// 11 Dec 2026 (Mark: "AI as little as possible"): the brain's checks, self-tests and improvement review run once a night, not every 10 minutes
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); return o; } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
globalThis.fetch = async () => new Response("{}", { status: 404 });
const { __test: T } = await import(process.argv[2]);
const env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")) }; await T.srvSetting(env, "x", "1");
const get = async () => JSON.parse((await T.srvSetting(env, "max_brain_nightly")) || "null");
await T.brainCron(env, Date.parse("2026-12-11T04:10:00Z"));   // 12:10 pm Manila
ok(!(await get()), "in the day: no checks or self-tests (only new or edited notes are studied)");
await T.brainCron(env, Date.parse("2026-12-11T17:10:00Z"));   // 1:10 am Manila
const n1 = await get(); ok(n1 && n1.day === "2026-12-11", "1 am Manila: the nightly checks run", JSON.stringify(n1));
await T.brainCron(env, Date.parse("2026-12-11T17:20:00Z")); const n2 = await get();
ok(JSON.stringify(n1) === JSON.stringify(n2), "they run once a night, not again 10 minutes later", JSON.stringify(n2));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
