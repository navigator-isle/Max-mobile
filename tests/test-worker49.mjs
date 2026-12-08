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
ok(S.gtr && S.gtr.day && S.gtr.sma > 0 && (S.gtr.qty > 0) === (S.gtr.lastPx > S.gtr.sma), "gold trend (PAXG): owns gold only while its daily close is above the 200-day average", JSON.stringify(S.gtr));
ok(!S.journal.some(e => e.kind === "BUY" && !e.book) && S.coins.BTC.lastT === t0 + 1149 * H, "first run: no replay of the past, it starts from the last closed hour", r);
const now2 = t0 + 1500 * H + 60e3; r = await T.scalpStep(env, now2); S = await load();
const buy = S.journal.find(e => e.coin === "BTC" && e.kind === "BUY" && !e.book), sell = S.journal.find(e => e.coin === "BTC" && e.kind === "SELL" && !e.book);
ok(buy && /2-day average crossed above the 10-day/.test(buy.why) && /trailing stop/.test(buy.plan) && buy.px > 96 && buy.px < 112, "BUY early in the climb, with the reason and the trailing-stop plan", JSON.stringify(buy));
ok(sell && sell.at > t0 + 1400 * H && sell.pct > 0 && /trailing stop|trend turned/.test(sell.why), "SELL after the top — the winner was allowed to run, result after fees", JSON.stringify(sell));
ok(S.coins.BTC.trades === 1 && S.coins.BTC.lastT === t0 + 1499 * H, "one trade; it remembers the last hour it processed");
r = await T.scalpStep(env, now2 + 1200e3); S = await load(); ok(S.coins.BTC.trades === 1, "next run: no double trades", r);
const st = await T.deptStatus(env), risk = st.depts.find(d => d.id === "finance").subs.find(s => s.id === "fund").parts.find(s => s.id === "risk");
ok(risk && risk.detail.books.map(b => b.id).join(",") === "trend,rot,pm,pb,gtr,ur,uo,ub,ud,hodl" && risk.detail.books.every(b => ["Crypto", "PSE", "Commodities", "US stocks"].includes(b.cat)) && risk.info.some(x => /Rotation \(top 3 of 10 coins\): ₱/.test(x)) && risk.detail.rules.some(r => /ROTATION/.test(r)) && risk.detail.rules.some(r => /6× its normal hourly move/.test(r)), "Finance window: the 6 books by category (Crypto, PSE, Commodities) with money and change, and each book's rule", JSON.stringify(risk?.info?.slice(0, 4)));
const wk = S.rot.week; r = await T.scalpStep(env, now2 + 2400e3); S = await load(); ok(S.rot.week === wk && S.journal.filter(e => e.book === "rot").length === 3, "rotation trades only once a week");
// PSE risk books (8 Dec 2026): momentum (1 stock, 6-month strength, PSEi filter, 15% trailing stop) and burst (+5% day on 3× value, hold 20 days)
{ const P = { pm: { cash: 100000, start: 100000, hold: {}, trades: 0, wins: 0 }, pb: { cash: 100000, start: 100000, hold: {}, trades: 0, wins: 0 } }, Jn = [], J = e => Jn.push(e);
  const list = Array.from({ length: 60 }, (_, i) => ({ sym: "S" + i, c: 10, chg: 0, val: 1e7, val60: 1e8 - i * 1e6, m6: i === 7 ? 0.6 : i / 100, at: 0, common: true }));
  list[3].chg = 0.06; list[3].val = 4 * list[3].val60; list[40].chg = 0.09; list[40].val = 1e6;   // S3 bursts; S40 jumps without volume
  const scan = { list, psei: 6000, sma100: 5800 };
  T.pseRiskBooks(P, scan, "2026-12-08", 58, J);
  ok(Object.keys(P.pm.hold).join() === "S7" && Jn.some(e => e.book === "pm" && /strongest of the 30 most traded/.test(e.why)), "PSE momentum: buys the strongest of the 30 most traded stocks over 6 months (PSEi above its 100-day average)", JSON.stringify(P.pm.hold));
  ok(Object.keys(P.pb.hold).join() === "S3" && Math.round(P.pb.hold.S3.cost) === 20000, "PSE burst: buys the stock that closed +6% on 4× its normal value (₱20,000 = 1 of 5 slots); a jump without volume is ignored", JSON.stringify(Object.keys(P.pb.hold)));
  list[3].chg = 0; list[3].val = 1e7; list[7].c = 8.4;   // S7 falls 16% from its best
  for (let d = 0; d < 20; d++) T.pseRiskBooks(P, scan, "day" + d, 58, J);
  ok(!P.pb.hold.S3 && Jn.some(e => e.book === "pb" && e.kind === "SELL" && /20 trading days/.test(e.why)), "PSE burst: sold after 20 trading days");
  ok(!P.pm.hold.S7 && Jn.some(e => e.book === "pm" && e.kind === "SELL" && /15% below its best close/.test(e.why) && e.pct < 0), "PSE momentum: 15% trailing stop sells, loss shown after fees and tax");
}
// US stock books (8 Dec 2026): reversal (5 biggest 1-week losers, weekly) and rotation (5 strongest over 3 months while SPY > 200-day average)
{ const nb = () => ({ cash: 1700, start: 1700, hold: {}, trades: 0, wins: 0 }), U = { ur: nb(), uo: nb(), ub: nb(), ud: nb() }, Jn = [], J = e => Jn.push(e);
  const list = Array.from({ length: 72 }, (_, i) => ({ sym: "U" + i, c: 100, w1: (i - 36) / 100, m3: i / 100, chg: 0, vol: 1e6, avol: 1e6, sma200: 90, sma5: 101 }));
  list[10].chg = 0.07; list[10].vol = 3e6;   // U10 bursts
  let r = T.usRiskBooks(U, { list, spy: 600, sma200: 550 }, "2026-12-07", "2026-W50", 58, J);
  ok(Object.keys(U.ur.hold).join() === "U0,U1,U2,U3,U4" && Jn.some(e => e.book === "ur" && /5 biggest 1-week losers/.test(e.why)), "US reversal: buys the 5 biggest 1-week losers", r);
  ok(Object.keys(U.uo.hold).join() === "U71,U70,U69,U68,U67", "US rotation: the 5 strongest over 3 months while SPY is above its 200-day average", Object.keys(U.uo.hold).join());
  r = T.usRiskBooks(U, { list, spy: 600, sma200: 550 }, "2026-12-08", "2026-W50", 58, J); ok(/US burst: U10/.test(r) && U.ur.trades === 0, "same week: the weekly books wait; the daily books (burst) trade", r);
  ok(Object.keys(U.ub.hold).join() === "U10" && Jn.some(e => e.book === "ub" && /closed \+7\.0% on 3\.0× its normal volume/.test(e.why)), "US burst: buys the stock that closed +7% on 3× its volume");
  // dip: feed falling closes for U20 so its 2-day RSI drops below 10 (needs 7 days of closes)
  for (let d = 0; d < 7; d++) { list[20].c = 100 - d * 2; list[20].sma5 = 104; T.usRiskBooks(U, { list, spy: 600, sma200: 550 }, "2026-12-1" + d, "2026-W50", 58, J); }
  ok(U.ud.hold.U20 && Jn.some(e => e.book === "ud" && /2-day RSI/.test(e.why)), "US dip: buys after a sharp drop while above its 200-day average", JSON.stringify(Object.keys(U.ud.hold)));
  list[20].c = 95; list[20].sma5 = 90; T.usRiskBooks(U, { list, spy: 600, sma200: 550 }, "2026-12-18", "2026-W50", 58, J);
  ok(!U.ud.hold.U20 && Jn.some(e => e.book === "ud" && e.kind === "SELL" && /back above its 5-day average/.test(e.why)), "US dip: sold when it closes back above its 5-day average");
  list.forEach((x, i) => { x.w1 = (36 - i) / 100; x.c = 103; x.chg = 0; x.vol = 1e6; x.sma5 = 104; });
  r = T.usRiskBooks(U, { list, spy: 500, sma200: 550 }, "2026-12-14", "2026-W51", 58, J);
  ok(U.ur.trades === 5 && Object.keys(U.ur.hold).join() === "U71,U70,U69,U68,U67" && U.ur.wins === 5, "next week: the old losers are sold (+3% each, after fees) and the new losers bought");
  ok(!Object.keys(U.uo.hold).length && Jn.some(e => e.book === "uo" && /SPY below its 200-day average/.test(e.why)), "US rotation: SPY below its 200-day average → all to cash");
}
// 8 Dec 2026: Binance refuses Max's server → prices from MEXC, then OKX (Hold Bitcoin had never bought)
{ const keep = globalThis.fetch; let calls = [];
  globalThis.fetch = async (u) => { u = String(u); calls.push(u.split("/")[2]);
    if (u.includes("binance")) return new Response("blocked", { status: 451 });
    if (u.includes("mexc") && u.includes("PAXG")) return new Response(JSON.stringify({ msg: "Invalid symbol." }), { status: 400 });
    if (u.includes("mexc")) return new Response(JSON.stringify([[1, "1", "2", "0.5", "1.5", "10"]]));
    if (u.includes("okx")) return new Response(JSON.stringify({ code: "0", data: [["5", "1", "3", "1", "2.5", "9"]] }));
    return new Response("{}", { status: 404 }); };
  const a = await T.scalpKlines("BTCUSDT", "1h", null, 1), b = await T.scalpKlines("PAXGUSDT", "1d", null, 1), c = await T.scalpKlines("ETHUSDT", "1h", null, 1);
  ok(a[0].c === 1.5 && b[0].c === 2.5 && c[0].c === 1.5, "Binance blocked → MEXC; a coin MEXC lacks (PAXG) → OKX; MEXC still used for the next coin", JSON.stringify([a, b, c]));
  ok(calls.filter(h => h.includes("binance")).length === 1, "a blocked source is tried once per run, then skipped", calls.join(","));
  globalThis.fetch = keep; }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
