// 9 Dec 2026 (Mark): Ads › Gundam Isle — second Facebook page; same Facebook-style previews with Approve / Reject, Gundam Isle look
if (!process.env.SHOT_DIR) process.env.SHOT_DIR = (await import("node:os")).tmpdir();
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(process.env.PW_REQUIRE || import.meta.url); const { chromium, devices } = require("playwright");
const [, , pagePath, workerPath] = process.argv, dir = path.dirname(pagePath);
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const J = (r, o, s = 200) => { r.writeHead(s, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" }); r.end(JSON.stringify(o)); };
const { DatabaseSync } = await import("node:sqlite");
const src = fs.readFileSync(path.join(dir, "tests/test-worker47.mjs"), "utf8");
const { __test: T } = await import(workerPath); const D1 = (await import("data:text/javascript," + encodeURIComponent(src.split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
const db = new D1(new DatabaseSync(":memory:"));
const depts = await T.deptStatus({ MAX_MEMORY: db });
const ads = depts.depts.find(d => d.subs.some(s => s.id === "gundamisle")), gi = ads && ads.subs.find(s => s.id === "gundamisle");
ok(!!gi && gi.name === "Gundam Isle", "Ads has a Gundam Isle sub-department next to All about sea", JSON.stringify(ads && ads.subs.map(s => s.id)));
const URL1 = "https://hobbyisle.com/gundam/perfect-grade-list/";
const dyk = { page: "gundam", template: "didyouknow", title: "Perfect Grade facts", source_line: "Source: Hobby Isle, PG list", caption: "The biggest Gunpla grade, in 3 quick facts. #Gunpla #Gundam\n\n" + URL1,
  data: { rows: [{ key: "1", text: "First PG kit came out in 1998" }, { key: "2", text: "Every PG kit is 1/60 scale" }, { key: "3", text: "Inner frame, full detail" }] }, facts: [] };
const kf = { page: "gundam", template: "keyfacts", title: "PG Unleashed RX-78-2", source_line: "Source: Hobby Isle, PG list", caption: "A full rebuild of the first Gundam. #Gunpla\n\n" + URL1,
  data: { cols: { a: { label: "Grade", value: "PG Unleashed", sub: ["1/60 scale"] }, b: { label: "Released", value: "Dec 2020", sub: ["Japan"] } }, blocks: [{ label: "Why it stands out", lines: ["Layered inner frame", "Light-up parts"] }] }, facts: [] };
let posts = [{ id: 21, page: "gundam", status: "pending", title: dyk.title, caption: dyk.caption, content: dyk, checks: [{ state: "ok" }, { state: "ok" }], hold_reasons: [] }, { id: 22, page: "gundam", status: "pending", title: kf.title, caption: kf.caption, content: kf, checks: [{ state: "ok" }], hold_reasons: [] }];
let approved = null, rejected = null, qPage = null, prepPage = null;
const sP = http.createServer(async (q, r) => { const u = q.url.split("?")[0], sp = new URL(q.url, "http://x").searchParams;
  if (q.method === "OPTIONS") return J(r, {});
  if (u === "/health") return J(r, { ok: true, version: "max-worker-2026-12-09d", google: "linked", database: "bound" });
  if (u === "/api/depts") return J(r, depts);
  if (u === "/api/social/queue") { qPage = sp.get("page"); return J(r, { page: "gundam", token: true, posts, scheduled: [], src: { 21: URL1, 22: URL1 } }); }
  if (u === "/api/social/approve") { const ch = []; for await (const c of q) ch.push(c); approved = { id: sp.get("id"), png: Buffer.concat(ch).includes(Buffer.from("PNG")) }; return J(r, { ok: true, scheduled_utc: "2026-12-10T12:00:00Z" }); }
  if (u === "/api/social/prepare") { prepPage = sp.get("page"); return J(r, { ok: true, made: ["RG Nu Gundam"], skipped: [], ready: 3 }); }
  if (u === "/api/social/reject") { rejected = sp.get("id"); posts = posts.filter(p => String(p.id) !== rejected); return J(r, { ok: true, redo: "new post(s): RG Nu Gundam" }); }
  if (u.startsWith("/api/")) return J(r, {});
  if (u.startsWith("/social/")) { r.writeHead(200, { "Content-Type": u.endsWith(".js") ? "text/javascript" : "font/ttf" }); return r.end(fs.readFileSync(path.join(dir, u))); }
  const f = { "/sw.js": "sw.js", "/sealex.html": "sealex.html" }[u] || "index.html"; r.writeHead(200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : "text/html" }); r.end(fs.readFileSync(path.join(dir, f))); });
await new Promise(r => sP.listen(8060, r));
const B = "http://127.0.0.1:8060";
const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ["--no-sandbox"] });
const ctx = await b.newContext({ ...devices["Pixel 7"] });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
await ctx.addInitScript(([base]) => { if (!sessionStorage.getItem("s")) { sessionStorage.setItem("s", 1); localStorage.setItem("jarvis_api_base_v2", base); localStorage.setItem("max_pass", "pw"); } }, [B]);
const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => d.accept());
await p.goto(B + "/"); await p.waitForTimeout(5000);
await p.click(`[data-dept="${ads.id}"]`); await p.waitForTimeout(400);
await p.locator(".dept-icons button", { hasText: "Gundam Isle" }).click(); await p.waitForTimeout(2500);
await p.waitForFunction(() => document.querySelectorAll(".fb-img").length === 2, null, { timeout: 8000 }).catch(() => {});
const t = await p.textContent("#deptBody");
ok(qPage === "gundam", "the window asks Max for the Gundam Isle queue only", String(qPage));
ok(await p.locator(".fb-post").count() === 2 && /Gundam Isle/.test(t) && !/All About Sea/.test(t) && /Goes out after you approve · (Tue|Thu|Sat)/.test(t), "posts show as Gundam Isle Facebook posts, going out Tue/Thu/Sat 8 pm", t.slice(0, 400));
ok(/from hobbyisle\.com\/gundam\/perfect-grade-list\//.test(t), "each post names the Hobby Isle page it was made from");
const look = await p.evaluate(() => { const c = document.querySelector(".fb-img"), x = c.getContext("2d").getImageData(5, 5, 1, 1).data; return [c.width, x[0], x[1], x[2]]; });
ok(look[0] === 1080 && look[1] < 30 && look[3] < 40, "Gundam Isle card colours (dark gunmetal), 1080 px wide", JSON.stringify(look));
await p.screenshot({ path: process.env.SHOT_DIR + "/gundam-isle.png", fullPage: true });
await p.locator(".fb-wrap").first().locator(".fb-ap").click(); await p.waitForTimeout(2000);
ok(approved && approved.id === "21" && approved.png, "Approve sends the picture through Max to Max-Social", JSON.stringify(approved));
await p.locator(".fb-wrap").nth(1).locator(".fb-rj").click(); await p.waitForTimeout(3500);
ok(rejected === "22", "Reject skips the post and Max writes another", String(rejected));
await p.click(".fb-make"); await p.waitForTimeout(1200);
ok(prepPage === "gundam" && /New: RG Nu Gundam/.test(await p.textContent("#deptBody")), "✎ Make posts now writes Gundam Isle posts", String(prepPage));
ok(!errs.length, "no page errors", errs.join(" | "));
await b.close(); sP.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
