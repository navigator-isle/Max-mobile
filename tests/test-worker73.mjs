// 13 Dec 2026 (Mark's Brain page: Gemini and Cloudflare AI "Failing — answer was not valid JSON"): Max repairs the two usual AI slips
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const { __test: T } = await import(process.argv[2]);
let r = T.extractJson('{"post": {"title": "The MLC, 2006", "caption": "Line one.\n\nHas your ship had a check? Tell us.\n\n#Seafarers #MLC"}}');
ok(r?.data?.post?.caption === "Line one.\n\nHas your ship had a check? Tell us.\n\n#Seafarers #MLC", "real line breaks inside a caption are read (the empty line before the question stays)", JSON.stringify(r));
r = T.extractJson('Here is the post:\n```json\n{"post": {"title": "London", "caption": "Only the "reverse list" wastes are allowed.", "data": {"rows": [{"key": "1", "text": "a"}]}}}\n```');
ok(r?.data?.post?.caption === 'Only the "reverse list" wastes are allowed.' && r.data.post.data.rows.length === 1, "quotes inside text are kept as text", JSON.stringify(r));
r = T.extractJson('{"post": {"title": "X", "facts": [{"text": "t", "must_appear": ["1974"],}],}}'); ok(r?.data?.post?.facts?.[0]?.must_appear?.[0] === "1974", "trailing commas still fine");
r = T.extractJson('{"skip": "pages show too little"}'); ok(r?.data?.skip, "a normal answer is unchanged");
r = T.extractJson('{"post": {"title": "cut off'); ok(r?.cut === true, "an answer that stopped early is still reported as cut off (not guessed)");
r = T.extractJson('{"a": "x", "b": {"c": "he said \\"hi\\" here"}}'); ok(r?.data?.b?.c === 'he said "hi" here', "properly escaped quotes are untouched");
// Chief Guard page: today's checks, not yesterday's register text
{ const { DatabaseSync } = await import("node:sqlite"); const fs = await import("node:fs");
  const D1 = (await import("data:text/javascript," + encodeURIComponent(fs.readFileSync(new URL("./test-worker47.mjs", import.meta.url), "utf8").split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
  globalThis.fetch = async () => new Response("{}", { status: 404 });
  const env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")) }; await T.srvSetting(env, "x", "1");
  let st = await T.deptStatus(env); const fails = st.depts.flatMap(d => d.subs.filter(s => !s.later).flatMap(s => (s.checks || []).filter(c => !c.ok).map(c => [d.id + "|" + s.id + "|" + c.name, c])));
  const [k] = fails[0] || [];
  await T.srvSetting(env, "chief_register", JSON.stringify({ "advertising|sea|Old fixed problem": { text: "Advertising › All about sea: Old fixed problem — last run 2026-12-12", hard: true, days: 4 }, ...(k ? { [k]: { text: "OLD TEXT from yesterday", hard: false, days: 2 } } : {}) }));
  st = await T.deptStatus(env); const g = st.depts.find(d => d.id === "system").subs.find(s => s.id === "chiefguard"), E = g.detail.errors;
  ok(!E.some(e => /Old fixed problem/.test(e.text)), "a problem that is fixed now leaves the Guard page at once (not next morning)", JSON.stringify(E.map(e => e.text)));
  ok(!k || (E.some(e => e.key === k) && !E.some(e => e.text === "OLD TEXT from yesterday")), "an open problem shows today's text", JSON.stringify(E.map(e => e.text))); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
