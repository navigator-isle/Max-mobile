// 11 Dec 2026 (Mark): hourly prices for everything the Virtual Fund holds, each kind from 3+ sources (one fails → the next answers),
// used for Moderate and Risk trade values; hourly rate check of the investment lists without AI (AI only when a rate is not found).
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); return o; } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const hits = []; let down = new Set();
const J = o => new Response(JSON.stringify(o), { headers: { "content-type": "application/json" } });
globalThis.fetch = async (u, o = {}) => { const url = String(u), host = new URL(url).hostname; hits.push(host); if ([...down].some(d => host.includes(d))) return new Response("down", { status: 503 });
  if (host === "data-api.binance.vision") return url.includes("symbols=") ? J([{ symbol: "BTCUSDT", price: "100000" }]) : J({ symbol: "BTCUSDT", price: "100000" });   // SOL missing on Binance → next source
  if (host === "www.okx.com") return J({ data: [{ last: url.includes("SOL") ? "150" : "0" }] });
  if (host === "api.exchange.coinbase.com") return J({ price: "151" });
  if (host === "scanner.tradingview.com") { const b = JSON.parse(o.body || "{}"), t = b.symbols?.tickers || [];
    if (url.includes("philippines")) return J({ data: t.filter(x => x === "PSE:ICT").map(x => ({ s: x, d: [822.5] })) });
    return J({ data: t.filter(x => x === "NASDAQ:AAPL").map(x => ({ s: x, d: [250] })) }); }
  if (host === "phisix-api3.appspot.com") return J({ stocks: [{ price: { amount: 1.04 } }] });
  if (host === "edge.pse.com.ph") return new Response("no", { status: 500 });
  if (host === "query1.finance.yahoo.com") return J({ spark: { result: [] } });
  if (host === "stooq.com") return new Response("Symbol,Date,Time,Open,High,Low,Close,Volume\nSPY.US,2026-12-10,22:00:00,600,610,598,605,1000");
  if (host === "api.frankfurter.dev") return J({ date: "2026-12-10", rates: { JPY: 150, PHP: 58 } });
  if (host === "bank.example") return new Response("<html><body><h2>Salmon Save</h2><p>Earn 4.00% p.a. with no maintaining balance.</p><h2>Tonik Solo Stash</h2><p>now 3.00% a year</p></body></html>");
  if (host === "news.example") return new Response("<html><body>Tonik Solo Stash pays 3.00%.</body></html>");
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")) }; await T.srvSetting(env, "x", "1");
const P = { books: { crypto_swing: { positions: [{ sym: "SOL", qty: 2, ep: 140 }] }, btc_trend: { qty: 0.01 }, pse_dividend: { positions: [{ sym: "ICT", shares: 10, ep: 800 }, { sym: "DDMPR", shares: 1000, ep: 1 }] }, us_etf: { w: { AAPL: 0.5, SPY: 0.3, CASH: 0.2 }, px: { AAPL: 200, SPY: 600 }, value: 1000 }, fx_carry: { w: { JPY: 0.5 }, px: { JPY: 160 }, value: 1000 } } };
const W = T.liveWanted(P, null);
ok(W.crypto.join() === "SOL,BTC" && W.pse.join() === "ICT,DDMPR" && W.us.join() === "AAPL,SPY" && W.fx.join() === "JPY", "every holding is priced: crypto, PSE, US stocks, currencies", JSON.stringify(W));
const L = await T.livePrices(W);
ok(L.crypto.BTC === 100000 && L.crypto.SOL === 150, "crypto: Binance first; a coin Binance misses comes from the next exchange (OKX)", JSON.stringify(L.crypto));
ok(L.pse.ICT === 822.5 && L.pse.DDMPR === 1.04 && /TradingView/.test(L.src.pse) && /Phisix/.test(L.src.pse), "PSE: TradingView, then PSE Edge (down) → Phisix", JSON.stringify([L.pse, L.src.pse]));
ok(L.us.AAPL === 250 && L.us.SPY === 605 && /Stooq/.test(L.src.us), "US: TradingView, Yahoo (nothing), then Stooq", JSON.stringify([L.us, L.src.us]));
ok(L.fx.JPY === 150, "currencies from the 5-source chain", JSON.stringify(L.fx));
down = new Set(["binance", "okx"]); const L2 = await T.livePrices({ crypto: ["BTC"], pse: [], us: [], fx: [] }); down = new Set();
ok(L2.crypto.BTC === 151 && /Coinbase/.test(L2.src.crypto), "two crypto sources down → the third answers", JSON.stringify([L2.crypto, L2.src]));
const usV = T.rbMarked("us_etf", P.books.us_etf, L), fxV = T.rbMarked("fx_carry", P.books.fx_carry, L);
ok(Math.abs(usV - 1000 * (1 + 0.5 * 0.25 + 0.3 * (605 / 600 - 1))) < 0.01 && Math.abs(fxV - 1000 * (1 + 0.5 * (160 / 150 - 1))) < 0.01, "US and currency books move with the hourly prices since their last trading step", usV + " / " + fxV);
const R = { lastRun: Date.now() - 3600e3, coins: { SOL: { coin: "SOL", pos: { qty: 1, entry: 140 }, lastPx: 140 } }, pm: { hold: { ICT: { qty: 1, px: 800, lastPx: 800 } } }, ur: { hold: { AAPL: { qty: 1, px: 200, lastPx: 200 } } } };
const R2 = T.scalpLive(R, L);
ok(R2.coins.SOL.lastPx === 150 && R2.pm.hold.ICT.lastPx === 822.5 && R2.ur.hold.AAPL.lastPx === 250 && R.coins.SOL.lastPx === 140, "Risk trade shows the hourly prices (its own record is not changed)");
await T.srvSetting(env, "max_paper", JSON.stringify({ ...P, books: { ...P.books } }));
// rate check
await T.srvSetting(env, "max_invest_guide", JSON.stringify({ checked: "2099-01-01", cats: [{ key: "savings", checked: "2099-01-01", items: [{ name: "Salmon Save", rate: "4.00%", rateNum: 4, url: "https://bank.example/rates" }, { name: "Tonik Solo Stash", rate: "3.25%", rateNum: 3.25, url: "https://bank.example/rates" }], sources: [{ url: "https://news.example/a" }] }] }));
const rw1 = await T.rateWatch(env, Date.now(), { dividends: true });
ok([...new Set(hits.filter(h => !/binance|okx|coinbase|tradingview|pse\.com|phisix|yahoo|stooq|frankfurter/.test(h)))].length <= 7 && /this run/.test(rw1), "a rate run opens at most 6 web pages (fits the free plan); the next run goes on from there", rw1);
const rw = await T.rateWatch(env, Date.now() + 1000, { maxPages: 60 });
const RW = JSON.parse(await T.srvSetting(env, "max_rate_watch"));
ok(RW.ok >= 1 && RW.suspects.savings?.length === 1 && RW.suspects.savings[0] === "Tonik Solo Stash", "rate check: a rate still on its page is confirmed; one not found on its page or the other source is flagged", rw);
ok(!hits.some(h => /generativelanguage|groq|openrouter|cerebras|mistral|openai/.test(h)), "the hourly rate check uses no AI", [...new Set(hits)].join(","));
// the research AI finds the rate unchanged → its page can't show it → checked weekly, not every day
const { default: Wk } = await import(process.argv[2]);
await T.srvSetting(env, "max_rate_watch", JSON.stringify({ ...RW, suspects: { savings: ["Tonik Solo Stash"] } }));
const gs = JSON.parse(await T.srvSetting(env, "max_invest_guide"));
const fx = await T.rateFix(env);
const RW2 = JSON.parse(await T.srvSetting(env, "max_rate_watch"));
ok(RW2.skip["Tonik Solo Stash"] > new Date().toISOString().slice(0, 10) && /checked weekly/.test(fx), "rate unchanged after the AI re-check → skipped for 7 days (no daily AI for it)", fx + " " + JSON.stringify(RW2.skip));
const again = await T.rateFix(env);
ok(/nothing to re-check/.test(again), "at most one AI re-check a day per list", again);
const rw3 = await T.rateWatch(env, Date.now() + 2 * 3600e3, { maxPages: 60 }), RW3 = JSON.parse(await T.srvSetting(env, "max_rate_watch"));
ok(!(RW3.suspects.savings || []).includes("Tonik Solo Stash") && RW3.skipped >= 1, "the skipped rate is left out of the hourly check this week", rw3);
// daily source check
const pr = await T.priceProbe(env), PH = JSON.parse(await T.srvSetting(env, "max_price_health"));
ok(PH.kinds.crypto.ok.length >= 2 && PH.kinds.pse.bad.includes("PSE Edge") && /crypto/.test(pr), "once a day every price source is tried; one that stopped working is listed", pr);
ok(/already checked/.test(await T.priceProbe(env)), "the source check runs once a day");
await T.srvSetting(env, "max_price_health", JSON.stringify({ day: "2026-12-11", kinds: { crypto: { ok: ["Binance", "OKX"], bad: [] }, pse: { ok: ["TradingView"], bad: ["PSE Edge", "Phisix"] } } }));
const st = await T.deptStatus(env), fu = st.depts.find(d => d.id === "finance").subs.find(x => x.id === "fund"), ck = fu.checks.find(c => /Price sources/.test(c.name));
ok(ck && !ck.ok && /pse: only TradingView working/.test(ck.detail), "the Guard warns when a kind of price has fewer than 2 working sources", JSON.stringify(ck));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
