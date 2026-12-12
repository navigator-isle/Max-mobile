// Max updater — a tiny Cloudflare Worker ("max-updater") that installs new versions of Max's server
// ("max-ai-backend") with one tap from the Max app. No laptop, no GitHub.
// Mark pastes this file ONCE in the Cloudflare dashboard, then adds two secrets himself:
//   CF_API_TOKEN  – a Cloudflare API token made from the template "Edit Cloudflare Workers"
//   UPDATE_PASS   – the same passcode he uses in Max
// How an update works: Mark uploads the new max-app.zip to Cloudflare Pages (max-app). The zip contains
// _update/manifest.json + _update/worker.js. Max's app asks this updater to install it: the updater downloads
// the new code from Mark's own Pages site, checks its SHA-256 fingerprint and uploads it as the new Max server
// (keeping the database, AI, secrets and settings). The app then checks Max's /health page and asks for /rollback if it fails.
const APP = "https://max-app-axv.pages.dev";              // Mark's own Pages site (the only place code is taken from)
const SCRIPT = "max-ai-backend";                           // the Worker it updates
const API = "https://api.cloudflare.com/client/v4";
const UPDATER_VERSION = "max-updater-2026-12-12";
const SOCIAL = "max-social";                                // 9 Dec 2026: the Facebook posting Worker can be updated the same way

const json = (o, s = 200, origin = "") => new Response(JSON.stringify(o), { status: s, headers: {
  "Content-Type": "application/json", "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "Content-Type, X-Update-Pass",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Vary": "Origin", "Cache-Control": "no-store" } });
const same = (a, b) => { a = String(a || ""); b = String(b || ""); if (!a || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const sha256 = async buf => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map(b => b.toString(16).padStart(2, "0")).join("");
async function cf(env, path, init = {}) {
  const r = await fetch(API + path, { ...init, headers: { Authorization: "Bearer " + env.CF_API_TOKEN, ...(init.headers || {}) } });
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok || !j || j.success === false) throw new Error((j && j.errors && j.errors.map(e => e.message).join("; ")) || ("Cloudflare said " + r.status));
  return j.result;
}
async function account(env) {
  const acct = (await cf(env, "/accounts"))[0]; if (!acct) throw new Error("The API token can't see your Cloudflare account");
  return acct.id;
}
async function activeVersion(env, acct, script = SCRIPT) {
  const d = await cf(env, `/accounts/${acct}/workers/scripts/${script}/deployments`).catch(() => null);
  return d && d.deployments && d.deployments[0] && d.deployments[0].versions && d.deployments[0].versions[0] && d.deployments[0].versions[0].version_id || null;
}
// 12 Dec 2026 (Mark: "make sure the daily and hourly updates work even when Max is not open"): after each install the updater
// checks the Worker's Cloudflare schedules (Cron Triggers) and adds any that are missing — it never removes one.
async function ensureCrons(env, acct, script, want) {
  const cur = await cf(env, `/accounts/${acct}/workers/scripts/${script}/schedules`).catch(() => null);
  const have = ((cur && cur.schedules) || []).map(x => x.cron);
  // a frequent schedule that already exists (any "*/N") counts — never add a second one, it would run every job twice
  const missing = want.filter(c => !have.includes(c) && !(c.startsWith("*/") && have.some(h => h.startsWith("*/"))));
  if (missing.length) await cf(env, `/accounts/${acct}/workers/scripts/${script}/schedules`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify([...have, ...missing].map(cron => ({ cron }))) });
  return { have: [...have, ...missing], added: missing };
}
async function manifest() {
  const r = await fetch(APP + "/_update/manifest.json?t=" + Date.now(), { cf: { cacheTtl: 0 } });
  if (!r.ok) throw new Error("No update found on " + APP + " (upload the new max-app.zip to Cloudflare Pages first)");
  return r.json();
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get("Origin") || "", allow = origin === APP ? APP : "";
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": allow, "Access-Control-Allow-Headers": "Content-Type, X-Update-Pass",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Max-Age": "600", "Vary": "Origin" } });   // the browser's permission check (no body allowed)
    if (url.pathname === "/" || url.pathname === "/health") return json({ ok: true, updater: UPDATER_VERSION, ready: !!(env.CF_API_TOKEN && env.UPDATE_PASS) }, 200, allow);
    if (!env.CF_API_TOKEN || !env.UPDATE_PASS) return json({ error: "The updater isn't set up yet: add the secrets CF_API_TOKEN and UPDATE_PASS in Cloudflare." }, 503, allow);
    if (!same(req.headers.get("X-Update-Pass"), env.UPDATE_PASS)) return json({ error: "Wrong passcode." }, 401, allow);
    try {
      if (url.pathname === "/check") {
        const m = await manifest();
        return json({ available: m.version, size: m.bytes, built: m.built, notes: m.notes || [], social: m.social ? m.social.version : null }, 200, allow);
      }
      if (url.pathname === "/deploy" && req.method === "POST") {
        const acct = await account(env), m = await manifest();
        const code = await (await fetch(APP + "/_update/" + m.file + "?t=" + Date.now(), { cf: { cacheTtl: 0 } })).arrayBuffer();
        if (await sha256(code) !== m.sha256) return json({ error: "The new code doesn't match its fingerprint, so nothing was installed. Upload max-app.zip again." }, 409, allow);
        const previous = await activeVersion(env, acct);          // so the app can go back if the new version fails
        const meta = { main_module: "worker.js", compatibility_date: m.compatibility_date || "2026-10-23",
          keep_bindings: ["plain_text", "secret_text", "d1", "ai", "kv_namespace", "r2_bucket", "service", "queue", "analytics_engine"],
          bindings: (m.vars || []).map(([name, text]) => ({ type: "plain_text", name, text })), observability: { enabled: true } };
        const form = new FormData();
        form.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
        form.append("worker.js", new Blob([code], { type: "application/javascript+module" }), "worker.js");
        await cf(env, `/accounts/${acct}/workers/scripts/${SCRIPT}`, { method: "PUT", body: form });
        const crons = await ensureCrons(env, acct, SCRIPT, ["*/20 * * * *", "45 * * * *"]).catch(e => ({ error: String(e.message || e) }));
        return json({ ok: true, installed: m.version, previous, notes: m.notes || [], crons }, 200, allow);
      }
      // Max-Social: only its code changes; its database, secrets (Page tokens), pictures/fonts and 3-minute schedule stay
      if (url.pathname === "/deploy-social" && req.method === "POST") {
        const acct = await account(env), m = await manifest();
        if (!m.social) return json({ error: "This max-app.zip has no Max-Social update." }, 404, allow);
        const code = await (await fetch(APP + "/_update/" + m.social.file + "?t=" + Date.now(), { cf: { cacheTtl: 0 } })).arrayBuffer();
        if (await sha256(code) !== m.social.sha256) return json({ error: "The new Max-Social code doesn't match its fingerprint, so nothing was installed. Upload max-app.zip again." }, 409, allow);
        const previous = await activeVersion(env, acct, SOCIAL);
        if (!previous) return json({ error: "No Worker named max-social was found in your Cloudflare account." }, 404, allow);
        const meta = { main_module: "worker.js", compatibility_date: m.social.compatibility_date || "2025-01-01", keep_assets: true,
          keep_bindings: ["plain_text", "secret_text", "d1", "assets", "service", "kv_namespace", "r2_bucket", "ai"], observability: { enabled: true } };
        const form = new FormData();
        form.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
        form.append("worker.js", new Blob([code], { type: "application/javascript+module" }), "worker.js");
        await cf(env, `/accounts/${acct}/workers/scripts/${SOCIAL}`, { method: "PUT", body: form });
        const crons = await ensureCrons(env, acct, SOCIAL, ["*/3 * * * *"]).catch(e => ({ error: String(e.message || e) }));
        return json({ ok: true, installed: m.social.version, previous, crons }, 200, allow);
      }
      if (url.pathname === "/rollback" && req.method === "POST") {
        const acct = await account(env), b = await req.json().catch(() => ({}));
        if (!/^[0-9a-f-]{20,}$/i.test(b.version_id || "")) return json({ error: "Which version? (version_id missing)" }, 400, allow);
        await cf(env, `/accounts/${acct}/workers/scripts/${b.script === SOCIAL ? SOCIAL : SCRIPT}/deployments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ strategy: "percentage", versions: [{ version_id: b.version_id, percentage: 100 }] }) });
        return json({ ok: true, rolledBackTo: b.version_id }, 200, allow);
      }
      return json({ error: "Unknown request" }, 404, allow);
    } catch (e) { return json({ error: String(e.message || e) }, 500, allow); }
  }
};
