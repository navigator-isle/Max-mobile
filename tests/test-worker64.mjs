// 11 Dec 2026 (Mark): System — Guard lists every error, Brain shows ONE AI working now (others resting / failing / standby),
// Backup the last backup, Chief Analyst its report; every part has a job description.
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const { __test: T } = await import(process.argv[2]);
const N = Date.parse("2026-12-11T03:00:00Z");
const B = T.sysBrains([{ label: "Gemini (main brain)", status: "ok", lastOk: N - 3600e3, ok: 50 }, { label: "Groq", status: "ok", lastOk: N - 60e3, ok: 9 }, { label: "Cerebras", status: "resting", restMin: 12 }, { label: "Cloudflare AI", status: "idle" }, { label: "OpenRouter", status: "failing", lastErr: "429" }], N);
ok(B.filter(b => b.state === "working").length === 1 && B[1].state === "working", "only one AI is Working now — the one that answered last", JSON.stringify(B.map(b => b.state)));
ok(B[0].state === "standby" && B[3].state === "standby" && B[2].state === "resting" && B[2].restMin === 12 && B[4].state === "failing", "every other AI is on standby, resting or failing (never a second 'functioning')", JSON.stringify(B.map(b => b.state)));
{ const X = T.sysBrains([{ label: "A", status: "resting" }, { label: "B", status: "idle" }, { label: "C", status: "idle" }], N);
  ok(X.map(b => b.state).join() === "resting,working,standby", "no AI answered in the last hour → the first one Max would use (not used up) is working now; the rest standby", JSON.stringify(X.map(b => b.state))); }
const E = T.sysErrors({ now: N, chief_register: { a: { hard: true, text: "Quick Draft: Google Play answered 403", days: 1 }, b: { hard: false, text: "SeaLex desk slow", days: 4 } } });
ok(E[0].level === "error" && E.some(e => e.level === "warning" && /SeaLex desk slow/.test(e.text)), "Guard: register errors first, then warnings", JSON.stringify(E.slice(0, 3)));
ok(E.some(e => / — (never ran|\d+ days old)$/.test(e.text) && e.fix), "Guard: information that is too old is listed with what fixes it", JSON.stringify(E.slice(2, 4)));
ok(["chiefguard", "brain", "backup", "chiefanalyst"].every(k => String(T.SYS_JOBS[k] || "").length > 40), "every System part has a job description");
const st = await T.deptStatus({}), sys = st.depts.find(d => d.id === "system");
ok(["chiefguard", "brain", "backup", "chiefanalyst"].every(id => { const s = sys.subs.find(x => x.id === id); return s && s.detail && s.detail.job; }), "each System part sends its job and data to the phone", JSON.stringify(sys.subs.map(s => [s.id, !!(s.detail && s.detail.job)])));
ok(sys.subs.find(x => x.id === "brain").link !== "brain", "Brain system opens its own page (not the old brain view)");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
