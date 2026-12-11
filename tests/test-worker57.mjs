// 8 Dec 2026: rate lists stuck at 9 Nov — Gemini out of quota every morning. Dividend stocks now come from PSE data (no AI),
// failures are logged, and the other lists are retried at 4, 6 and 8 pm until all are fresh. Chief Guard error line no longer contradicts itself.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); return o; } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const row = (name, y, years, industry, perf) => ({ s: "PSE:" + name, d: [name, 50, y, years, 0, 50, "Finance", industry, 1e6, "stock", "common", name + " Inc.", perf, 1] });
const ROWS = [row("MREIT", 8, 5, "Real Estate Investment Trusts", -6), row("RLC", 6.6, 27, "Real Estate Development", -5), row("GLO", 8.3, 24, "Wireless Telecommunications", -25), row("BPI", 5.1, 31, "Major Banks", 10), ...Array.from({ length: 30 }, (_, i) => row("X" + i, 1 + i / 20, 3, "Other", 0))];   // the scanner returns many; only 4 pass the rules
let gemCalls = 0;
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url.includes("scanner.tradingview.com")) return Response.json({ totalCount: ROWS.length, data: ROWS });
  if (url.includes("generativelanguage")) { gemCalls++; return new Response(JSON.stringify({ error: { code: 429, message: "You exceeded your current quota" } }), { status: 429 }); }
  return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db, GEMINI_API_KEY: "k" };
await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0, pinned INTEGER DEFAULT 0, hits INTEGER DEFAULT 0)").run();
const r = await T.refreshGuide(env, { noEmail: true });
const div = r.guide.cats.find(c => c.key === "dividends"), today = new Date().toISOString().slice(0, 10);
ok(r.updated.includes("dividends") && div.checked === today && div.items.length === 4 && /^MREIT|^RLC|^GLO|^BPI/.test(div.items[0].name) && div.items.every(i => i.tax === "10%" && /years of dividends in a row/.test(i.conditions)), "dividend stocks refreshed from PSE data with no AI (Gemini out of quota)", JSON.stringify(div.items[0]));
ok(r.errors.some(e => /^funds: .*quota/.test(e)) && !r.updated.includes("funds"), "the AI lists that failed are logged with the reason, and their last good list is kept", r.errors.join(" | "));
const okDay = await db.prepare("SELECT value FROM max_settings WHERE key = 'guide_ok_day'").first();
ok(!okDay, "not all lists fresh → no 'done for today' stamp, so 4, 6 and 8 pm retry");
const src = (await import("node:fs")).readFileSync(process.argv[2], "utf8");
ok(/\[18, 21, 1\]\.includes\(hour\)/.test(src) && /retried 5 and 9 am/.test(src) && /rates-stuck-gemini/.test(src), "11 Dec 2026: rates research once a day at 2 am Manila, retried 5 and 9 am only if not fresh; shown in the Update schedule; lesson kept");
ok(/"Open errors in departments"/.test(src) && !/dc\("No open errors in any department", !reg/.test(src), "Chief Guard: 'Open errors in departments — 3 open' instead of 'No open errors — 3 error(s)'");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
