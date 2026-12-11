// 11 Dec 2026 (Mark): System dropdowns + pages, smaller home tiles. (Base from 3 Dec 2026: departments — one icon each on the left and right of home, a window per department, a detail window per sub-department, works from the saved copy when the server is down.
if (!process.env.SHOT_DIR) process.env.SHOT_DIR = (await import("node:os")).tmpdir();
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(process.env.PW_REQUIRE || import.meta.url); const { chromium, devices } = require("playwright");
const [, , pagePath, workerPath] = process.argv, dir = path.dirname(pagePath);
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const J = (r, o, s = 200) => { r.writeHead(s, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" }); r.end(JSON.stringify(o)); };
// real department data from the worker, run on an in-memory database
const { DatabaseSync } = await import("node:sqlite");
const src = fs.readFileSync(path.join(dir, "tests/test-worker47.mjs"), "utf8");
let down = false, calls = 0, depts = null;
{ const { __test: T } = await import(workerPath); const D1 = (await import("data:text/javascript," + encodeURIComponent(src.split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
  const db = new D1(new DatabaseSync(":memory:")); globalThis.fetch0 = globalThis.fetch;
  await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
  await db.prepare("INSERT INTO max_notes VALUES ('a','SOLAS 1974','Maritime › IMO › Conventions','[]','<p>Safety of life at sea, chapter text</p>',null,1,1,0)").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
  await db.prepare("INSERT INTO max_settings VALUES ('apps_state', ?, 1)").bind(JSON.stringify({passage: {stage: "production", stageFrom: "Google Play", steps: {listing:1,privacy:1,rating:1,datasafety:1,closed:1,apply:1,release:1}, privacyOk: true, playAt: Date.now(), crash: {rate: 0.002, users: 41}, inst: {total: 214, active: 168, days: Object.fromEntries(Array.from({length: 75}, (_, i) => [new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), (i * 7 + 3) % 6 + (i < 10 ? 3 : 1)]))}, rev: {days: {[new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10)]: {PHP: 149}, [new Date(Date.now() - 20 * 864e5).toISOString().slice(0, 10)]: {PHP: 298}}}}, quickdraft: {stage: "building", steps: {}, playErr: "Play 403: The caller does not have permission"}})).run();
  depts = await T.deptStatus({ MAX_MEMORY: db, PLAY_SERVICE_ACCOUNT: "x", PLAY_REPORTS_BUCKET: "pubsite_prod_rev_123" });
  { const w = depts.depts.find(d => d.id === "websites"), hs = w.subs[0];
    hs.detail = { kind: "site", analytics: { today: { visitors: 26, views: 26 }, week: { visitors: 121, views: 148 }, month: { visitors: 540, views: 630 },
      by: { day: { countries: [{ country: "US", visitors: 14 }, { country: "PH", visitors: 6 }, { country: "JP", visitors: 3 }], pages: [{ path: "/gundam/perfect-grade-list/", views: 9 }, { path: "/", views: 7 }, { path: "/gundam/how-to-spot-fake-gunpla/", views: 4 }] },
        week: { countries: [{ country: "United States", visitors: 63 }, { country: "Philippines", visitors: 28 }, { country: "Japan", visitors: 11 }, { country: "Canada", visitors: 8 }, { country: "United Kingdom", visitors: 6 }], pages: [{ path: "/gundam/perfect-grade-list/", views: 41 }, { path: "/", views: 30 }, { path: "/gundam/real-grade-list/", views: 22 }, { path: "/gundam/how-to-spot-fake-gunpla/", views: 18 }, { path: "/pokemon/", views: 9 }] }, month: { countries: [], pages: [] } } } };
    hs.summary = "Online · 121 visitors this week"; hs.info = []; hs.checks = [{ name: "Site online", ok: true, detail: "up" }, { name: "Health page", ok: false, detail: "The site hasn't been rebuilt for 12 days (last build 2026-11-28).", fix: "The nightly GitHub job \"Deploy to Cloudflare Pages\" stopped. Run the workflow by hand (Actions → Deploy to Cloudflare Pages → Run workflow)." }];
    hs.problems = ["Hobby Isle: Health page — The site hasn't been rebuilt for 12 days (last build 2026-11-28)."]; w.problems = hs.problems; }
  const rk = depts.depts.find(d => d.id === "finance").subs.find(x => x.id === "fund").parts.find(x => x.id === "risk");   // 8 Dec 2026: books by category
  rk.detail.since = "2026-12-08"; rk.detail.books = [{ id: "trend", cat: "Crypto", name: "Hourly trend (BTC + SOL)", php: 101200, pct: 1.2, trades: 2, wins: 1, holds: [] }, { id: "rot", cat: "Crypto", name: "Rotation (top 3 of 10 coins)", php: 96500, pct: -3.5, trades: 0, wins: 0, holds: ["ETH"], pos: [{ coin: "ETH", entry: 3100, now: 2990, php: 96500, pct: -3.55 }] },
    { id: "pm", cat: "PSE", name: "PSE momentum (1 stock)", php: 104000, pct: 4, trades: 0, wins: 0, holds: ["ICT"], ccy: "PHP", pos: [{ coin: "ICT", qty: 126.2, entry: 790, now: 822.5, php: 104000, pct: 2.8, sell: "sell below ₱671" }] }, { id: "hgold", cat: "Commodities", name: "Hold gold", php: 100800, pct: 0.8, trades: 0, wins: 0, holds: ["GOLD"], pos: [{ coin: "GOLD", entry: 4200, now: 4234, php: 100800, pct: 0.8 }] }]; }
const sys = depts.depts.find(d => d.id === "system"), N = Date.now();
{ const fu = depts.depts.find(d => d.id === "finance").subs.find(x => x.id === "fund"); fu.parts.find(x => x.id === "moderate").summary = "₱293,264 of ₱300,000 (-2.2%) · 6 desks"; fu.parts.find(x => x.id === "risk").summary = "₱1,006,000 of ₱1,000,000 (+0.6%) · 10 books"; }
{ const g = sys.subs.find(x => x.id === "chiefguard"); g.detail.errors = [{ level: "error", text: "Hobby Isle: site not rebuilt for 12 days", days: 2, fix: "Max starts the rebuild at 5 pm" }, { level: "error", text: "Quick Draft: Google Play answered 403", days: 1, fix: "Wait 24 h after adding the service account in Play Console" }, { level: "warning", text: "Bank, MP2, bond and fund rates — 32 days old", days: 32, fix: "The Repair job refreshes it at 12 pm" }, { level: "warning", text: "SeaLex desks — never ran", never: true, fix: "The Repair job refreshes it at 12 pm" }]; g.summary = "2 errors · 2 warnings";
  const br = sys.subs.find(x => x.id === "brain"); br.detail.ais = [{ label: "Gemini (main brain)", state: "working", ok: 84, fail: 2, lastOk: N - 4 * 6e4 }, { label: "Groq", state: "standby", ok: 31, fail: 0, lastOk: N - 2 * 36e5 }, { label: "Cerebras", state: "resting", restMin: 18, ok: 12, fail: 5, lastOk: N - 9 * 36e5 }, { label: "Cloudflare AI", state: "standby", ok: 0, fail: 0, lastOk: 0 }, { label: "OpenRouter", state: "failing", ok: 0, fail: 4, lastOk: 0, lastErr: "429 Too Many Requests" }]; br.summary = "Working now: Gemini · 1 resting";
  const bk = sys.subs.find(x => x.id === "backup"); bk.detail.last = { at: N - 10 * 36e5, notes: 1342, memories: 286, settings: 211 }; bk.detail.history = [bk.detail.last, { at: N - 7 * 864e5, notes: 1320, memories: 280 }, { at: N - 14 * 864e5, notes: 1298, memories: 271 }]; bk.summary = "Last backup check " + new Date(N - 10 * 36e5).toISOString().slice(0, 10);
  const an = sys.subs.find(x => x.id === "chiefanalyst"); an.detail.at = N - 3 * 36e5; an.summary = "Report written today"; }
const sP = http.createServer(async (q, r) => { const u = q.url.split("?")[0];
  if (q.method === "OPTIONS") return J(r, {});
  if (u === "/health") return J(r, { ok: true, version: "max-worker-2026-12-06b", google: "linked", database: "bound" });
  if (u === "/api/depts") { calls++; return down ? J(r, { error: "down" }, 500) : J(r, depts); }
  if (u.startsWith("/api/")) return J(r, {});
  const f = { "/sw.js": "sw.js", "/sealex.html": "sealex.html" }[u] || "index.html"; r.writeHead(200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : "text/html" }); r.end(fs.readFileSync(path.join(dir, f))); });
await new Promise(r => sP.listen(8064, r));
const B = "http://127.0.0.1:8064";
const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ["--no-sandbox"] });
const ctx = await b.newContext({ ...devices["Pixel 7"] });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
await ctx.addInitScript(([base]) => { if (!sessionStorage.getItem("s")) { sessionStorage.setItem("s", 1); localStorage.setItem("jarvis_api_base_v2", base); localStorage.setItem("max_pass", "pw"); } }, [B]);
const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
await p.goto(B + "/"); await p.waitForTimeout(5500);
const SD = process.env.SHOT_DIR;
const over = async (pg) => pg.evaluate(() => { const st = document.getElementById("homeStatus").getBoundingClientRect(); return [...document.querySelectorAll(".dept-rail button")].some(b => { const r = b.getBoundingClientRect(); return r.right > st.left && r.left < st.right && r.bottom > st.top && r.top < st.bottom; }); });
await p.evaluate(() => { document.getElementById("homeStatus").textContent = "Standby · listening — say “Max”"; });
ok(!(await over(p)) && (await p.locator(".dept-rail button").first().boundingBox()).width <= 56, "home: smaller department tiles never cover the status line (Pixel 7)");
await p.click('#deptL [data-dept="system"], #deptR [data-dept="system"]'); await p.waitForTimeout(500);
for (const r of await p.locator(".dept-ov.drop").all()) { await r.click(); await p.waitForTimeout(150); }
await p.waitForTimeout(500); let t = await p.textContent("#deptBody");
ok(/Errors.*Hobby Isle: site not rebuilt.*Job Checks every department/.test(t), "Guard dropdown: errors, then its job", t.slice(0, 300));
ok(/AI brains.*Gemini \(main brain\)Working now.*GroqStandby \(quota left\).*Resting \(quota used up\) · back in 18 min.*Failing.*Job Runs the free AIs/.test(t) && !/Functioning/.test(t), "Brain dropdown: one AI working now, others standby / resting / failing, then its job");
ok(/Last backup.*Date.*Job Counts notes/.test(t), "Backup dropdown: last backup date, then its job");
ok(/Analyst report.*Library.*Job Reads every department/.test(t), "Analyst dropdown: the analyst report, then its job");
ok(!/things? to look at — listed above/.test(t.split("Brain system")[0].split("Chief Guard2 errors")[1] || ""), "no repeated '⚠ things to look at' line under Chief Guard");
for (const [n, re] of [["Guard", /All errors · 2 errors, 2 warnings.*For 2 days · Max starts the rebuild/], ["Brain", /AI brains · 5.*84 answers · 2 failed today/], ["Backup", /Last backup.*Notes1342.*Earlier backups/], ["Analyst", /Analyst report.*Library4 parts · all fine/]]) {
  await p.locator("#deptHeadIcons button", { hasText: n }).click(); await p.waitForTimeout(800); const x = await p.textContent("#deptBody");
  ok(re.test(x) && !(await p.isVisible("#deptSearch")) && !(n === "Guard" && /Needs your attention/.test(x)), n + " page: the full breakdown, no search bar", x.slice(0, 300)); await p.click("#deptBack"); await p.waitForTimeout(300); }
await p.click("#deptBack"); await p.waitForTimeout(300);
await p.click('#deptL [data-dept="finance"], #deptR [data-dept="finance"]'); await p.waitForTimeout(500);
await p.locator(".dept-ov.drop").first().click(); await p.waitForTimeout(400);
const col = await p.evaluate(() => [...document.querySelectorAll(".dept-ov-more .dept-kv span.down, .dept-ov-more .dept-kv span.up")].map(e => getComputedStyle(e).color));
ok(col.length && col.every(c => c === "rgb(255, 138, 138)" || c === "rgb(79, 209, 165)"), "Finance dropdown: losses red and gains green inside the values (Moderate / Risk trade)", JSON.stringify(col));
const p2 = await (await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })).newPage();
await p2.context().addInitScript(([base]) => { if (!sessionStorage.getItem("s")) { sessionStorage.setItem("s", 1); localStorage.setItem("jarvis_api_base_v2", base); localStorage.setItem("max_pass", "pw"); } }, [B]);
await p2.goto(B + "/"); await p2.waitForTimeout(5000); await p2.evaluate(() => { document.getElementById("homeStatus").textContent = "Standby · listening — say “Max”"; });
ok(!(await over(p2)), "home: status line not covered on a small 360 px phone either");
ok(!errs.length, "no page errors", errs.join(" | "));
await b.close(); sP.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
