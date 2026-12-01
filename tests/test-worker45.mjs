// 30 Nov 2026: price compare matching, sale check, double read; chat backup uses every free AI and optional ChatGPT.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const shopify = (origin, items) => (u) => { const x = new URL(u);
  if (x.pathname === "/search/suggest.json") return new Response(JSON.stringify({ resources: { results: { products: items.map(i => ({ title: i.title, handle: i.h, price_min: String(i.price), available: true })) } } }), { headers: { "content-type": "application/json" } });
  const m = x.pathname.match(/\/products\/(.+)\.js$/); const it = items.find(i => i.h === m?.[1]);
  if (it) { it.reads = (it.reads || 0) + 1; return new Response(JSON.stringify({ title: it.title, variants: [{ title: "Default Title", price: it.price * 100, compare_at_price: it.was ? it.was * 100 : null, available: true }] }), { headers: { "content-type": "application/json" } }); }
  return new Response("", { status: 404 }); };
const A = [{ title: "Apple iPhone 15 128GB Black", h: "iphone-15-128", price: 50000, was: 56000 }, { title: "UAG Case for iPhone 15", h: "case", price: 2000 }, { title: "Lenovo IdeaPad 1i 14 128GB", h: "lap", price: 15000 }];
const B = [{ title: "iPhone 15 128GB Blue", h: "i15", price: 51000, was: 51000 }];
const shops = { "https://powermaccenter.com": shopify("a", A), "https://beyondthebox.ph": shopify("b", B) };
globalThis.fetch = async (u, o) => { const x = new URL(u); const h = shops[x.origin]; if (h) return h(u); if (/lazada|shopee|google/.test(x.host)) return new Response("", { status: 403 }); return new Response("{}", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
ok(T.priceMatch("Apple iPhone 15 128GB Black", "iphone 15 128gb").exact, "right product matches");
ok(!T.priceMatch("Lenovo IdeaPad 1i 14 128GB", "iphone 14 128gb").exact, "a laptop is not an iPhone 14");
ok(!T.priceMatch("iPad A16 11-inch", "ipad 14").exact, "iPad 14 does not match another iPad");
ok(!T.priceMatch("UAG Case for iPhone 15", "iphone 15").exact, "a case is not the phone");
ok(T.priceMatch("Galaxy A56 5G 256GB", "samsung a56 256gb").exact, "model number matches even when the brand word is missing");
const r = await T.priceCompare({}, "iphone 15 128gb");
ok(r.rows.length === 2 && r.rows.every(x => x.confirmed), "two exact store pages found and confirmed, accessories and laptops left out", JSON.stringify(r.rows.map(x => [x.store, x.url])));
ok(r.best && r.best.price === 50000 && r.best.store === "Power Mac Center", "cheapest in-stock confirmed price is the best", JSON.stringify(r.best));
ok(r.best.doubleChecked === true && A[0].reads >= 2, "the cheapest page was read a second time", A[0].reads);
ok(r.best.off === 11, "sale percent is worked out", r.best.off);
ok(r.rows.every(x => /^https:\/\/(powermaccenter\.com|beyondthebox\.ph)\/products\//.test(x.url)), "every row has the exact product link");
ok(r.links.some(l => /lazada/.test(l.url)) && r.links.some(l => /shopee/.test(l.url)), "Lazada and Shopee search links are included");
const r2 = await T.priceCompare({}, "ipad 14");
ok(!r2.rows.length && !r2.best, "nothing is invented for a product that is not sold");
// backup brain: chat uses the other free AIs, ChatGPT last
const asked = [];
globalThis.fetch = async (u, o) => { const x = new URL(u); asked.push(x.host);
  if (x.pathname.endsWith("/models")) return new Response(JSON.stringify({ data: [{ id: "gpt-4o-mini" }, { id: "gpt-5-mini" }, { id: "mistral-small-latest" }] }), { headers: { "content-type": "application/json" } });
  if (/openrouter|mistral/.test(x.host)) return new Response(JSON.stringify({ error: { message: "busy" } }), { status: 429 });
  if (/openai/.test(x.host)) return new Response(JSON.stringify({ choices: [{ message: { content: "{\"reply\":\"hello from ChatGPT\"}" } }] }), { headers: { "content-type": "application/json" } });
  return new Response("{}", { status: 500 }); };
const env = { OPENROUTER_API_KEY: "k", MISTRAL_API_KEY: "k", OPENAI_API_KEY: "k" };
const names = T.brainProviders(env).map(p => p.name);
ok(names.includes("openai") && names.indexOf("openai") > names.indexOf("mistral"), "ChatGPT is a provider only with a key, and comes after the free ones", names.join());
const g = await T.backupBrain(env, { contents: [{ role: "user", parts: [{ text: "hi" }] }], systemInstruction: { parts: [{ text: "be nice" }] } });
const txt = g?.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
ok(/ChatGPT/.test(txt), "chat is answered by the last backup when the free ones are busy", JSON.stringify(g)?.slice(0, 200));
const iFree = asked.findIndex(h => /mistral|openrouter/.test(h)), iOa = asked.findIndex(h => h === "api.openai.com");
ok(iFree >= 0 && iFree < iOa, "free AIs are tried first", asked.join());
const none = T.brainProviders({}).map(p => p.name);
ok(!none.includes("openai"), "no key, no ChatGPT");

// memory: a price search is filed once per product and updated, not piled up
{ const db = new DatabaseSync(":memory:"); const d1 = new D1(db); const e = { MAX_MEMORY: d1 };
  const res = { best: { store: "Power Mac Center", price: 50000, was: 56000 }, rows: [{ confirmed: true }, { confirmed: true }] };
  await T.priceRemember(e, "iPhone 15 128GB", res); res.best.price = 48000; await T.priceRemember(e, "iPhone 15 128GB", res); await T.priceRemember(e, "iPad A16", { best: null, rows: [] });
  const rows = db.prepare("SELECT text, source FROM max_memories WHERE deleted = 0").all();
  ok(rows.length === 2 && rows.every(r => r.source === "price-check"), "one memory per product, filed as price-check", JSON.stringify(rows));
  ok(rows.some(r => /48,000/.test(r.text) && !/50,000/.test(r.text)), "repeat search updates the same memory", JSON.stringify(rows));
  ok(rows.some(r => /no store page could confirm/.test(r.text)), "a search with no confirmed price says so"); }
{ const src = (await import("node:fs")).readFileSync(process.argv[2], "utf8");
  const cats = ["Updates", "Ports", "Flag States"].map(c => (src.match(new RegExp('"category":"Maritime › SeaLex › ' + c + '"', "g")) || []).length);
  ok(cats[0] >= 31 && cats[1] >= 25 && cats[2] >= 4 && src.includes('"title":"SeaLex Calendar"'), "SeaLex news, ports and flag States are Max's own notes", cats.join()); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
