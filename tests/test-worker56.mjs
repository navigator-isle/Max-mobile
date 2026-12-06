// 6 Dec 2026 — Mark's strategy changes: PSE = 6 most consistent dividend payers (10+ years in a row, 1 per business group);
// copy trading = steady 3-month record (worst fall < 15%, no month below −10%) and a −15% stop; US = half 24 stocks + half dual momentum.
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const row = (name, y, years, growth, industry, sector, extra = {}) => ({ s: "PSE:" + name, d: [name, 50, y, years, growth, extra.payout ?? 50, sector, industry, 1e6, extra.type ?? "stock", extra.subtype ?? "common", name + " Inc."] });
const ROWS = [row("TEL", 10.2, 22, 0, "Specialty Telecommunications", "Communications"), row("GLO", 8.3, 24, 0, "Wireless Telecommunications", "Communications"),
  row("MER", 6.7, 20, 5, "Electric Utilities", "Utilities"), row("RLC", 6.6, 27, 5, "Real Estate Development", "Finance"), row("MEG", 6.1, 21, 6, "Real Estate Development", "Finance"),
  row("BPI", 5.1, 31, 4, "Major Banks", "Finance"), row("SECB", 5.1, 25, 0, "Regional Banks", "Finance"), row("PGOLD", 5.0, 14, 1, "Food Retail", "Retail Trade"), row("FB", 4.6, 16, 2, "Beverages: Alcoholic", "Consumer Non-Durables"),
  row("OGP", 11.7, 2, 1, "Precious Metals", "Non-Energy Minerals"), row("PLUS", 16.9, 3, 0, "Movies/Entertainment", "Consumer Services"), row("SMC", 2.1, 35, 0, "Oil Refining", "Energy Minerals", { payout: 980 }),
  row("BIG", 9, 30, 0, "Steel", "Non-Energy Minerals", { payout: 140 }), row("PREF", 7, 20, 0, "Food", "Consumer Non-Durables", { subtype: "preferred" }),
  ...Array.from({ length: 30 }, (_, i) => row("X" + i, 1, 1, 0, "Other", "Other"))];
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.includes("scanner.tradingview.com/philippines")) return new Response(JSON.stringify({ totalCount: ROWS.length, data: ROWS }));
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const list = await T.pseTvScan({ n: 0, max: 5 });
ok(list.length === ROWS.length && list.find(x => x.sym === "TEL").years === 22 && Math.abs(list.find(x => x.sym === "TEL").y - 0.102) < 1e-9, "one TradingView request gives every PSE payer with years of dividends in a row");
let P = T.psePick(list, []);
ok(P.pick.map(x => x.sym).join(",") === "TEL,MER,RLC,BPI,PGOLD,FB", "6 picks: 10+ years in a row, yield ≥ 3%, one per business group (GLO skipped — telecom already; MEG — property; SECB — banks)", P.pick.map(x => x.sym).join(","));
ok(!P.ranked.some(x => ["OGP", "PLUS"].includes(x.sym)), "short-record high-yield stocks (OGP 2 years, PLUS 3 years) are left out");
ok(!P.ranked.some(x => ["SMC", "BIG", "PREF"].includes(x.sym)), "left out too: yield under 3% (SMC), payout over 100% (BIG), preferred shares (PREF)");
P = T.psePick(list, ["GLO", "SECB"]);
ok(P.pick[0].sym === "GLO" && P.pick.some(x => x.sym === "SECB") && !P.pick.some(x => x.sym === "TEL") && !P.pick.some(x => x.sym === "BPI"), "a stock already held stays while it still passes and ranks in the best 12 (no selling and buying back for a small difference)", P.pick.map(x => x.sym).join(","));
// copy trading
ok(T.copySteadyOk({ monthsPct: [3, 2, -4, 5, 1, 2] }), "copy: steady 6-month record passes");
ok(!T.copySteadyOk({ monthsPct: [3, 2] }), "copy: under 3 months of record → not picked");
ok(!T.copySteadyOk({ monthsPct: [8, -12, 5, 6] }), "copy: a month below −10% → not picked");
ok(!T.copySteadyOk({ monthsPct: [5, -6, -6, -5, 9] }), "copy: worst fall 15% or more (here about −16% over three months) → not picked");
// US dual momentum
const hist = g => { const h = {}; for (let i = 0; i < 80; i++) h["2026-09-" + String(i).padStart(3, "0")] = 100 * (1 + g * i / 79); return h; };
ok(T.usDualPick({ SPY: hist(0.05), EFA: hist(0.08), SHY: hist(0.01) }).pick === "EFA", "US: world outside the US rose more → hold EFA");
ok(T.usDualPick({ SPY: hist(-0.02), EFA: hist(-0.05), SHY: hist(0.01) }).pick === "IEF", "US: both lost to short bonds → hold bonds (IEF)");
ok(T.usDualPick({ SPY: hist(0.05) }) === null, "US: missing history → no new pick (the old one is kept)");
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
