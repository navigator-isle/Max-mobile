// 3 Dec 2026: US stocks replace US ETFs — 24 large companies in equal parts, monthly, fees 0.2%, dividends after 25% US tax; scoreboard vs holding.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
let day = "2026-12-01", price = 100, tvDown = false;
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.includes("scanner.tradingview.com/america")) { if (tvDown) return new Response("x", { status: 500 }); const b = JSON.parse(o.body);
    return new Response(JSON.stringify({ data: b.symbols.tickers.map(t => ({ s: t, d: [price, Date.parse(day + "T21:00:00Z") / 1000, 2] })) })); }
  if (url.includes("finance/spark")) { const syms = new URL(url).searchParams.get("symbols").split(",");
    return new Response(JSON.stringify({ spark: { result: syms.map(s => ({ symbol: s, response: [{ timestamp: [Date.parse(day + "T20:00:00Z") / 1000], indicators: { quote: [{ close: [price] }] } }] })) } })); }
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const S = T.paperNew(); S.usdphp = 58; const B = S.books.us_etf;
B.w = { SPY: 0.5, SHY: 0.5 }; B.px = { SPY: 600, SHY: 82 }; B.value = 50000 / 58;   // an old ETF mix
let r = await T.usStep({}, S, { n: 0, max: 30 }, day);
ok(B.stocks && Object.keys(B.w).length === 24 && Object.values(B.w).every(w => Math.abs(w - 1 / 24) < 1e-9), "switch: the ETFs are sold and 24 US stocks bought in equal parts", JSON.stringify(B.w).slice(0, 200));
ok(S.journal.some(e => e.book === "us_etf" && e.kind === "SELL" && /SPY/.test(e.text)) && S.journal.filter(e => e.book === "us_etf" && e.kind === "BUY").length === 24, "journal: SELL the old ETFs, BUY each of the 24 stocks");
ok(Math.abs(B.value * 58 - 50000 * (1 - 0.002 * 2)) < 5, "fees 0.2% a trade counted on the switch", B.value * 58);
const buy = S.journal.find(e => e.book === "us_etf" && e.kind === "BUY");
ok(/24 large US companies/.test(buy.outcome) && /25%/.test(buy.outcome) && /US-stock app/.test(buy.copy), "each BUY says the tested result, the fee and the 25% dividend tax");
const v0 = B.value; day = "2026-12-02"; price = 110; tvDown = true;
r = await T.usStep({}, S, { n: 0, max: 30 }, day);
ok(B.value > v0 * 1.099 && B.value < v0 * 1.101 && /24 priced/.test(r), "next day: +10% prices (from the backup source) → book +10% plus a little dividend after tax", `${v0} → ${B.value} ${r}`);
ok((await T.usStep({}, S, { n: 0, max: 30 }, day)) === "us stocks: no new US day", "same day again changes nothing");
ok(S.bench.spy0 === 100 && S.bench.spy === 110, "S&P 500 kept as the holding to compare with", JSON.stringify(S.bench));
const db = new D1(new DatabaseSync(":memory:")); await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
S.plan = 4; await db.prepare("INSERT INTO max_settings VALUES ('max_paper', ?, 1)").bind(JSON.stringify(S)).run();
const st = await T.deptStatus({ MAX_MEMORY: db }), fund = st.depts.find(d => d.id === "finance").subs.find(x => x.id === "fund").parts.find(x => x.id === "moderate");
ok(fund.info.some(x => /Scoreboard/.test(x)) && fund.info.some(x => /US stocks: \+\d.*vs S&P 500 \+10\.0%/.test(x)), "Finance window: scoreboard of each desk vs simply holding", JSON.stringify(fund.info.filter(x => /vs|Score/.test(x))));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
