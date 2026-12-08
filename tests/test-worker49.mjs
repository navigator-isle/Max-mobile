// 8 Dec 2026: Risk trade — 3 crypto books of ₱100,000: hourly trend (BTC and SOL), weekly rotation (top 3 of 10 coins), hold Bitcoin. Trend desk: buy on a 2-day/10-day average cross above the 33-day average, sell on the cross back or a 6×ATR trailing stop. Replaced 1-second scalping.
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
const MOM = {BTC: 0.002, ETH: 0.006, XRP: 0.004, BCH: -0.002, LTC: 0.001, BNB: 0.005, ADA: -0.001, TRX: 0.0005, XLM: 0, ETC: -0.003};   // daily drift: ETH, BNB, XRP strongest
globalThis.fetch = async (u) => { const x = new URL(u), st = +x.searchParams.get("startTime"), lim = +x.searchParams.get("limit");
  if (x.searchParams.get("interval") === "1d") { const c0 = x.searchParams.get("symbol").replace("USDT", ""), d0 = Math.floor(st / 864e5) * 864e5;
    return new Response(JSON.stringify(Array.from({ length: lim }, (_, i) => { const c = 100 * Math.exp((MOM[c0] ?? 0) * i); return [d0 + i * 864e5, String(c), String(c), String(c), String(c), "1"]; }))); }
  const rows = bars.filter(r => r[0] >= st).slice(0, lim).map(([t, c]) => [t, String(c), String(c + 0.2), String(c - 0.2), String(c), "10"]);
  return new Response(JSON.stringify(rows)); };
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db };
await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
await db.prepare("INSERT INTO max_settings VALUES ('max_scalp', ?, 1)").bind(JSON.stringify({ v: 1, opened: "2026-12-03", jid: 0, journal: [], coins: { ETH: { coin: "ETH", cash: 400, start: 431, trades: 9, wins: 2, pos: null } } })).run();
const load = async () => JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='max_scalp'").first()).value);
const now1 = t0 + 1150 * H + 60e3; let r = await T.scalpStep(env, now1), S = await load();
ok(S.v === 3 && Object.keys(S.coins).join(",") === "BTC,SOL" && Math.round(S.coins.BTC.startPhp) === 50000 && S.journal.some(e => e.kind === "NOTE" && /Earlier risk desk closed.*ETH ₱.*9 trades/.test(e.why)), "old desk closed with its result in the journal; 3 books start (trend BTC + SOL ₱50,000 each)", JSON.stringify(S.journal[0]));
ok(Object.keys(S.rot.hold).sort().join(",") === "BNB,ETH,XRP" && S.journal.filter(e => e.book === "rot" && e.kind === "BUY").length === 3 && S.journal.some(e => e.book === "rot" && /3 strongest of 10 big coins/.test(e.why)), "rotation: buys the 3 strongest coins over 4 weeks (ETH, BNB, XRP) while Bitcoin is above its 100-day average", JSON.stringify(Object.keys(S.rot.hold)));
ok(S.hodl && S.journal.some(e => e.book === "hodl" && e.kind === "BUY" && /yardstick/.test(e.why)), "hold Bitcoin: bought once as the yardstick");
ok(!S.journal.some(e => e.kind === "BUY" && !e.book) && S.coins.BTC.lastT === t0 + 1149 * H, "first run: no replay of the past, it starts from the last closed hour", r);
const now2 = t0 + 1500 * H + 60e3; r = await T.scalpStep(env, now2); S = await load();
const buy = S.journal.find(e => e.coin === "BTC" && e.kind === "BUY" && !e.book), sell = S.journal.find(e => e.coin === "BTC" && e.kind === "SELL" && !e.book);
ok(buy && /2-day average crossed above the 10-day/.test(buy.why) && /trailing stop/.test(buy.plan) && buy.px > 96 && buy.px < 112, "BUY early in the climb, with the reason and the trailing-stop plan", JSON.stringify(buy));
ok(sell && sell.at > t0 + 1400 * H && sell.pct > 0 && /trailing stop|trend turned/.test(sell.why), "SELL after the top — the winner was allowed to run, result after fees", JSON.stringify(sell));
ok(S.coins.BTC.trades === 1 && S.coins.BTC.lastT === t0 + 1499 * H, "one trade; it remembers the last hour it processed");
r = await T.scalpStep(env, now2 + 1200e3); S = await load(); ok(S.coins.BTC.trades === 1, "next run: no double trades", r);
const st = await T.deptStatus(env), risk = st.depts.find(d => d.id === "finance").subs.find(s => s.id === "fund").parts.find(s => s.id === "risk");
ok(risk && risk.detail.books.map(b => b.id).join(",") === "trend,rot,hodl" && risk.info.some(x => /Rotation \(top 3 of 10 coins\): ₱/.test(x)) && risk.detail.rules.some(r => /ROTATION/.test(r)) && risk.detail.rules.some(r => /6× its normal hourly move/.test(r)), "Finance window: the 3 books with money and change, and each book's rule", JSON.stringify(risk?.info?.slice(0, 4)));
const wk = S.rot.week; r = await T.scalpStep(env, now2 + 2400e3); S = await load(); ok(S.rot.week === wk && S.journal.filter(e => e.book === "rot").length === 3, "rotation trades only once a week");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
