// 13 Dec 2026 (Mark: "Play reports 403 — fix this"): a fresh permission is a wait, not an error; Max retries hourly and shows Google's reason after 2 days
import { DatabaseSync } from "node:sqlite"; import fs from "node:fs";
const D1 = (await import("data:text/javascript," + encodeURIComponent(fs.readFileSync(new URL("./test-worker47.mjs", import.meta.url), "utf8").split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const pem = "-----BEGIN PRIVATE KEY-----\n" + Buffer.from(await crypto.subtle.exportKey("pkcs8", kp.privateKey)).toString("base64") + "\n-----END PRIVATE KEY-----\n";
let open = false, calls = 0;
globalThis.fetch = async (u, o = {}) => { const url = String(u.url || u);
  if (url.includes("oauth2.googleapis.com/token")) return new Response(JSON.stringify({ access_token: "t", expires_in: 3600 }));
  if (url.includes("storage.googleapis.com")) { calls++; if (!open) return new Response(JSON.stringify({ error: { code: 403, message: "max@x.iam.gserviceaccount.com does not have storage.objects.list access to the Google Cloud Storage bucket." } }), { status: 403 });
    return new Response(JSON.stringify({ items: [] })); }
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")), PLAY_SERVICE_ACCOUNT: JSON.stringify({ client_email: "max@x.iam.gserviceaccount.com", private_key: pem }), PLAY_REPORTS_BUCKET: "gs://pubsite_prod_rev_1/" };
await T.srvSetting(env, "x", "1");
const st = {};
try { await T.playReports(env, "app.passageplanner.navigation", st); ok(false, "403 throws"); } catch (e) { ok(/Play reports 403: Max's key does not have storage\.objects\.list/.test(e.message), "the error now carries Google's own reason (without the key's email)", e.message); }
const setApps = async s => T.srvSetting(env, "apps_state", JSON.stringify({ passage: { stage: "production", steps: {}, ...s } }));
const check = async () => { const ds = await T.deptStatus(env), sub = ds.depts.flatMap(d => d.subs || []).find(x => x.id === "passage"); return (sub?.checks || []).find(c => /Installs and revenue/.test(c.name)); };
await setApps({ reportsErr: "Play reports 403: Max's key does not have storage.objects.list access", reportsErrSince: Date.now() - 3600e3, reportsAt: Date.now() - 3600e3 });
let c = await check(); ok(c && c.ok && /waiting for Google Play/.test(c.detail), "first 2 days: shown as waiting, not as a problem", JSON.stringify(c));
await setApps({ reportsErr: "Play reports 403: Max's key does not have storage.objects.list access", reportsErrSince: Date.now() - 50 * 3600e3, reportsAt: Date.now() - 3600e3 });
c = await check(); ok(c && !c.ok && /same gs:\/\/pubsite_prod/.test(c.fix || ""), "after 2 days: an error with Google's reason and what to check", JSON.stringify(c));
await setApps({ reportsErr: "Play reports 403: x", reportsErrSince: Date.now() - 3600e3, reportsAt: Date.now() - 10 * 60e3 });
let n = calls; await T.appsReportsRetry(env); ok(calls === n, "retries at most once an hour");
await setApps({ reportsErr: "Play reports 403: x", reportsErrSince: Date.now() - 3600e3, reportsAt: Date.now() - 3600e3 });
open = true; const r = await T.appsReportsRetry(env), s2 = JSON.parse(await T.srvSetting(env, "apps_state")).passage;
ok(/reports open/.test(r) && !s2.reportsErr && !s2.reportsErrSince && s2.inst, "when Google opens access, the hourly retry reads the reports and the warning goes away", r + JSON.stringify(s2).slice(0, 200));
n = calls; await T.appsReportsRetry(env); ok(calls === n, "nothing waiting → no calls to Google");
const src = fs.readFileSync(process.argv[2], "utf8"); ok(/run === 0\) \{[^\n]*job\("play reports", \(\) => appsReportsRetry\(env\)\)/.test(src), "the hourly retry runs in the :00 server run (app closed)");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
