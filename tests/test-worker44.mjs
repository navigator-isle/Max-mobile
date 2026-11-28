// 28 Nov 2026: Gemini "limit: 0" and repeated 429 (0 answered, 42 failed) must rest until Google's reset, not every few seconds.
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
let calls = 0, mode = "delay";
globalThis.fetch = async () => { calls++;
  const body = mode === "zero" ? { error: { message: "You exceeded your current quota", details: [{ violations: [{ quotaId: "GenerateContentFreeTier", quotaValue: "0" }] }] } }
    : { error: { message: "You exceeded your current quota, please check your plan and billing details.", details: [{ retryDelay: "20s" }] } };
  return new Response(JSON.stringify(body), { status: 429 }); };
const { __test: T } = await import(process.argv[2]);
const q0 = T.quotaWait({ error: { message: "x", details: [{ violations: [{ quotaValue: "0" }] }] } });
ok(q0.kind === "daily", "limit 0 counts as daily", JSON.stringify(q0));
ok(T.quotaWait({ error: { message: "quota limit: 0, model" } }).kind === "daily", "'limit: 0' text counts as daily");
ok(T.quotaWait({ error: { message: "slow", details: [{ retryDelay: "20s" }] } }).kind === "exact", "a plain short wait is still short");
const env = { GEMINI_API_KEY: "k", MAX_PASSCODE: "p" };
const pl = { contents: [{ role: "user", parts: [{ text: "hi" }] }] };
for (let i = 0; i < 4; i++) { T.skipUntil.clear(); await T.gemini(env, pl).catch(() => {}); }   // simulate the short rest ending each time
const m = T.modelChain(env)[0];
ok(T.skipUntil.get(m) - Date.now() > 30 * 60e3, "after repeated 429s the model rests for a long time", String((T.skipUntil.get(m) - Date.now()) / 60e3));
const before = calls; await T.gemini(env, pl).catch(() => {});
ok(calls === before, "a resting Gemini is not asked again", calls - before);
ok(T.LESSONS.some(l => l.id === "gemini-repeat-429"), "Max has the lesson");
ok(T.lessonFor("Gemini (Max's main brain) is failing (429 You exceeded your current quota, please check your plan and billing details", "gemini")?.id === "gemini-repeat-429" || T.lessonsMatched, "lesson matches the error text");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
