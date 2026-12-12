// 8 Dec 2026 (Mark): Ads › All about sea — search bar, Needs attention, then the next posts exactly as Facebook will show them
// (picture drawn by the same layout engine as Max-Social), with Approve and Reject — Reject makes Max write another post.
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
const ads = depts.depts.find(d => d.subs.some(s => s.id === "allaboutsea")), aas = ads.subs.find(s => s.id === "allaboutsea");
aas.checks.push({ name: "Posts approved", ok: false, detail: "2 post(s) wait for your approval — see them below", soft: true });
const kf = { template: "keyfacts", title: "SOLAS 1974 at a glance", source_line: "Source: IMO, SOLAS 1974", caption: "SOLAS sets the minimum safety standards for ships. Share with your crew.",
  data: { cols: { a: { label: "Adopted", value: "1 Nov 1974", sub: ["IMO, London"] }, b: { label: "In force", value: "25 May 1980", sub: ["Tacit acceptance"] } }, blocks: [{ label: "Applies to", lines: ["Ships on international voyages"] }], list: { label: "Main chapters", items: ["II-2 Fire protection", "III Life-saving appliances", "V Safety of navigation"] } },
  facts: [{ text: "Adopted 1 Nov 1974", must_appear: ["1 November 1974"], sources: ["https://www.imo.org/a", "https://en.wikipedia.org/b"] }] };
const tl = { template: "timeline", title: "STCW milestones", source_line: "Source: IMO, STCW", caption: "Key STCW dates. Share with your crew.", data: { items: [{ year: "1978", head: "Convention adopted", sub: "7 July 1978" }, { year: "1984", head: "Enters into force", sub: "28 April 1984" }, { year: "2012", head: "Manila amendments in force", sub: "1 January 2012" }] }, facts: [] };
let posts = [{ id: 7, status: "pending", title: kf.title, caption: kf.caption, content: kf, checks: [{ state: "ok" }, { state: "ok" }], hold_reasons: [] }, { id: 8, status: "held", title: tl.title, caption: tl.caption, content: tl, checks: [{ state: "bad" }], hold_reasons: ["Fact 2: imo.org: not found on page: 28 April 1984"] }];
let approved = null, rejected = null;
const sP = http.createServer(async (q, r) => { const u = q.url.split("?")[0];
  if (q.method === "OPTIONS") return J(r, {});
  if (u === "/health") return J(r, { ok: true, version: "max-worker-2026-12-08l", google: "linked", database: "bound" });
  if (u === "/api/depts") return J(r, depts);
const NEXT_SLOT = (() => { const d = new Date(); for (let k = 0; k < 8; k++) { const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + k, 12); if (t > Date.now() && [1, 3, 5].includes(new Date(t).getUTCDay())) return t / 1000; } })();   // the next Mon/Wed/Fri 8 pm Manila (was a fixed date that has passed)
  if (u === "/api/social/queue") return J(r, { posts, scheduled: [{ id: 3, title: "MARPOL annexes", slot_utc: NEXT_SLOT }], notes: { 7: "SOLAS 1974" }, redo: [] });
  if (u === "/api/social/approve") { const ch = []; for await (const c of q) ch.push(c); approved = { id: new URL(q.url, "http://x").searchParams.get("id"), size: Buffer.concat(ch).length, png: Buffer.concat(ch).includes(Buffer.from("PNG")) }; return J(r, { ok: true, scheduled_utc: "2026-12-14T12:00:00Z" }); }
  if (u === "/api/social/prepare") return J(r, { ok: true, made: ["MARPOL Annex VI at a glance"], skipped: [], ready: 3 });
  if (u === "/api/social/reject") { rejected = new URL(q.url, "http://x").searchParams.get("id"); posts = posts.filter(p => String(p.id) !== rejected); return J(r, { ok: true, redo: "new post(s): MLC 2006 at a glance" }); }
  if (u.startsWith("/api/")) return J(r, {});
  if (u.startsWith("/social/")) { r.writeHead(200, { "Content-Type": u.endsWith(".js") ? "text/javascript" : "font/ttf" }); return r.end(fs.readFileSync(path.join(dir, u))); }
  const f = { "/sw.js": "sw.js", "/sealex.html": "sealex.html" }[u] || "index.html"; r.writeHead(200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : "text/html" }); r.end(fs.readFileSync(path.join(dir, f))); });
await new Promise(r => sP.listen(8059, r));
const B = "http://127.0.0.1:8059";
const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ["--no-sandbox"] });
const ctx = await b.newContext({ ...devices["Pixel 7"] });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
await ctx.addInitScript(([base]) => { if (!sessionStorage.getItem("s")) { sessionStorage.setItem("s", 1); localStorage.setItem("jarvis_api_base_v2", base); localStorage.setItem("max_pass", "pw"); } }, [B]);
const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => d.accept());
await p.goto(B + "/"); await p.waitForTimeout(5000);
await p.click(`[data-dept="${ads.id}"]`); await p.waitForTimeout(400);
await p.locator(".dept-icons button", { hasText: "All about sea" }).click(); await p.waitForTimeout(2500);
const t = await p.textContent("#deptBody");
ok(!(await p.isVisible("#deptSearch")) && /Needs your attention/.test(t) && /wait for your approval/.test(t) && /This week’s posts · Mon, Wed, Fri 8 pm/.test(t), "no search bar; Needs your attention, then this week’s 3 posts (Mon, Wed, Fri)", t.slice(0, 300));
ok(await p.locator(".fb-post").count() === 2 && /MARPOL annexes✓ approved/.test(t) && /All About Sea/.test(t) && /SOLAS sets the minimum/.test(t) && (t.match(/waiting for your OK/g) || []).length === 2, "approved post = one line with its title; the 2 others look like the Facebook post, waiting for OK", t.slice(0, 600));
const img = await p.evaluate(() => [...document.querySelectorAll(".fb-img")].map(c => [c.width, c.height]));
ok(img.length === 2 && img.every(([w, h]) => w === 1080 && h >= 1080 && h <= 1350), "the picture is drawn by Max-Social's layout engine at 1080 px wide, 1:1 to 4:5", JSON.stringify(img));
ok(/Held:.*28 April 1984/.test(t) && /Approve anyway/.test(t) && /↻ Remake/.test(t), "held post shows the reason, Approve anyway and Remake");
await p.screenshot({ path: process.env.SHOT_DIR + "/all-about-sea.png", fullPage: true });
await p.waitForFunction(() => document.querySelectorAll(".fb-img").length === 2, null, { timeout: 8000 }).catch(() => {}); await p.locator(".fb-wrap").first().locator(".fb-ap").click(); const seen = await p.waitForFunction(() => /Approved — goes out/.test(document.querySelector("#deptBody").textContent), null, { timeout: 1400 }).then(() => true, async () => { console.log("MSG:", await p.locator(".fb-msg").allInnerTexts()); return false; }); await p.waitForTimeout(1500);
ok(approved && approved.id === "7" && approved.png && seen, "Approve sends the picture (PNG) and caption through Max to Max-Social and shows the time it goes out", JSON.stringify(approved));
await p.locator(".fb-wrap").nth(1).locator(".fb-rj").click(); await p.waitForTimeout(3500);
ok(rejected === "8" && await p.locator(".fb-post").count() === 1, "Remake skips the post and Max writes another (the list refreshes)", rejected);
ok(!errs.length, "no page errors", errs.join(" | "));
await b.close(); sP.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
