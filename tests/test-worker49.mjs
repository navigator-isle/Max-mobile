// 3 Dec 2026: Risk trade — crypto scalping desk replays real 1-second prices every 20 minutes (virtual money), strict cut-loss, trailing stop.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const now = Date.UTC(2026, 11, 3, 12, 0, 0), start = now - 1200e3;
// synthetic second prices: flat at 100 with low volume, then a breakout to 101 on big volume, a run up to 102, then a drop that hits the trailing stop
const sec = []; for (let t = start; t < now; t += 1000) { const k = (t - start) / 1000; let c = 100 + (k % 10) * 0.001, v = 1;
  if (k >= 300 && k < 600) { c = 101 + (k - 300) * 0.01; v = 10; } if (k >= 600) { c = 102; v = 1; } sec.push([t, c, c + 0.0005, c - 0.0005, c, v]); }
globalThis.fetch = async (u) => { const x = new URL(u), st = +x.searchParams.get("startTime"), lim = +x.searchParams.get("limit");
  if (x.searchParams.get("interval") === "1m") return new Response(JSON.stringify(Array.from({ length: 60 }, (_, i) => [st + i * 60e3, "100", "100.01", "99.99", "100", "60"])));
  const rows = sec.filter(r => r[0] >= st).slice(0, lim).map(r => [r[0], String(r[1]), String(r[2]), String(r[3]), String(r[4]), String(r[5])]);
  return new Response(JSON.stringify(rows)); };
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db };
const r = await T.scalpStep(env, now);
ok(/BTC: 1199 s replayed/.test(r) && /ETH: 1199 s replayed/.test(r), "20 minutes of 1-second prices replayed for BTC and ETH", r);
const S = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='max_scalp'").first()).value);
const buy = S.journal.find(e => e.coin === "BTC" && e.kind === "BUY"), sell = S.journal.find(e => e.coin === "BTC" && e.kind === "SELL");
ok(buy && /15-minute high/.test(buy.why) && /cut-loss/.test(buy.plan), "BUY on the breakout with its reason and cut-loss plan (rationale card)", JSON.stringify(buy));
ok(sell && /trailing stop/.test(sell.why) && sell.pct > 0, "SELL by the trailing stop after riding the winner, with result after fees", JSON.stringify(sell));
ok(S.coins.BTC.trades === 1 && S.coins.BTC.lastT === now - 2000, "one trade counted; it remembers where it stopped");
const r2 = await T.scalpStep(env, now + 1200e3);
ok(/BTC/.test(r2) && JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='max_scalp'").first()).value).coins.BTC.trades === 1, "next run continues from where it stopped (no double trades)", r2);
const st = await T.deptStatus(env), risk = st.depts.find(d => d.id === "finance").subs.find(s => s.id === "fund").parts.find(s => s.id === "risk");
ok(risk && risk.info.some(x => /BTC: ₱/.test(x)) && risk.info.some(x => /lost 9%/.test(x)), "Finance window: Risk trade shows each coin and the honest test result");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
