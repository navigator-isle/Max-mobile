// 10 Dec 2026 (Mark): app installs and revenue from Play Console report files; app to-dos removed; Hobby Isle health errors read; daily rebuild.
import { DatabaseSync } from "node:sqlite"; import zlib from "node:zlib";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { for (const s of st) await s.run(); } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
// a tiny zip with one deflated file (as Google's sales reports come)
function zip(name, text) { const data = Buffer.from(text), comp = zlib.deflateRawSync(data), nm = Buffer.from(name), crc = zlib.crc32 ? zlib.crc32(data) : 0;
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(crc, 16); cd.writeUInt32LE(comp.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(nm.length, 28); cd.writeUInt32LE(0, 42);
  const body = Buffer.concat([lh, nm, comp]), cdir = Buffer.concat([cd, nm]), eo = Buffer.alloc(22); eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(1, 8); eo.writeUInt16LE(1, 10); eo.writeUInt32LE(cdir.length, 12); eo.writeUInt32LE(body.length, 16);
  return Buffer.concat([body, cdir, eo]); }
const u16 = t => Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(t, "utf16le")]);
const M = new Date().toISOString().slice(0, 7), Mx = M.replace("-", ""), d1 = M + "-02", d2 = M + "-03";
const instCsv = `Date,Package Name,Daily Device Installs,Daily Device Uninstalls,Daily Device Upgrades,Total User Installs,Daily User Installs,Daily User Uninstalls,Active Device Installs\n${d1},app.passageplanner.navigation,5,0,1,200,4,0,160\n${d2},app.passageplanner.navigation,9,1,0,209,9,1,168\n`;
const salesCsv = `Order Number,Order Charged Date,Order Charged Timestamp,Financial Status,Device Model,Product Title,Product ID,Product Type,SKU ID,Currency of Sale,Item Price,Taxes Collected,Charged Amount\nGPA.1,${d2},1,Charged,x,Pro,app.passageplanner.navigation,inapp,pro,PHP,149.00,0,149.00\nGPA.2,${d2},1,Refund,x,Pro,app.passageplanner.navigation,inapp,pro,PHP,149.00,0,149.00\nGPA.3,${d2},1,Charged,x,Other,com.other.app,inapp,x,USD,2.99,0,2.99\n`;
const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const pem = "-----BEGIN PRIVATE KEY-----\n" + Buffer.from(await crypto.subtle.exportKey("pkcs8", kp.privateKey)).toString("base64") + "\n-----END PRIVATE KEY-----\n";
let scope = "", ghCalls = [];
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.includes("oauth2.googleapis.com/token")) { scope = JSON.parse(Buffer.from(String(o.body).split("assertion=")[1].split(".")[1], "base64url").toString()).scope; return new Response(JSON.stringify({ access_token: "t", expires_in: 3600 })); }
  if (url.includes("/b/pubsite_prod_rev_1/o?prefix=stats")) return new Response(JSON.stringify({ items: [{ name: `stats/installs/installs_app.passageplanner.navigation_${Mx}_overview.csv` }, { name: `stats/installs/installs_app.passageplanner.navigation_${Mx}_country.csv` }] }));
  if (url.includes("/b/pubsite_prod_rev_1/o?prefix=sales")) return new Response(JSON.stringify({ items: [{ name: `sales/salesreport_${Mx}.zip` }] }));
  if (url.includes("overview.csv") && url.includes("alt=media")) return new Response(u16(instCsv));
  if (url.includes("salesreport") && url.includes("alt=media")) return new Response(zip(`salesreport_${Mx}.csv`, salesCsv));
  if (url.includes("api.github.com")) { ghCalls.push([o.method, url, o.body]); return new Response("", { status: 204 }); }
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const env = { PLAY_SERVICE_ACCOUNT: JSON.stringify({ client_email: "max@x.iam.gserviceaccount.com", private_key: pem }), PLAY_REPORTS_BUCKET: "gs://pubsite_prod_rev_1/" };
const st = {};
await T.playReports(env, "app.passageplanner.navigation", st);
ok(/devstorage\.read_only/.test(scope), "Max asks Google for read-only access to the report files", scope);
ok(st.inst.days[d1] === 4 && st.inst.days[d2] === 9 && st.inst.total === 209 && st.inst.active === 168, "installs per day, total and active devices read from Play's (UTF-16) report", JSON.stringify(st.inst));
ok(st.rev.days[d2]?.PHP === 149 && !st.rev.days[d2]?.USD && !st.rev.err, "revenue: this app's charged orders only (refunds and other apps left out)", JSON.stringify(st.rev));
// to-dos: app items removed from Mark's list, his own kept
const db = new D1(new DatabaseSync(":memory:"));
await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
await db.prepare("INSERT INTO max_notes (id,title,category,tags,body,created_at,updated_at) VALUES ('t','To-do list','To-do','[]',?,1,1)").bind("<p>☐ Buy rice</p><p>☑ Google Play: check the PLAY_SERVICE_ACCOUNT secret is on Max's server (due 2026-12-06)</p><p>☐ Google Play: add Quick Draft's package name to PLAY_APPS (due 2026-12-06)</p><p>☐ Passage Planner: start the closed test (due 2026-12-10)</p><p>☐ Email: tell Claude when Max may read email</p>").run();
await T.markTodosTick({ MAX_MEMORY: db });
const b = (await db.prepare("SELECT body FROM max_notes WHERE id='t'").first()).body;
ok(!/Google Play|Passage Planner/.test(b) && /Buy rice/.test(b) && /Email: tell Claude/.test(b), "app to-dos removed from Mark's To-do list; his other items kept", b);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
