// 14 Dec 2026: Binhi Guide launched — Max checks it like Hobby Isle (online, pictures, visitors) and its page keeps the plan
import { DatabaseSync } from "node:sqlite"; import fs from "node:fs";
const D1 = (await import("data:text/javascript," + encodeURIComponent(fs.readFileSync(new URL("./test-worker47.mjs", import.meta.url), "utf8").split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
globalThis.fetch = async () => new Response("{}", { status: 404 });
const { __test: T } = await import(process.argv[2]);
const env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")) }; await T.srvSetting(env, "x", "1");
ok(T.SITES.binhiguide?.url === "https://binhiguide.com/" && T.SITES.binhiguide.sitemap === "https://binhiguide.com/sitemap.xml", "Binhi Guide is one of Mark's websites");
await T.srvSetting(env, "max_projects", JSON.stringify([{ name: "Hobby Isle", url: "https://hobbyisle.com/", site: true }, { name: "Max", url: "https://max-app-axv.pages.dev/" }]));
let L = await T.guardSites(env); ok(L.some(s => s.url === "https://binhiguide.com/" && s.site) && L.filter(s => /hobbyisle/.test(s.url)).length === 1, "checked daily even though Mark's saved project list doesn't have it (no duplicates)", JSON.stringify(L));
await T.srvSetting(env, "max_projects", JSON.stringify([{ name: "Binhi", url: "https://www.binhiguide.com/", site: true }])); L = await T.guardSites(env);
ok(L.filter(s => /binhiguide/.test(s.url)).length === 1, "not added twice when the list already has it (www counts)", JSON.stringify(L));
await T.srvSetting(env, "max_srv_guard_report", JSON.stringify({ at: Date.now(), sites: [{ name: "Binhi Guide", url: "https://binhiguide.com/", up: true, analytics: { week: { visitors: 12, views: 30 } } }], hobby: { state: "error", errors: [{ text: "Hobby Isle rebuild late" }] } }));
const st = await T.deptStatus(env), w = st.depts.find(d => d.id === "websites"), b = w.subs.find(s => s.id === "binhiguide");
ok(b && b.detail.kind === "binhi" && b.detail.site === "https://binhiguide.com/" && b.detail.needed.length === 2 && b.detail.workers.length === 5, "Binhi Guide page: live address, 2 things needed, 5 workers", JSON.stringify(b && b.detail).slice(0, 300));
ok(b && !b.checks.some(c => c.name === "Health page"), "Hobby Isle's health page is not checked on Binhi Guide", JSON.stringify(b && b.checks));
ok(b && /Online/.test(b.summary) && /12 visitors/.test(b.summary), "summary uses Binhi Guide's own numbers", b && b.summary);
const h = w.subs.find(s => s.id === "hobbyisle"); ok(h && h.checks.some(c => c.name === "Health page"), "Hobby Isle keeps its health page check");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
