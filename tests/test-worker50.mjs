// 3 Dec 2026: US stocks replace US ETFs; 6 Dec 2026: half = top 5 of the 24 by 12-month total return (20% trailing stop), half dual momentum; fees 0.2%, dividends after 25% US tax; scoreboard vs holding.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
let day = "2026-12-01", price = 100, tvDown = false; const over = {};
const PERF = {AAPL: 40, MSFT: 35, JPM: 30, XOM: 25, WMT: 20};   // 12-month price change %, the rest 0
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.includes("scanner.tradingview.com/america")) { if (tvDown) return new Response("x", { status: 500 }); const b = JSON.parse(o.body);
    return new Response(JSON.stringify({ data: b.symbols.tickers.map(t => ({ s: t, d: [over[t.split(":")[1]] ?? price, Date.parse(day + "T21:00:00Z") / 1000, 2, PERF[t.split(":")[1]] ?? 0] })) })); }
  if (url.includes("finance/spark")) { const syms = new URL(url).searchParams.get("symbols").split(",");
    return new Response(JSON.stringify({ spark: { result: syms.map(s => ({ symbol: s, response: [{ timestamp: [Date.parse(day + "T20:00:00Z") / 1000], indicators: { quote: [{ close: [price] }] } }] })) } })); }
  if (url.includes("/v8/finance/chart/")) { const sym = url.split("/chart/")[1].split("?")[0], g = { SPY: 0.10, EFA: 0.05, SHY: 0.01 }[sym] ?? 0;
    const ts = [], cl = []; for (let i = 0; i < 100; i++) { ts.push(Date.parse("2026-08-23T20:00:00Z") / 1000 + i * 86400); cl.push(100 * (1 + g * i / 99) / (1 + g)); }
    return new Response(JSON.stringify({ chart: { result: [{ timestamp: ts, indicators: { adjclose: [{ adjclose: cl }] } }] } })); }
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const S = T.paperNew(); S.usdphp = 58; const B = S.books.us_etf;
B.w = { SPY: 0.5, SHY: 0.5 }; B.px = { SPY: 600, SHY: 82 }; B.value = 50000 / 58;   // an old ETF mix
let r = await T.usStep({}, S, { n: 0, max: 30 }, day);
ok(B.stocks && Object.keys(B.w).sort().join(",") === "AAPL,JPM,MSFT,SPY,WMT,XOM" && Object.entries(B.w).every(([k, w]) => k === "SPY" ? Math.abs(w - 0.5) < 1e-9 : Math.abs(w - 0.1) < 1e-9) && B.dm.pick === "SPY", "6 Dec 2026 strategy: half in the 5 best of 24 US stocks by 12-month total return (10% each), half dual momentum → US market (SPY +10% beat world +5% and bonds +1% over 3 months)", JSON.stringify(B.w).slice(0, 200));
ok(S.journal.some(e => e.book === "us_etf" && e.kind === "SELL" && /SHY/.test(e.text)) && S.journal.filter(e => e.book === "us_etf" && e.kind === "BUY").length === 5 && S.journal.some(e => e.book === "us_etf" && /5 best of 24 .*AAPL \+42\.0%/.test(e.why || "")) && S.journal.some(e => e.book === "us_etf" && /Dual momentum \(3 months\): US \+\d.*hold the US market/.test(e.why || "")), "journal: SELL the old bond ETF, BUY the 5 stocks (12-month return incl. dividend shown), with the dual-momentum reason", JSON.stringify(S.journal.filter(e => e.book === "us_etf").map(e => e.kind + " " + (e.text || "").slice(0, 30))).slice(0, 300));
ok(B.value * 58 < 50000 && B.value * 58 > 50000 * (1 - 0.002 * 2) - 5, "fees 0.2% a trade counted on the switch (SPY half partly kept, so less to trade)", B.value * 58);
const buy = S.journal.find(e => e.book === "us_etf" && e.kind === "BUY");
ok(/5 best of 24/.test(buy.outcome) && /25%/.test(buy.outcome) && /US-stock app/.test(buy.copy) && /20% from its best/.test(buy.sellPlan), "each BUY says the tested result, the fee, the 25% dividend tax and the 20% trailing stop");
const v0 = B.value; day = "2026-12-02"; price = 110; tvDown = true;
r = await T.usStep({}, S, { n: 0, max: 30 }, day);
ok(B.value > v0 * 1.099 && B.value < v0 * 1.101 && /24 priced/.test(r), "next day: +10% prices (from the backup source) → book +10% plus a little dividend after tax", `${v0} → ${B.value} ${r}`);
ok((await T.usStep({}, S, { n: 0, max: 30 }, day)) === "us stocks: no new US day", "same day again changes nothing");
ok(S.bench.spy0 === 100 && S.bench.spy === 110, "S&P 500 kept as the holding to compare with", JSON.stringify(S.bench));
day = "2026-12-03"; tvDown = false; over.AAPL = 110 * 0.85; r = await T.usStep({}, S, { n: 0, max: 30 }, day);
ok(B.w.AAPL > 0, "AAPL 15% below its best → kept (stop is 20%, so winners have room)");
day = "2026-12-04"; over.AAPL = 110 * 0.79; r = await T.usStep({}, S, { n: 0, max: 30 }, day);
ok(!B.w.AAPL && B.w.SHY > 0.08 && S.journal.some(e => e.book === "us_etf" && e.kind === "SELL" && /AAPL/.test(e.text) && /fell 20% from its best/.test(e.why || "")), "AAPL 21% below its best close → safety stop: sold, money waits in short bonds (SHY) until the next monthly pick", JSON.stringify(B.w));
const db = new D1(new DatabaseSync(":memory:")); await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
S.plan = 4; await db.prepare("INSERT INTO max_settings VALUES ('max_paper', ?, 1)").bind(JSON.stringify(S)).run();
const st = await T.deptStatus({ MAX_MEMORY: db }), fund = st.depts.find(d => d.id === "finance").subs.find(x => x.id === "fund").parts.find(x => x.id === "moderate");
ok(fund.info.some(x => /Scoreboard/.test(x)) && fund.info.some(x => /US stocks: \+\d.*vs S&P 500 \+10\.0%/.test(x)), "Finance window: scoreboard of each desk vs simply holding", JSON.stringify(fund.info.filter(x => /vs|Score/.test(x))));
// 6 Dec 2026 (weekend deploy): a new rule is applied at once at the last close, not only after the next US trading day
{ const nj = S.journal.length; delete B.top; const r1 = await T.usStep({}, S, { n: 0, max: 30 }, day);
  ok(B.top && !/no new US day/.test(String(r1)), "new rule without a new US day → applied at once at the last close", String(r1));
  const r2 = await T.usStep({}, S, { n: 0, max: 30 }, day); ok(/no new US day/.test(String(r2)), "then waits for the next US day as before", String(r2)); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
