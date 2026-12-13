// 13 Dec 2026 (Mark approved): Websites › Hobby Isle weekly update — find, approve (merge), wait for rebuild, check pages, clean up; one email on failure
import { DatabaseSync } from "node:sqlite"; import fs from "node:fs";
const D1 = (await import("data:text/javascript," + encodeURIComponent(fs.readFileSync(new URL("./test-worker47.mjs", import.meta.url), "utf8").split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const S = { branches: ["main", "update-2026-11-30", "update-2026-12-14"], merged: new Set(["update-2026-11-30"]), mergeStatus: 201, buildAt: "2026-01-01T00:00:00Z", pageStatus: 200, deleted: [], mails: [], calls: [] };
const J = (o, st = 200, h = {}) => new Response(JSON.stringify(o), { status: st, headers: { "content-type": "application/json", ...h } });
const SUM = { headline: "4 new kits · 6 reprints", siteCheck: { ok: true, notes: ["Build: 51 pages, 0 errors"] }, groups: [{ title: "Release tracker", items: [{ text: "MG Liberty Astray Red Frame: Dec 12", note: "date fixed", source: "https://essential-japan.com/x" }] }], checkPages: ["/gundam/releases/", "/gundam/master-grade-list/"] };
globalThis.fetch = async (u, o = {}) => { const url = String(u.url || u), m = o.method || "GET"; S.calls.push(m + " " + url);
  if (url.startsWith("https://api.github.com/repos/navigator-isle/hobbyisle")) { const p = url.slice("https://api.github.com/repos/navigator-isle/hobbyisle".length), H = { "github-authentication-token-expiration": "2026-12-20 00:00:00 UTC" };
    if (!String(o.headers?.Authorization || "").includes("ghp_hobby")) return J({ message: "Bad credentials" }, 401);
    if (p.startsWith("/branches")) return J(S.branches.map(name => ({ name })), 200, H);
    if (p.startsWith("/compare/main...")) { const b = p.split("...")[1]; return J({ ahead_by: S.merged.has(b) ? 0 : 2, commits: [{ commit: { message: "Weekly update " + b } }] }, 200, H); }
    if (p.startsWith("/contents/data/update-summary.json")) return J(SUM, 200, H);
    if (p === "/merges" && m === "POST") { const b = JSON.parse(o.body); if (b.base !== "main") return J({}, 422); if (S.mergeStatus === 201) S.merged.add(b.head); return new Response(S.mergeStatus === 204 ? null : "{}", { status: S.mergeStatus }); }
    if (p.startsWith("/git/refs/heads/") && m === "DELETE") { S.deleted.push(p.slice(16)); return new Response(null, { status: 204 }); }
    return J({}, 404); }
  if (url === "https://hobbyisle.com/api/health") return J({ state: "ok", build: { at: S.buildAt } });
  if (url.startsWith("https://hobbyisle.com/")) return new Response("ok", { status: S.pageStatus });
  if (/api\.resend\.com|gmail|googleapis/.test(url)) { S.mails.push(url); return J({ id: "x" }); }
  return J({}, 404); };
const { __test: T, default: W } = await import(process.argv[2]);
const env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")), GITHUB_HOBBYISLE_TOKEN: "ghp_hobby" }; await T.srvSetting(env, "x", "1");
const call = async (path, m = "GET", body) => { const r = await W.fetch(new Request("http://x" + path, { method: m, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} }); return { s: r.status, j: await r.json() }; };
let r = await call("/api/websites/hobbyisle/update");
ok(r.j.pending?.branch === "update-2026-12-14" && r.j.pending.summary.headline === "4 new kits · 6 reprints" && r.j.pending.preview === "https://update-2026-12-14.hobbyisle.pages.dev", "finds the newest update branch not yet merged, with its summary (a merged one is skipped)", JSON.stringify(r.j).slice(0, 300));
r = await call("/api/websites/hobbyisle/update/approve", "POST", { branch: "main" });
ok(r.s === 400 && !S.calls.some(c => c.startsWith("POST") && c.endsWith("/merges")), "Approve refuses anything that is not an update-YYYY-MM-DD branch (never merges main)", JSON.stringify(r));
r = await call("/api/websites/hobbyisle/update/approve", "POST", { branch: "update-2026-12-14" });
ok(r.j.steps?.sent && !r.j.error && S.merged.has("update-2026-12-14"), "Approve: sent to GitHub (merged into main)", JSON.stringify(r.j));
r = await call("/api/websites/hobbyisle/update/status"); ok(!r.j.steps.rebuilt && !r.j.error, "waits while the site has not rebuilt yet", JSON.stringify(r.j.steps));
S.buildAt = new Date(Date.now() + 60e3).toISOString();
r = await call("/api/websites/hobbyisle/update/status");
ok(r.j.steps.rebuilt && r.j.steps.checked && r.j.steps.cleaned && S.deleted.includes("update-2026-12-14") && r.j.liveAt, "after the rebuild: changed pages checked, update branch deleted — all 4 ticks", JSON.stringify(r.j));
const n0 = S.calls.length; r = await call("/api/websites/hobbyisle/update/status"); ok(S.calls.length === n0 && r.j.steps.cleaned, "running again after success changes nothing");
// failures
await T.srvSetting(env, "hobbyisle_update_status", JSON.stringify({ branch: "update-2026-12-21", approvedAt: new Date(Date.now() - 20 * 60e3).toISOString(), checkPages: ["/x/"], steps: { sent: true, rebuilt: false, checked: false, cleaned: false }, error: null, emailed: false }));
S.buildAt = "2026-01-01T00:00:00Z";
const logs = []; const ol = console.log; console.log = (...a) => logs.push(a.join(" "));
const ws = []; await W.scheduled({ cron: "*/20 * * * *", scheduledTime: Date.now() }, env, { waitUntil: p => ws.push(p) }); await Promise.allSettled(ws); console.log = ol;
let st = JSON.parse(await T.srvSetting(env, "hobbyisle_update_status"));
ok(/did not rebuild within 15 minutes/.test(st.error || "") && st.emailed, "no rebuild in 15 minutes → stops, error saved, the Secretary emails once (from the server run, app closed)", JSON.stringify(st));
const m1 = S.calls.length; await call("/api/websites/hobbyisle/update/status"); await call("/api/websites/hobbyisle/update/status");
ok(S.calls.length === m1, "no repeat emails or calls after a failure");
S.branches.push("update-2026-12-28"); S.mergeStatus = 409; r = await call("/api/websites/hobbyisle/update/approve", "POST", { branch: "update-2026-12-28" });
ok(/conflict/.test(r.j.error || "") && !r.j.steps.sent, "a conflict is reported in plain words", JSON.stringify(r.j));
S.mergeStatus = 204; S.branches.push("update-2027-01-04"); r = await call("/api/websites/hobbyisle/update/approve", "POST", { branch: "update-2027-01-04" });
ok(r.j.steps.sent && !r.j.error, "already merged (approved in chat) counts as sent");
// Guard
const ds = await T.deptStatus(env), hs = ds.depts.find(d => d.id === "websites").subs.find(x => x.id === "hobbyisle");
ok(hs.checks.some(c => /GitHub key for Hobby Isle/.test(c.name) && /expires in \d+ days/.test(c.detail)), "the Guard warns 2 weeks before the GitHub key expires", JSON.stringify(hs.checks.map(c => c.name + ": " + c.detail)));
const env2 = { MAX_MEMORY: env.MAX_MEMORY }; r = await (async () => { const x = await W.fetch(new Request("http://x/api/websites/hobbyisle/update"), env2, { waitUntil() {} }); return x.json(); })();
ok(r.pending === null && r.keyed === false, "no GitHub key yet → no card, nothing breaks");
// 13 Dec 2026: Mark's screenshot — an old branch (update-2026-11-02, never merged) was offered after newer updates went live; approving it conflicted
S.branches = ["main", "update-2026-11-02", "update-2026-12-07"]; S.merged = new Set(["update-2026-12-07"]); S.mergeStatus = 409;
await T.srvSetting(env, "hobbyisle_update_status", JSON.stringify({ branch: "update-2026-11-02", approvedAt: new Date().toISOString(), steps: { sent: false, rebuilt: false, checked: false, cleaned: false }, error: "GitHub could not merge the update (conflict). Ask Claude to fix the update branch.", emailed: true }));
r = await call("/api/websites/hobbyisle/update");
ok(r.j.pending === null && r.j.last === null, "an update branch older than the live update is never offered, and its old conflict error is cleared", JSON.stringify(r.j).slice(0, 300));
const mc = S.calls.filter(c => c.endsWith("/merges")).length; r = await call("/api/websites/hobbyisle/update/approve", "POST", { branch: "update-2026-11-02" });
ok(r.s === 400 && /out of date/.test(r.j.error) && S.calls.filter(c => c.endsWith("/merges")).length === mc, "approving an out-of-date branch is refused without touching GitHub", JSON.stringify(r.j));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
