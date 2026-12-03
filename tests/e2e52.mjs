// 29 Nov 2026 (Mark): note editor — indent and bullets under bullets, checklist, more formats, automatic saving, remembers the place
// in a note (even after the app is closed), attachments appear inside the note.
if (!process.env.SHOT_DIR) process.env.SHOT_DIR = (await import("node:os")).tmpdir();
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(process.env.PW_REQUIRE || import.meta.url); const { chromium, devices } = require("playwright");
const [, , pagePath] = process.argv, dir = path.dirname(pagePath);
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const J = (r, o, s = 200) => { r.writeHead(s, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" }); r.end(JSON.stringify(o)); };
const sP = http.createServer(async (q, r) => { const u = q.url.split("?")[0];
  if (q.method === "OPTIONS") return J(r, {});
  if (u === "/health") return J(r, { ok: true, version: "max-worker-2026-11-29a", google: "linked", database: "bound" });
  if (u === "/api/attachment") { const c = []; for await (const x of q) c.push(x); return J(r, { attachment: { kind: "document", title: "Crew list", topic: "Ship", summary: "Crew list for voyage 12 CREWMARK.", points: ["12 crew"], dates: [], amounts: [], text: "Crew list text" } }); }
  if (u.startsWith("/api/")) return J(r, {});
  const f = u.endsWith("sw.js") ? "sw.js" : "index.html"; r.writeHead(200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : "text/html" }); r.end(fs.readFileSync(path.join(dir, f))); }).listen(8052);
const B = "http://127.0.0.1:8052";
const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ["--no-sandbox"] });
const ctx = await b.newContext({ ...devices["Pixel 7"] });
const long = Array.from({ length: 90 }, (_, i) => `<p>Line number ${i + 1} of the long note</p>`).join("");
const notes = JSON.stringify([{ id: "long1", title: "Long note", category: "Maritime › IMO", tags: [], body: long, createdAt: Date.now(), updatedAt: Date.now(), analysis: null }]);
await ctx.addInitScript(([base, n]) => { if (!sessionStorage.getItem("s")) { sessionStorage.setItem("s", 1); localStorage.setItem("jarvis_api_base_v2", base); localStorage.setItem("max_pass", "pw"); localStorage.setItem("max_notes_migrated_v1", "1"); localStorage.setItem("max_notes_v3", n); } }, [B, notes]);
const p = await ctx.newPage(); const errs = [], dialogs = []; p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => { dialogs.push(d.message()); d.dismiss(); });
await p.goto(B + "/"); await p.waitForTimeout(1500);
const NK = "max_notes_v3";
const stored = () => p.evaluate(k => JSON.parse(localStorage.getItem(k) || "[]"), NK);
await p.evaluate(() => document.getElementById("dockNotes").click()); await p.waitForTimeout(600);
await p.click("#newNote"); await p.waitForTimeout(400);
await p.fill("#editorTitle", "Bridge routine");
await p.click("#editorBody"); await p.keyboard.type("- Before departure"); await p.keyboard.press("Enter"); await p.keyboard.type("Check steering gear");
let html = await p.innerHTML("#editorBody");
ok(/<ul>.*Before departure.*<\/ul>/s.test(html) && !/- Before/.test(html), 'typing "- " makes a bullet list', html);
// indent with the Tab key: bullet under bullet
await p.keyboard.press("Tab");
ok(await p.locator("#editorBody ul > li > ul > li").count() === 1 && /Check steering gear/.test(await p.locator("#editorBody ul > li > ul > li").first().textContent()), "Tab puts a bullet under the bullet above");
await p.keyboard.press("Enter"); await p.keyboard.type("Test engines");
// Shift+Tab brings it out again
await p.keyboard.press("Shift+Tab");
ok(await p.locator("#editorBody li", { hasText: /^Test engines/ }).count() === 1 && await p.locator("#editorBody ul ul li", { hasText: /^Test engines/ }).count() === 0, "Shift+Tab brings a bullet back out");
await p.keyboard.press("Enter"); await p.keyboard.type("Arrival");
// toolbar buttons
await p.waitForTimeout(200);
ok(await p.locator("#fmtBar [data-act=indent]").isVisible() && await p.locator("#fmtBar [data-act=outdent]").isVisible() && await p.locator("#fmtBar [data-act=todo]").isVisible() && await p.locator("#fmtBar [data-act=table]").isVisible(), "the format bar has indent, outdent, checklist and table buttons");
await p.locator("#editorBody li", { hasText: /^Arrival/ }).last().click();
await p.click("#fmtBar [data-act=indent]"); await p.waitForTimeout(100);
ok(await p.locator("#editorBody ul ul li", { hasText: "Arrival" }).count() >= 1, "the ⇥ button indents too");
// plain paragraph indent
await p.keyboard.press("End"); await p.keyboard.press("Enter"); await p.keyboard.press("Enter"); await p.keyboard.press("Enter"); await p.keyboard.type("Plain line");
await p.click("#fmtBar [data-act=indent]");
ok(await p.locator("#editorBody [data-ind='1']").count() === 1, "a normal line can be indented");
await p.click("#fmtBar [data-act=outdent]");
ok(await p.locator("#editorBody [data-ind]").count() === 0, "and moved back");
// more formats
await p.keyboard.press("Enter"); await p.click("#fmtBar [data-act=todo]"); await p.keyboard.type("Pack documents"); await p.keyboard.press("Enter"); await p.keyboard.type("Sign off");
ok(await p.locator("#editorBody ul.todo > li").count() === 2, "checklist makes ticked-able items");
const li = p.locator("#editorBody ul.todo > li").first(), bb = await li.boundingBox(); await p.mouse.click(bb.x + 8, bb.y + 8);
ok(await p.locator("#editorBody ul.todo > li[data-done='1']").count() === 1, "tapping the box ticks the item");
await p.keyboard.press("Enter"); await p.keyboard.press("Enter"); await p.click("#fmtBar [data-act=table]");
ok(await p.locator("#editorBody table td").count() === 9, "a table can be inserted");
await p.locator("#editorBody > :is(div,p)", { hasText: "Plain line" }).click({ clickCount: 3 }); await p.click("#fmtBar [data-cmd=strikeThrough]"); await p.selectOption("#alignPick", "justifyCenter");
html = await p.innerHTML("#editorBody");
ok(/<(strike|s|del)\b/.test(html) && /text-align:\s*center/.test(html), "strikethrough and centre alignment work", html.slice(-300));
// ---- automatic saving
await p.waitForTimeout(2200);
let ns = await stored(), mine = ns.find(n => n.title === "Bridge routine");
ok(!!mine && /Before departure/.test(mine.body) && /data-done="1"/.test(mine.body) && /data-ind|<ul>/.test(mine.body), "the note was saved by itself, with nothing tapped", JSON.stringify(ns.map(n => n.title)));
ok(/Saved automatically/.test(await p.textContent("#autoSaved")), "it says it saved automatically");
// edit then leave at once: nothing lost, no "unsaved" question
await p.click("#editorBody"); await p.keyboard.press("Control+End"); await p.keyboard.type(" LASTWORD");
await p.click("#editorBack"); await p.waitForTimeout(500);
ns = await stored(); mine = ns.find(n => n.title === "Bridge routine");
ok(/LASTWORD/.test(mine.body) && dialogs.length === 0, "leaving straight after typing keeps the last words, no question asked", dialogs.join("|"));
// the saved nested list shows correctly when read
await p.evaluate(() => [...document.querySelectorAll("#noteList .tree-note, #noteList [data-id]")].find(e => /Bridge routine/.test(e.textContent))?.click()); await p.waitForTimeout(700);
ok(await p.locator("#readBody ul ul li").count() >= 1 && await p.locator("#readBody ul.todo li[data-done='1']").count() === 1 && await p.locator("#readBody table td").count() === 9, "reading view shows nested bullets, the ticked item and the table");
// ---- position remembered
await p.click("#editorBack").catch(() => {}); await p.waitForTimeout(300);
await p.evaluate(() => [...document.querySelectorAll("#noteList .tree-note, #noteList [data-id]")].find(e => /Long note/.test(e.textContent))?.click()); await p.waitForTimeout(800);
await p.evaluate(() => window.scrollTo(0, 1100)); await p.waitForTimeout(600);
const y1 = await p.evaluate(() => Math.round(scrollY)); ok(y1 > 800, "scrolled down the long note", y1);
await p.click("#edMoreBtn"); await p.click("#editorHome"); await p.waitForTimeout(400);
await p.evaluate(() => { /* open it again from the list */ document.getElementById("dockNotes").click(); }); await p.waitForTimeout(500);
await p.evaluate(() => [...document.querySelectorAll("#noteList .tree-note, #noteList [data-id]")].find(e => /Long note/.test(e.textContent))?.click()); await p.waitForTimeout(1500);
const y2 = await p.evaluate(() => Math.round(scrollY)); ok(Math.abs(y2 - y1) < 60, "closing and reopening a note returns to the same place", y1 + " vs " + y2);
// the phone closes the app: reload → straight back into the note at the same place
await p.evaluate(() => window.scrollTo(0, 1500)); await p.waitForTimeout(700); const y3 = await p.evaluate(() => Math.round(scrollY));
await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.evaluate(() => window.dispatchEvent(new Event("pagehide")));
await p.reload(); await p.waitForTimeout(2500);
const onEditor = await p.evaluate(() => document.getElementById("editorScreen").classList.contains("active") && /Long note/.test(document.getElementById("readTitle").textContent + document.getElementById("editorTitle").value));
const y4 = await p.evaluate(() => Math.round(scrollY));
ok(onEditor && Math.abs(y4 - y3) < 80, "after the app is closed and opened again Max is back in the same note at the same place", onEditor + " " + y3 + " vs " + y4);
// edit mode: caret + place
await p.click("#readToggle"); await p.waitForTimeout(300);
await p.locator("#editorBody p", { hasText: "Line number 40 " }).click(); await p.keyboard.type(" CARETMARK"); await p.waitForTimeout(2000);
const y5 = await p.evaluate(() => Math.round(scrollY));
await p.evaluate(() => window.dispatchEvent(new Event("pagehide"))); await p.reload(); await p.waitForTimeout(2500);
const mode = await p.evaluate(() => ({ reading: document.getElementById("editorScreen").classList.contains("reading"), y: Math.round(scrollY), sel: (getSelection().anchorNode && getSelection().anchorNode.textContent) || "" }));
ok(!mode.reading && Math.abs(mode.y - y5) < 80 && /CARETMARK/.test(mode.sel), "while editing: the same place, still editing, cursor where it was", JSON.stringify(mode) + " " + y5);
ok(/CARETMARK/.test((await stored()).find(n => n.id === "long1").body), "and the words typed just before the app closed were kept");
// ---- attachments inside the note
await p.click("#fmtBar [data-act=attach]"); await p.waitForTimeout(200);
await p.setInputFiles("#naFilesInput", { name: "crew list.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 fake") }); await p.waitForTimeout(2500);
ok(await p.locator("#editorBody figure.note-att").count() === 1 && /crew list\.pdf/.test(await p.locator("#editorBody figure.note-att").textContent()) && /CREWMARK/.test(await p.locator("#editorBody figure.note-att").textContent()), "a PDF added to the note appears inside the note with Max's summary");
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
await p.click("#fmtBar [data-act=attach]"); await p.setInputFiles("#naPicsInput", { name: "photo.png", mimeType: "image/png", buffer: png }); await p.waitForTimeout(2500);
ok(await p.locator("#editorBody figure.note-media").count() >= 1, "a picture added to the note appears inside the note");
await p.waitForTimeout(2000);
const sb = (await stored()).find(n => n.id === "long1").body; ok(/data-att=/.test(sb) && /data-media=/.test(sb) && !/att-open/.test(sb), "both are saved in the note (without the temporary button)");
await p.click("#readToggle"); await p.waitForTimeout(500);
ok(await p.locator("#readBody figure.note-att").count() === 1 && await p.locator("#readBody figure.note-att .att-open").count() === 1, "the reading view shows the attachment with an Open button");
ok((await stored()).find(n => n.id === "long1").analysis?.attachments?.length >= 2, "the attachments are still kept with the note for Max to read");
// ---- Obsidian-style look + last word stays in view
await p.click("#readToggle"); await p.waitForTimeout(300);
const geo = await p.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(); const b = r("#fmtBar"); return { barBottom: Math.round(b.bottom), vh: innerHeight, barW: Math.round(b.width), backR: getComputedStyle(document.getElementById("editorBack")).borderRadius, titleSize: parseFloat(getComputedStyle(document.getElementById("editorTitle")).fontSize), vis: getComputedStyle(document.getElementById("fmtBar")).display !== "none" }; });
ok(geo.vis && geo.vh - geo.barBottom < 30 && geo.barW > 300 && /50%|23px|999|^2[0-9]px/.test(geo.backR) && geo.titleSize > 24, "Obsidian look: round Back button, big title, rounded tool bar pinned at the bottom", JSON.stringify(geo));
// a phone keyboard shrinks the screen: simulate it, then type at the end of a long note
await p.evaluate(() => { const ed = document.getElementById("editorBody"); ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); getSelection().removeAllRanges(); getSelection().addRange(r); window.scrollTo(0, 0); });
await p.setViewportSize({ width: 412, height: 420 }); await p.waitForTimeout(400);
await p.keyboard.type(" ENDWORD"); await p.waitForTimeout(500);
const pos = await p.evaluate(() => { const s = getSelection(), r = s.getRangeAt(0).cloneRange(); r.collapse(false); const rc = r.getClientRects()[0] || r.startContainer.parentElement.getBoundingClientRect(); return { bottom: Math.round(rc.bottom), top: Math.round(rc.top), barTop: Math.round(document.getElementById("fmtBar").getBoundingClientRect().top) }; });
ok(pos.bottom <= pos.barTop && pos.top > 40, "while typing, the last word stays visible above the tool bar", JSON.stringify(pos));
await p.evaluate(() => { window.scrollTo(0, 0); }); await p.waitForTimeout(300);
await p.evaluate(() => document.getElementById("editorBody").dispatchEvent(new Event("focus")));
await p.waitForTimeout(900);
const pos2 = await p.evaluate(() => { const s = getSelection(), r = s.getRangeAt(0).cloneRange(); r.collapse(false); const rc = r.getClientRects()[0] || r.startContainer.parentElement.getBoundingClientRect(); return { bottom: Math.round(rc.bottom), barTop: Math.round(document.getElementById("fmtBar").getBoundingClientRect().top), y: Math.round(scrollY) }; });
ok(pos2.y > 100 && pos2.bottom <= pos2.barTop, "reopening with the keyboard up scrolls to the last word you typed", JSON.stringify(pos2));
// coming back to the app (other screen, then back): the cursor sits on an empty last line and focus is gone
await p.evaluate(() => { const ed = document.getElementById("editorBody"); const d = document.createElement("div"); d.textContent = "21. LASTLINE"; ed.append(d); const r = document.createRange(); r.setStart(ed, ed.childNodes.length); r.collapse(true); getSelection().removeAllRanges(); getSelection().addRange(r); document.activeElement.blur(); window.scrollTo(0, 0); });
await p.waitForTimeout(300);
await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(3500);
const pos3 = await p.evaluate(() => { const d = [...document.querySelectorAll("#editorBody div")].find(x => /LASTLINE/.test(x.textContent)); const rc = d.getBoundingClientRect(); return { bottom: Math.round(rc.bottom), top: Math.round(rc.top), barTop: Math.round(document.getElementById("fmtBar").getBoundingClientRect().top), y: Math.round(scrollY) }; });
const mid3 = (80 + pos3.barTop - 8) / 2, c3 = (pos3.top + pos3.bottom) / 2;
ok(pos3.y > 100 && pos3.bottom <= pos3.barTop && Math.abs(c3 - mid3) < 70, "coming back to the app: the last line is in the middle of the visible part, above the keyboard and tool bar", JSON.stringify(pos3) + " mid " + mid3);
await p.setViewportSize({ width: 412, height: 915 });
ok(errs.length === 0, "no script errors", errs.join("|"));
await b.close(); sP.close(); console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
