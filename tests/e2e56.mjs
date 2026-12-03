// 3 Dec 2026 (Mark): departments — one icon each on the left and right of home, a window per department, a detail window per sub-department, works from the saved copy when the server is down.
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
  depts = await T.deptStatus({ MAX_MEMORY: db }); }
const sP = http.createServer(async (q, r) => { const u = q.url.split("?")[0];
  if (q.method === "OPTIONS") return J(r, {});
  if (u === "/health") return J(r, { ok: true, version: "max-worker-2026-12-03a", google: "linked", database: "bound" });
  if (u === "/api/depts") { calls++; return down ? J(r, { error: "down" }, 500) : J(r, depts); }
  if (u.startsWith("/api/")) return J(r, {});
  const f = { "/sw.js": "sw.js", "/sealex.html": "sealex.html" }[u] || "index.html"; r.writeHead(200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : "text/html" }); r.end(fs.readFileSync(path.join(dir, f))); });
await new Promise(r => sP.listen(8056, r));
const B = "http://127.0.0.1:8056";
const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ["--no-sandbox"] });
const ctx = await b.newContext({ ...devices["Pixel 7"] });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
await ctx.addInitScript(([base]) => { if (!sessionStorage.getItem("s")) { sessionStorage.setItem("s", 1); localStorage.setItem("jarvis_api_base_v2", base); localStorage.setItem("max_pass", "pw"); } }, [B]);
const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
await p.goto(B + "/"); await p.waitForTimeout(5500);
ok(await p.locator("#deptL button").count() === 4 && await p.locator("#deptR button").count() === 4, "4 department icons on the left, 4 on the right");
ok(await p.isVisible("#deptL") && await p.isVisible("#deptR"), "both panels show on the home screen");
ok(calls >= 1 && await p.evaluate(() => !!JSON.parse(localStorage.getItem("max_depts_v1") || "null")), "the department check was loaded and saved on the phone", calls);
const ov = await p.evaluate(() => { const a = document.querySelector("#deptL").getBoundingClientRect(), b = document.querySelector("#maxOrb").getBoundingClientRect(), c = document.querySelector("#deptR").getBoundingClientRect(); return { l: a.right, orbL: b.left, r: c.left, orbR: b.right, w: innerWidth, sw: document.documentElement.scrollWidth }; });
ok(ov.sw <= ov.w, "no sideways scrolling", JSON.stringify(ov));
await p.screenshot({ path: process.env.SHOT_DIR + "/dept-home.png" });
await p.click('#deptL [data-dept="library"]'); await p.waitForTimeout(400);
ok(await p.isVisible("#deptScreen") && await p.locator(".dept-card").count() === 5, "Library window shows its 5 sub-departments");
await p.screenshot({ path: process.env.SHOT_DIR + "/dept-library.png" });
await p.locator(".dept-card", { hasText: "Research" }).click(); await p.waitForTimeout(300);
ok(await p.locator("#deptTitle").textContent() === "Research" && /Guard/.test(await p.textContent("#deptBody")) && /Analyst/.test(await p.textContent("#deptBody")), "Research opens its own detail window with Analyst and Guard");
await p.screenshot({ path: process.env.SHOT_DIR + "/dept-research.png" });
await p.click("#deptBack"); await p.waitForTimeout(200);
ok(await p.locator(".dept-card").count() === 5, "Back goes to the Library window");
await p.click("#deptBack"); await p.waitForTimeout(200);
ok(await p.isVisible("#homeScreen"), "Back again goes home");
await p.click('#deptR [data-dept="system"]'); await p.waitForTimeout(300);
ok(await p.locator(".dept-card").count() === 4 && /GENO/.test(await p.textContent("#deptSub")), "System window: GENO and 4 sub-departments");
// server down: the saved copy still opens
down = true; await p.reload(); await p.waitForTimeout(5500);
await p.click('#deptL [data-dept="finance"]'); await p.waitForTimeout(400);
ok(await p.locator(".dept-card").count() === 3, "with the server down the Finance window still opens from the saved copy");
ok(!errs.length, "no page errors", errs.join(" | "));
await b.close(); sP.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
