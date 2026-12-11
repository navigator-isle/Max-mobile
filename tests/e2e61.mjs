// 10 Dec 2026 (Mark): Secretary › Calendar — reminders only, one line each, edit/delete, Add reminder / alarm at the bottom. Based on: departments — one icon each on the left and right of home, a window per department, a detail window per sub-department, works from the saved copy when the server is down.
if (!process.env.SHOT_DIR) process.env.SHOT_DIR = (await import("node:os")).tmpdir();
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(process.env.PW_REQUIRE || import.meta.url); const { chromium, devices } = require("playwright");
const [, , pagePath, workerPath] = process.argv, dir = path.dirname(pagePath);
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const J = (r, o, s = 200) => { r.writeHead(s, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" }); r.end(JSON.stringify(o)); };
// real department data from the worker, run on an in-memory database
const { DatabaseSync } = await import("node:sqlite");
const src = fs.readFileSync(path.join(dir, "tests/test-worker47.mjs"), "utf8");
let down = false, calls = 0, depts = null; const calls2 = [];
{ const { __test: T } = await import(workerPath); const D1 = (await import("data:text/javascript," + encodeURIComponent(src.split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
  const db = new D1(new DatabaseSync(":memory:")); globalThis.fetch0 = globalThis.fetch;
  await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
  await db.prepare("INSERT INTO max_notes VALUES ('a','SOLAS 1974','Maritime › IMO › Conventions','[]','<p>Safety of life at sea, chapter text</p>',null,1,1,0)").run();
  depts = await T.deptStatus({ MAX_MEMORY: db });
  const rk = depts.depts.find(d => d.id === "finance").subs.find(x => x.id === "fund").parts.find(x => x.id === "risk");   // 8 Dec 2026: books by category
  rk.detail.since = "2026-12-08"; rk.detail.books = [{ id: "trend", cat: "Crypto", name: "Hourly trend (BTC + SOL)", php: 101200, pct: 1.2, trades: 2, wins: 1, holds: [] }, { id: "rot", cat: "Crypto", name: "Rotation (top 3 of 10 coins)", php: 96500, pct: -3.5, trades: 0, wins: 0, holds: ["ETH"], pos: [{ coin: "ETH", entry: 3100, now: 2990, php: 96500, pct: -3.55 }] },
    { id: "pm", cat: "PSE", name: "PSE momentum (1 stock)", php: 104000, pct: 4, trades: 0, wins: 0, holds: ["ICT"], ccy: "PHP", pos: [{ coin: "ICT", qty: 126.2, entry: 790, now: 822.5, php: 104000, pct: 2.8, sell: "sell below ₱671" }] }, { id: "hgold", cat: "Commodities", name: "Hold gold", php: 100800, pct: 0.8, trades: 0, wins: 0, holds: ["GOLD"], pos: [{ coin: "GOLD", entry: 4200, now: 4234, php: 100800, pct: 0.8 }] }]; }
{ const cal = depts.depts.find(d => d.id === "secretary").subs.find(x => x.id === "calendar"), t = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);   // 11 Dec 2026: events waiting for his OK
  cal.detail = { pending: [{ key: t + "|a", date: t, text: "Passage Planner: 14 days of closed testing done — apply for production", from: "apps" }, { key: t + "|b", date: t, text: "Renew the bridge chart folio", from: "library" }] };
}
let calPost = [];
const sP = http.createServer(async (q, r) => { const u = q.url.split("?")[0];
  if (q.method === "OPTIONS") return J(r, {});
  if (u === "/health") return J(r, { ok: true, version: "max-worker-2026-12-06b", google: "linked", database: "bound" });
  if (u === "/api/depts") { calls++; return down ? J(r, { error: "down" }, 500) : J(r, depts); }
  if (u === "/api/calendar/event") { const ch = []; for await (const c of q) ch.push(c); calls2.push([q.method, q.url, Buffer.concat(ch).toString()]); return J(r, q.method === "GET" ? { event: { id: "Wakeupd", start: "2026-12-01T06:30:00" } } : { ok: true, deleted: true, event: { id: "x" } }); }
  if (u === "/api/calendar/find") { const ev = [], now = new Date(); now.setHours(0,0,0,0);
    const R = [["06:30","Wake up","d"],["06:45","Exercise & drink water","d"],["07:00","Chicken feed and watering plants","d"],["07:30","Marco take bath and vitamins","wd"],["08:00","Marco go to school","wd"],["10:30","Cleaning, drink water","we"],["13:00","Drink water","d"],["16:15","Chicken feed and watering plants","d"],["18:00","Take a bath and drink water","d"],["19:30","Review and study","d"]];
    for (let k = 0; k < 14; k++) for (const [t, n, d] of R) { const x = new Date(now.getTime() + k * 864e5), w = x.getDay(); if (d === "wd" && (w === 0 || w === 6)) continue; if (d === "we" && w > 0 && w < 6) continue; const [h, m] = t.split(":"); x.setHours(+h, +m); ev.push({ id: n.replace(/\W/g, "") + k, series: n.replace(/\W/g, "") + d, title: "⏰ " + n, start: x.toISOString(), reminders: [0], recurring: true }); }
    const d1 = new Date(now.getTime() + 5 * 864e5); d1.setHours(14, 0); ev.push({ id: "dentist1", series: "", title: "Dentist", start: d1.toISOString(), reminders: [60] });
    return J(r, { events: ev }); }
  if (u === "/api/secretary/calendar") { const ch = []; for await (const c of q) ch.push(c); calPost.push(JSON.parse(Buffer.concat(ch).toString())); return J(r, { ok: true }); }
  if (u.startsWith("/api/")) return J(r, {});
  const f = { "/sw.js": "sw.js", "/sealex.html": "sealex.html" }[u] || "index.html"; r.writeHead(200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : "text/html" }); r.end(fs.readFileSync(path.join(dir, f))); });
await new Promise(r => sP.listen(8056, r));
const B = "http://127.0.0.1:8056";
const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ["--no-sandbox"] });
const ctx = await b.newContext({ ...devices["Pixel 7"] });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
await ctx.addInitScript(([base]) => { if (!sessionStorage.getItem("s")) { sessionStorage.setItem("s", 1); localStorage.setItem("jarvis_api_base_v2", base); localStorage.setItem("max_pass", "pw"); } }, [B]);
const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
await p.goto(B + "/"); await p.waitForTimeout(5500); p.on("dialog", d => d.accept());
await p.click('#deptL [data-dept="secretary"], #deptR [data-dept="secretary"]'); await p.waitForTimeout(500);
await p.locator("#deptHeadIcons button", { hasText: "Calendar" }).click(); await p.waitForTimeout(1500);
const pend = await p.locator(".cal-pend").allInnerTexts();
ok(pend.length === 2 && /Passage Planner: 14 days of closed testing done — apply for production/.test(pend[0]) && /from Apps/.test(pend[0]) && /from To-do/.test(pend[1]) && await p.locator(".cal-pend .cal-ok").count() === 2 && await p.locator(".cal-pend .cal-skip").count() === 2 && !(await p.locator(".dept-actions").count()), "events waiting for OK: full text, where it came from, small ✓ / ✕ (no long Add/Done buttons)", JSON.stringify(pend));
await p.screenshot({ path: process.env.SHOT_DIR + "/cal-pending.png" });
await p.locator(".cal-pend .cal-skip").first().click(); await p.waitForTimeout(800);
ok(calPost.length === 1 && calPost[0].action === "skip" && calPost[0].key.endsWith("|a") && await p.locator(".cal-pend").count() === 1 && /Waiting for your OK · 1/.test(await p.textContent("#deptBody")), "✕ skips it and the row goes away at once", JSON.stringify(calPost));
const rows = await p.locator(".cal-row:not(.cal-pend)").allInnerTexts();
ok(rows.length >= 9 && rows.length < 20, "each reminder shows once, not once per day", rows.length);
ok(/6:30 AM\s*Wake up\s*every day/.test(rows[0]) && rows.some(r => /Marco go to school\s*Mon–Fri/.test(r)) && rows.some(r => /Cleaning, drink water\s*Sat–Sun/.test(r)), "time, title and how it repeats", rows.slice(0, 3).join(" | "));
ok(/Dentist/.test(rows[rows.length - 1]) && !/Calendar events|Tasks ·/.test(await p.textContent("#deptBody")), "one-time reminders after the daily ones; no event or task lists");
ok(await p.locator(".cal-row:not(.cal-pend) .cal-ed").count() === rows.length && await p.locator(".cal-row:not(.cal-pend) .cal-del").count() === rows.length, "small edit and delete buttons on every line");
ok(await p.evaluate(() => Math.abs(innerHeight - document.querySelector("#calAdd").getBoundingClientRect().bottom) < 40), "Add reminder / alarm fixed at the bottom");
await p.locator(".cal-row:not(.cal-pend)").first().locator(".cal-ed").click(); await p.waitForTimeout(200);
ok(await p.inputValue("#calTitle") === "Wake up" && await p.inputValue("#calTime") === "06:30" && await p.inputValue("#calDays") === "daily", "edit opens with the reminder filled in");
await p.fill("#calTime", "06:15"); await p.click("#calSave"); await p.waitForTimeout(800);
const patch = calls2.find(c => c[0] === "PATCH"), pb = patch && JSON.parse(patch[2]);
ok(pb && pb.id === "Wakeupd" && pb.start === "2026-12-01T06:15" && pb.recurrence[0] === "RRULE:FREQ=DAILY" && pb.title === "⏰ Wake up", "Save changes the whole repeating reminder (its first day kept, new time)", patch && patch[2]);
await p.waitForTimeout(800);
await p.locator(".cal-row", { hasText: "Drink water" }).first().locator(".cal-del").click(); await p.waitForTimeout(500);
ok(calls2.some(c => c[0] === "DELETE" && /series=1/.test(c[1])), "delete removes the reminder with every day it repeats (after asking)");
await p.click("#calAdd"); await p.waitForTimeout(200); await p.fill("#calTitle", "Feed the dog"); await p.fill("#calTime", "17:00"); await p.selectOption("#calDays", "weekdays"); await p.click("#calSave"); await p.waitForTimeout(600);
const post = calls2.find(c => c[0] === "POST"), b2 = post && JSON.parse(post[2]);
ok(b2 && b2.title === "⏰ Feed the dog" && /T17:00$/.test(b2.start) && b2.recurrence === "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" && b2.reminderMinutes === 0, "Add makes a repeating alarm at its time", post && post[2]);
ok(!errs.length, "no page errors", errs.join(" | "));
await b.close(); sP.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
