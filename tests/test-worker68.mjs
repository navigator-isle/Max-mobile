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
const src = (await import("node:fs")).readFileSync(process.argv[2], "utf8");
ok(/mi >= 30 && mi < 40\) ctx\.waitUntil\(socialCron\(env, event\.scheduledTime, "sea"\)/.test(src) && /mi >= 40 && mi < 50\) ctx\.waitUntil\(socialCron\(env, event\.scheduledTime, "gundam"\)/.test(src), "drafting runs in its own 10-minute runs: All About Sea at :30, Gundam Isle at :40");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
