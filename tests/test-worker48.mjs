// 3 Dec 2026: Secretary — inbox routing, deadlines, important senders, follow-ups, calendar dates and clashes, Outbox gatekeeper, invoices to Finance.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const now = Date.now(), fut = new Date(now + 10 * 864e5), futTxt = fut.getUTCDate() + " " + ["January","February","March","April","May","June","July","August","September","October","November","December"][fut.getUTCMonth()] + " " + fut.getUTCFullYear(), futIso = fut.toISOString().slice(0, 10);
const H = (n, v) => ({ name: n, value: v });
const inbox = { m1: { id: "m1", internalDate: String(now - 3600e3), labelIds: ["INBOX"], snippet: "Your bill amount due PHP 1,250.00. Payment due " + futTxt + ".", payload: { headers: [H("From", "Meralco <bill@meralco.ph>"), H("Subject", "Your Meralco billing statement")] } },
  m2: { id: "m2", internalDate: String(now - 7200e3), labelIds: ["INBOX", "IMPORTANT"], snippet: "See you soon", payload: { headers: [H("From", "Captain Cruz <cruz@ship.com>"), H("Subject", "Joining instructions")] } },
  m3: { id: "m3", internalDate: String(now - 9000e3), labelIds: ["INBOX"], snippet: "Big sale today", payload: { headers: [H("From", "Shop <promo@shop.com>"), H("Subject", "11.11 sale")] } } };
const sentM = { s1: { id: "s1", threadId: "t1", internalDate: String(now - 5 * 864e5), payload: { headers: [H("To", "Agency <crew@agency.ph>"), H("Subject", "My documents")] } } };
const calls = { events: [], sent: [] };
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.includes("oauth2.googleapis.com/token")) return new Response(JSON.stringify({ access_token: "at", expires_in: 3600 }));
  if (url.includes("/messages?") && url.includes("in%3Asent")) return new Response(JSON.stringify({ messages: [{ id: "s1" }] }));
  if (url.includes("/messages?")) return new Response(JSON.stringify({ messages: Object.keys(inbox).map(id => ({ id })) }));
  const mm = /\/messages\/(\w+)\?/.exec(url); if (mm) return new Response(JSON.stringify(inbox[mm[1]] || sentM[mm[1]]));
  if (url.includes("/threads/")) return new Response(JSON.stringify({ messages: [{ id: "s1" }] }));
  if (url.includes("/messages/send")) { calls.sent.push(o.body); return new Response(JSON.stringify({ id: "x1" })); }
  if (url.includes("calendar/v3") && o.method === "POST") { calls.events.push(JSON.parse(o.body)); return new Response(JSON.stringify({ id: "ev" + calls.events.length })); }
  if (url.includes("calendar/v3")) return new Response(JSON.stringify({ items: [{ summary: "Meeting A", start: { dateTime: new Date(now + 864e5).toISOString() }, end: { dateTime: new Date(now + 864e5 + 3600e3).toISOString() } }, { summary: "Dentist", start: { dateTime: new Date(now + 864e5 + 1800e3).toISOString() }, end: { dateTime: new Date(now + 864e5 + 5400e3).toISOString() } }] }));
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const sqlite = new DatabaseSync(":memory:"), db = new D1(sqlite);
const env = { MAX_MEMORY: db, GOOGLE_CLIENT_ID: "c", GOOGLE_CLIENT_SECRET: "s", MAX_OWNER_EMAIL: "mark@example.com" };
ok(T.secRoute("Your invoice #22", "", "x")?.dept === "finance" && T.secRoute("New review", "", "Google Play Console")?.dept === "apps" && !T.secRoute("hello", "", "friend"), "routing rules: invoices to Finance, Play Console to Apps, others stay");
ok(T.secDeadlines("Payment due " + futTxt)[0] === futIso, "deadline watcher reads a due date");
await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
// email is paused until Mark says so: nothing read, nothing held
ok(/paused/.test(await T.secMail(env, now)), "email paused: the Secretary does not read the inbox");
const r0 = await T.gmailSend(env, "To: a@b\r\nSubject: report\r\n\r\nhi", "report").catch(e => ({err: e.message}));
ok(!r0.held, "email paused: the gatekeeper does not hold anything either");
sqlite.prepare("INSERT OR REPLACE INTO max_settings VALUES ('sec_email_on', '1', 1)").run();
// Outbox gatekeeper works even without Google
const held = await T.gmailSend(env, "To: a@b\r\nSubject: =?UTF-8?B?" + Buffer.from("Weekly agent report").toString("base64") + "?=\r\n\r\nhi", "report");
ok(held.held && calls.sent.length === 0, "a report email is held by the Outbox gatekeeper, not sent");
// link Google the way the worker stores it
await T.deptStatus(env);
const b64u = bytes => Buffer.from(bytes).toString("base64url");
const key = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode("max-refresh:" + env.GOOGLE_CLIENT_SECRET)), "AES-GCM", false, ["encrypt"]);
const iv = crypto.getRandomValues(new Uint8Array(12));
const sealed = b64u(iv) + "." + b64u(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode("rt")));
sqlite.prepare("INSERT INTO max_google VALUES ('owner','mark@example.com',?, 'gmail.modify gmail.send calendar', 1)").run(sealed);
await T.gmailSend(env, "To: a@b\r\nSubject: trade\r\n\r\nBUY", "trade");
ok(calls.sent.length === 1, "a trade email goes straight out");
const r = await T.secDaily(env, now);
ok(/3 new emails, 1 routed, 1 dates found/.test(r), "Secretary read 3 emails, routed the bill, found its due date", r);
const log = JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='sec_mail_log'").get().value);
ok(log.find(x => x.id === "m2").snippet && !log.find(x => x.id === "m3").snippet, "important email kept in full, the promo only as sender and subject");
const inv = JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='fin_invoices'").get().value);
ok(inv.length === 1 && inv[0].amount === 1250 && inv[0].due === futIso, "Finance › Income and Expenses filed the bill with amount and due date", JSON.stringify(inv));
ok(calls.events.length === 0, "nothing goes into Google Calendar without Mark's OK");
const pend = JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='sec_cal_pending'").get().value);
ok(pend.length === 1 && pend[0].date === futIso, "the due date waits for approval", JSON.stringify(pend));
const fu = JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='sec_followups'").get().value);
ok(fu.length === 1 && fu[0].subject === "My documents", "follow-up: no reply after 5 days is listed");
const cl = JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='sec_clashes'").get().value);
ok(cl.length === 1 && cl[0].a === "Meeting A", "calendar clash found");
const snd = JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='sec_senders'").get().value);
ok(snd["crew@agency.ph"]?.score === 1, "important-sender list learns from mail Mark sent");
await T.secDaily(env, now + 3600e3);
ok(JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='sec_cal_pending'").get().value).length === 1 && JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='fin_invoices'").get().value).length === 1, "running again adds nothing twice");
const st = await T.deptStatus(env), sec = st.depts.find(d => d.id === "secretary"), em = sec.subs.find(s => s.id === "email");
const calS = sec.subs.find(s => s.id === "calendar");
ok(!(calS.actions || []).length && (calS.detail?.pending || []).length === 1 && !calS.checks.some(c => /waiting for your OK/.test(c.name)), "Secretary window: the waiting event is sent as a list (✓ / ✕ in the Calendar window), not long buttons or a repeated attention line", JSON.stringify([calS.actions, calS.detail]));
ok(em.actions.length === 2 && /Weekly agent report/.test(em.info.join(" ")), "Secretary window shows the held email with Send and Discard");
ok(st.depts.find(d => d.id === "finance").subs.find(s => s.id === "income").info.some(x => /Meralco/.test(x)), "Finance window shows the filed invoice");
const { default: W } = await import(process.argv[2]);
const envW = { ...env, MAX_PASSCODE: "pw", ALLOWED_ORIGIN: "https://app.example" };
const hex = async t => Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))).toString("hex");
sqlite.prepare("INSERT INTO max_sessions (id, email, created_at, expires_at, last_used) VALUES (?, 'mark@example.com', 1, ?, 1)").run(await hex("sess1"), Date.now() + 864e5);
const key1 = JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='sec_cal_pending'").get().value)[0].key;
const resp = await W.fetch(new Request("https://w.example/api/secretary/calendar", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://app.example", "X-Max-Session": "sess1" }, body: JSON.stringify({ key: key1, action: "add" }) }), envW);
const rj = await resp.json();
ok(resp.status === 200 && calls.events.length === 1 && calls.events[0].start.date === futIso && /^\[Max\]/.test(calls.events[0].summary), "after Mark taps Add, the event goes into Google Calendar", JSON.stringify(rj));
ok(JSON.parse(sqlite.prepare("SELECT value FROM max_settings WHERE key='sec_cal_pending'").get().value).length === 0, "and it is no longer waiting");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
