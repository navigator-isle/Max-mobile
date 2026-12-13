// 12 Dec 2026 (Mark): social-media rules for both pages + posts drafted in their own 10-minute runs (faster, never short of outside calls)
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const { __test: T } = await import(process.argv[2]);
const sea = T.captionTags("The MLC protects seafarers.\n\nHas your ship had an MLC inspection this year? #a #b #c #d", false, "MLC");
ok(/\?\n\n#a #b$/.test(sea), "only 2 hashtags kept, after the question", JSON.stringify(sea));
ok(/#Seafarers #MLC$/.test(T.captionTags("SOLAS sets rules. Have you seen one?", false, "MLC")), "no hashtags → Max adds 2 standard ones (no AI try wasted)");
const g = T.captionTags("The first RG. Which was your first build? #Gunpla #RG #Gundam\n\nSee all RG Gunpla >> https://hobbyisle.com/gundam/real-grade-list/", true);
ok(/build\?\n\n#Gunpla #RG\n\nSee all RG Gunpla >> https:\/\/hobbyisle\.com\/gundam\/real-grade-list\/$/.test(g), "Gundam Isle: hashtags before the Hobby Isle link, which stays last", JSON.stringify(g));
ok(T.captionProblems("SOLAS sets rules. #Seafarers #SOLAS", false).some(x => /question/.test(x)), "a caption without a question to the reader is sent back to the AI");
ok(T.captionProblems("The first RG.\n\nSee all RG Gunpla >> https://x.com/?a=1", true).some(x => /question/.test(x)), "the ? in the link does not count as a question");
ok(T.captionProblems("Let's dive into SOLAS. Did you know it? #a #b", false).some(x => /AI-sounding/.test(x)) && T.captionProblems("It's not just a rule, it's a promise. Seen it? #a", false).some(x => /AI-sounding/.test(x)), "AI-sounding phrases are refused (\"let's dive\", \"it's not X, it's Y\")");
ok(!T.captionProblems("SOLAS came after the Titanic. Has your ship had a safety drill this week?\n\n#Seafarers #SOLAS", false).length, "a plain caption with a question passes");
// 13 Dec 2026 (Mark's Guard: "answer was not a post object"): the AI's post is accepted in every clear shape
ok(T.asPost({ post: { title: "A", data: {} } })?.title === "A" && T.asPost({ post: JSON.stringify({ title: "B", data: {} }) })?.title === "B" && T.asPost({ title: "C", data: {} })?.title === "C" && T.asPost({ post: { post: { title: "D", data: {} } } })?.title === "D" && !T.asPost({ note: "x" }), "AI answers wrapped differently are still read as a post");
const src = (await import("node:fs")).readFileSync(process.argv[2], "utf8");
ok(/run = Math\.floor\(t\.getUTCMinutes\(\) \/ 20\) % 3/.test(src) && /run === 1\) \{ job\("All About Sea posts"/.test(src) && /run === 2\) \{ job\("Gundam Isle posts"/.test(src) && /run === 0\) \{ job\("prices"/.test(src), "12 Dec 2026: jobs follow Max's real 20-minute schedule — prices :00, All About Sea :20, Gundam Isle :40");
// simulate an hour of the real */20 schedule and see that every hourly job runs
{ const { DatabaseSync } = await import("node:sqlite"); const fs = await import("node:fs");
  const D1 = (await import("data:text/javascript," + encodeURIComponent(fs.readFileSync(new URL("./test-worker47.mjs", import.meta.url), "utf8").split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
  globalThis.fetch = async () => new Response("{}", { status: 404 }); const logs = []; const ol = console.log; console.log = (...a) => logs.push(a.join(" "));
  const { default: W } = await import(process.argv[2]), env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")) }, ws = [];
  for (const m of [0, 20, 40]) { await W.scheduled({ cron: "*/20 * * * *", scheduledTime: Date.parse("2026-12-12T13:00:00Z") + m * 60e3 }, env, { waitUntil: p => ws.push(p) }); await Promise.allSettled(ws.splice(0)); }
  console.log = ol; const L = logs.join("\n");
  ok(/^prices:/m.test(L) && /^rates:/m.test(L) && /^All About Sea posts:/m.test(L) && /^Gundam Isle posts:/m.test(L) && /^calendar sync:/m.test(L), "one hour of */20 runs: prices, rate check, All About Sea, Gundam Isle and calendar all ran", L.split("\n").filter(x => /^(prices|rates|All About|Gundam|calendar)/.test(x)).join(" | ")); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
