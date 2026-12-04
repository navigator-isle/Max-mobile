// 1 Dec 2026 (Mark): SeaLex research team in SeaLex — live updates from Max's server, conventions from his notes, offline fallback, "Check now".
import http from "node:http"; import path from "node:path"; import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(process.env.PW_REQUIRE || import.meta.url); const { chromium } = require("playwright");
const [, , pagePath] = process.argv, dir = path.dirname(pagePath);
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
let runs = 0, hdr = "", dataOn = true;
const upd = { id: "sx-abc", title: "IMO adopts new MARPOL amendment on sulphur", date: "25 Nov 2026", sort: Date.parse("2026-11-25"), status: ["New", "s-guid"], codes: ["MARPOL"], lead: "MEPC adopted amendments.", points: ["Point one"], onboard: [], src: [["IMO press briefings", "https://www.imo.org/x"]], ap: {}, desk: "imo", official: true };
const J = (r, o, s = 200) => { r.writeHead(s, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" }); r.end(JSON.stringify(o)); };
const srv = http.createServer((q, r) => {
  if (q.method === "OPTIONS") return J(r, {});
  if (q.url.startsWith("/api/sealex/data")) { hdr = q.headers["x-max-pass"] || ""; return dataOn ? J(r, { updates: [upd], runs: { imo: { at: Date.now() } }, codes: [], at: Date.now() }) : J(r, { error: "x" }, 500); }
  if (q.url.startsWith("/api/sealex/run")) { runs++; return J(r, { added: 1 }); }
  const f = path.join(dir, q.url === "/" ? "sealex.html" : q.url.split("?")[0]); if (fs.existsSync(f)) { r.writeHead(200, { "Content-Type": "text/html" }); return r.end(fs.readFileSync(f)); } r.writeHead(404); r.end(); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 800 } }), p = await ctx.newPage(); const errs = [];
p.on("pageerror", e => errs.push(e.message));
await ctx.addInitScript(([base]) => { try { if (!localStorage.getItem("max_pass")) { localStorage.setItem("jarvis_api_base_v2", base); localStorage.setItem("max_pass", "secret1"); } } catch (e) {} }, ["http://127.0.0.1:" + port]);
await p.goto("http://127.0.0.1:" + port + "/sealex.html"); await p.waitForTimeout(1200);
ok(hdr === "secret1", "SeaLex asks Max's server with Max's passcode", hdr);
ok(await p.evaluate(() => /IMO adopts new MARPOL amendment/.test(document.body.innerText)), "the team's update shows in Latest updates");
ok(await p.evaluate(() => !/Research team/.test(document.body.innerText) && !/Set up your ship/.test(document.body.innerText)), "home list: no Research team line and no Set up your ship (4 Dec 2026)");
await p.evaluate(() => teamRun()); await p.waitForTimeout(900);
ok(runs === 1, "a desk run still works (Check now is in Max › SeaLex)", runs);
const n = await p.evaluate(() => ({ conv: allCodes().filter(c => c.cat === "conv").length, salvage: allCodes().some(c => c.ab === "Salvage"), mlcDup: allCodes().filter(c => /^MLC/.test(c.ab)).length }));
ok(n.conv >= 30 && n.salvage, "conventions from the notes are in SeaLex (e.g. Salvage)", JSON.stringify(n));
ok(n.mlcDup === 1, "MLC is not duplicated by the ILO note", n.mlcDup);
await p.evaluate(() => { view = "codes"; render(); openCode = "Salvage"; render(); }); await p.waitForTimeout(300);
ok(await p.evaluate(() => /Salvage/.test(document.getElementById("app")?.innerText || document.body.innerText)), "a note-built convention opens without errors");
// server down: the last data stays, the notes copy still works
dataOn = false; await p.reload(); await p.waitForTimeout(1000);
ok(await p.evaluate(() => /IMO adopts new MARPOL amendment/.test(JSON.stringify(XUPD.map(u => u.title))) && allCodes().some(c => c.ab === "Salvage")), "offline: last team data and note conventions are still there");
ok(!errs.length, "no page errors", errs.join(" | "));
await b.close(); srv.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
