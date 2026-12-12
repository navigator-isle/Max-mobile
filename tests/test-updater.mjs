// The one-tap updater: refuses wrong passcode and bad fingerprints, uploads the new code keeping database/secrets, rolls back on request.
import crypto from "node:crypto";
const CODE = "export default { fetch(){ return new Response('hi') } }";
const SHA = crypto.createHash("sha256").update(CODE).digest("hex");
const SCODE = "export const MAX_SOCIAL_VERSION = 'max-social-NEW'; export default {}", SSHA = crypto.createHash("sha256").update(SCODE).digest("hex");
let calls = [], manifest = { version: "max-worker-NEW", file: "worker.js", sha256: SHA, bytes: CODE.length, built: "2026-11-09T00:00:00Z", compatibility_date: "2026-10-23", vars: [["MAX_SEED_NOTES", "on"]], notes: ["Keyboard on home"] };
globalThis.fetch = async (u, init = {}) => {
  u = String(u); calls.push({ u, init });
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
  if (u.startsWith("https://max-app-axv.pages.dev/_update/manifest.json")) return J(manifest);
  if (u.startsWith("https://max-app-axv.pages.dev/_update/worker.js")) return new Response(CODE);
  if (u.startsWith("https://max-app-axv.pages.dev/_update/max-social.js")) return new Response(SCODE);
  if (u.endsWith("/workers/scripts/max-social/deployments") && (!init.method || init.method === "GET")) return J({ success: true, result: { deployments: [{ versions: [{ version_id: "99999999-2222-3333-4444-555555555555", percentage: 100 }] }] } });
  if (u.endsWith("/workers/scripts/max-social/deployments") && init.method === "POST") return J({ success: true, result: {} });
  if (u.endsWith("/workers/scripts/max-social") && init.method === "PUT") return J({ success: true, result: { id: "max-social" } });
  if (u === "https://api.cloudflare.com/client/v4/accounts") return J({ success: true, result: [{ id: "acc123" }] });
  if (u.endsWith("/workers/scripts/max-ai-backend/deployments") && (!init.method || init.method === "GET")) return J({ success: true, result: { deployments: [{ versions: [{ version_id: "11111111-2222-3333-4444-555555555555", percentage: 100 }] }] } });
  if (u.endsWith("/workers/scripts/max-ai-backend/deployments") && init.method === "POST") return J({ success: true, result: {} });
  if (u.endsWith("/schedules") && init.method === "PUT") return J({ success: true, result: { schedules: JSON.parse(init.body) } });
  if (u.endsWith("/schedules")) return J({ success: true, result: { schedules: [{ cron: "45 * * * *" }] } });
  if (u.endsWith("/workers/scripts/max-ai-backend") && init.method === "PUT") return J({ success: true, result: { id: "max-ai-backend" } });
  return J({ success: false, errors: [{ message: "unexpected " + u }] }, 404);
};
const { default: up } = await import(process.argv[2]);
const env = { CF_API_TOKEN: "tok", UPDATE_PASS: "1234" };
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const req = (p, opt = {}) => up.fetch(new Request("https://max-updater.x.workers.dev" + p, { headers: { Origin: "https://max-app-axv.pages.dev", "X-Update-Pass": "1234", ...(opt.headers || {}) }, ...opt }), env);
let r = await up.fetch(new Request("https://max-updater.x.workers.dev/check", { method: "OPTIONS", headers: { Origin: "https://max-app-axv.pages.dev", "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "content-type,x-update-pass" } }), env), d;
ok(r.status === 204 && r.headers.get("Access-Control-Allow-Origin") === "https://max-app-axv.pages.dev" && /X-Update-Pass/.test(r.headers.get("Access-Control-Allow-Headers")), "the browser's permission check (OPTIONS) is answered, so the phone can call the updater", r.status);
r = await up.fetch(new Request("https://max-updater.x.workers.dev/health"), env); d = await r.json();
ok(d.ready === true, "health: ready once both secrets exist");
r = await up.fetch(new Request("https://u/health"), {}); d = await r.json(); ok(d.ready === false, "health: says not ready without secrets");
r = await req("/check", { headers: { "X-Update-Pass": "wrong" } }); ok(r.status === 401, "wrong passcode is refused");
r = await req("/check"); d = await r.json(); ok(d.available === "max-worker-NEW" && d.notes[0] === "Keyboard on home" && r.headers.get("Access-Control-Allow-Origin") === "https://max-app-axv.pages.dev", "check: shows the version waiting on Pages, only Max's app may call it", JSON.stringify(d));
calls = []; r = await req("/deploy", { method: "POST", body: "{}" }); d = await r.json();
const put = calls.find(c => c.init.method === "PUT");
{ const sp = calls.find(c => c.u.endsWith("/max-ai-backend/schedules") && c.init.method === "PUT"), body = sp ? JSON.parse(sp.init.body).map(x => x.cron) : [];
  ok(body.includes("*/20 * * * *") && body.includes("45 * * * *") && d.crons?.added?.join() === "*/20 * * * *", "12 Dec 2026: after installing, a missing Cloudflare schedule (*/20) is added; the existing one is kept", JSON.stringify([body, d.crons])); }
let meta = null, file = null;
if (put) { const fd = put.init.body; meta = JSON.parse(await fd.get("metadata").text()); file = await fd.get("worker.js").text(); }
ok(r.status === 200 && d.installed === "max-worker-NEW" && d.previous === "11111111-2222-3333-4444-555555555555", "deploy: installs and remembers the previous version", JSON.stringify(d));
ok(meta && meta.main_module === "worker.js" && meta.keep_bindings.includes("d1") && meta.keep_bindings.includes("secret_text") && meta.keep_bindings.includes("ai") && meta.bindings[0].name === "MAX_SEED_NOTES" && file === CODE, "upload keeps database, AI and secrets; sends exactly the checked code", JSON.stringify(meta));
ok(put && put.init.headers.Authorization === "Bearer tok" && /accounts\/acc123\/workers\/scripts\/max-ai-backend$/.test(put.u), "uses his token on his own account and only touches max-ai-backend");
manifest = { ...manifest, sha256: "0".repeat(64) }; calls = [];
r = await req("/deploy", { method: "POST", body: "{}" }); d = await r.json();
ok(r.status === 409 && !calls.some(c => c.init.method === "PUT"), "a file that doesn't match its fingerprint is NOT installed", JSON.stringify(d));
calls = []; r = await req("/rollback", { method: "POST", body: JSON.stringify({ version_id: "11111111-2222-3333-4444-555555555555" }) }); d = await r.json();
const rb = calls.find(c => c.init.method === "POST" && c.u.endsWith("/deployments"));
ok(r.status === 200 && rb && JSON.parse(rb.init.body).versions[0].percentage === 100, "rollback puts the previous version back at 100%");
r = await req("/rollback", { method: "POST", body: JSON.stringify({ version_id: "x" }) }); ok(r.status === 400, "rollback needs a real version id");
// 9 Dec 2026: Max-Social (Facebook posts) from the phone too
manifest = { ...manifest, sha256: SHA, social: { file: "max-social.js", version: "max-social-NEW", sha256: SSHA, bytes: SCODE.length, compatibility_date: "2025-01-01" } };
r = await req("/check"); d = await r.json(); ok(d.social === "max-social-NEW", "check also says a Max-Social update is waiting", JSON.stringify(d));
calls = []; r = await req("/deploy-social", { method: "POST", body: "{}" }); d = await r.json();
{ const sp = calls.find(c => c.init.method === "PUT"), m2 = sp && JSON.parse(await sp.init.body.get("metadata").text());
  ok(r.status === 200 && d.installed === "max-social-NEW" && d.previous === "99999999-2222-3333-4444-555555555555" && /scripts\/max-social$/.test(sp.u) && !calls.some(c => /max-ai-backend$/.test(c.u)), "Max-Social update touches only the max-social Worker and remembers its previous version", JSON.stringify(d));
  ok(m2 && m2.keep_assets === true && ["d1", "secret_text", "assets", "plain_text"].every(k => m2.keep_bindings.includes(k)) && !m2.bindings && await sp.init.body.get("worker.js").text() === SCODE, "keeps its database, Page tokens, settings and pictures; sends exactly the checked code", JSON.stringify(m2)); }
manifest = { ...manifest, social: { ...manifest.social, sha256: "0".repeat(64) } }; calls = [];
r = await req("/deploy-social", { method: "POST", body: "{}" }); ok(r.status === 409 && !calls.some(c => c.init.method === "PUT"), "Max-Social code that doesn't match its fingerprint is NOT installed");
calls = []; r = await req("/rollback", { method: "POST", body: JSON.stringify({ version_id: "99999999-2222-3333-4444-555555555555", script: "max-social" }) });
ok(r.status === 200 && calls.some(c => c.init.method === "POST" && /max-social\/deployments$/.test(c.u)), "rollback can put Max-Social back too");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
