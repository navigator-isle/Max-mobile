// 8 Dec 2026: Risk trade — hourly trend desk (BTC and SOL): buy on a 2-day/10-day average cross above the 33-day average, sell on the cross back or a 6×ATR trailing stop. Replaced 1-second scalping.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const H = 3600e3, t0 = Date.UTC(2026, 9, 1);
// synthetic hourly prices: 1200 h drifting down (no uptrend → no trade), a steady climb to 130 (uptrend), then a fall to 105
const bars = []; for (let k = 0; k < 1500; k++) { let c = 100 - k * 0.003 + Math.sin(k / 5) * 0.3; if (k >= 1200 && k < 1400) c = 96.4 + (k - 1200) * 0.17; if (k >= 1400) c = 130 - (k - 1400) * 0.25; bars.push([t0 + k * H, c]); }
globalThis.fetch = async (u) => { const x = new URL(u), st = +x.searchParams.get("startTime"), lim = +x.searchParams.get("limit");
  const rows = bars.filter(r => r[0] >= st).slice(0, lim).map(([t, c]) => [t, String(c), String(c + 0.2), String(c - 0.2), String(c), "10"]);
  return new Response(JSON.stringify(rows)); };
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db };
await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
await db.prepare("INSERT INTO max_settings VALUES ('max_scalp', ?, 1)").bind(JSON.stringify({ v: 1, opened: "2026-12-03", jid: 0, journal: [], coins: { ETH: { coin: "ETH", cash: 400, start: 431, trades: 9, wins: 2, pos: null } } })).run();
const load = async () => JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='max_scalp'").first()).value);
const now1 = t0 + 1150 * H + 60e3; let r = await T.scalpStep(env, now1), S = await load();
ok(S.v === 2 && Object.keys(S.coins).join(",") === "BTC,SOL" && S.journal.some(e => e.kind === "NOTE" && /Scalping stopped.*ETH ₱.*9 trades/.test(e.why)), "old 1-second scalping closed with its result in the journal; the trend desk starts with BTC and SOL", JSON.stringify(S.journal));
ok(!S.journal.some(e => e.kind === "BUY") && S.coins.BTC.lastT === t0 + 1149 * H, "first run: no replay of the past, it starts from the last closed hour", r);
const now2 = t0 + 1500 * H + 60e3; r = await T.scalpStep(env, now2); S = await load();
const buy = S.journal.find(e => e.coin === "BTC" && e.kind === "BUY"), sell = S.journal.find(e => e.coin === "BTC" && e.kind === "SELL");
ok(buy && /2-day average crossed above the 10-day/.test(buy.why) && /trailing stop/.test(buy.plan) && buy.px > 96 && buy.px < 112, "BUY early in the climb, with the reason and the trailing-stop plan", JSON.stringify(buy));
ok(sell && sell.at > t0 + 1400 * H && sell.pct > 0 && /trailing stop|trend turned/.test(sell.why), "SELL after the top — the winner was allowed to run, result after fees", JSON.stringify(sell));
ok(S.coins.BTC.trades === 1 && S.coins.BTC.lastT === t0 + 1499 * H, "one trade; it remembers the last hour it processed");
r = await T.scalpStep(env, now2 + 1200e3); S = await load(); ok(S.coins.BTC.trades === 1, "next run: no double trades", r);
const st = await T.deptStatus(env), risk = st.depts.find(d => d.id === "finance").subs.find(s => s.id === "fund").parts.find(s => s.id === "risk");
ok(risk && risk.info.some(x => /BTC: ₱/.test(x)) && risk.info.some(x => /Hourly trend trading/.test(x)) && risk.detail.rules.some(r => /6× its normal hourly move/.test(r)), "Finance window: Risk trade shows each coin, the new rule and the honest test", JSON.stringify(risk?.info?.slice(0, 2)));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
