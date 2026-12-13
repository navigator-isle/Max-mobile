// 9 Dec 2026 (Mark): second Facebook page "Gundam Isle" — Max drafts 3 Gundam posts from Hobby Isle's own pages (Mark approves each).
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); return o; } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const SOC = "https://max-social.test.workers.dev", H = "https://hobbyisle.com";
const PAGES = { "/gundam/perfect-grade-list/": "Perfect Grade list", "/gundam/real-grade-list/": "Real Grade list", "/gundam/gunpla-grades-explained/": "Grades explained", "/gundam/master-grade-list/": "Master Grade list" };
let posts = [], posted = [], oldSocial = false, aiCalls = 0, pageHits = [];
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url === H + "/feed.xml") return new Response(`<rss><channel><item><title>New guide</title><link>${H}/gundam/gunpla-grades-explained/</link></item><item><title>Home</title><link>${H}/</link></item></channel></rss>`);
  if (url === H + "/sitemap.xml") return new Response(`<urlset>${Object.keys(PAGES).map(p => `<url><loc>${H}${p}</loc><image:image><image:loc>${H}/images/x.webp</image:loc></image:image></url>`).join("")}<url><loc>${H}/about/</loc></url></urlset>`);
  for (const [p, name] of Object.entries(PAGES)) if (url === H + p) { pageHits.push(p); return new Response(`<html><head><title>${name} | Hobby Isle</title><script>var x=1</script></head><body><nav>Menu</nav><h1>${name}</h1><p>The first ${name} kit came out in 1998 at 1/60 scale.</p><ul><li>Kit A — Regular — Aug 2024</li><li>Kit B — Premium Bandai — Mar 2023</li><li>Kit C — Regular — Jul 2010</li></ul>${"<p>Another kit line with details and notes for collectors.</p>".repeat(30)}</body></html>`); }
  if (url === "https://www.scalemates.com/kits/x") return new Response("<html><body><p>Bandai kit with 120 parts, 1/60 scale.</p></body></html>");
  if (url === "https://example.com/wrong") return new Response("<html><body>came out in 1998, 1/60 scale, 120 parts</body></html>");
  if (url.startsWith(SOC)) { const path = url.slice(SOC.length);
    if (path === "/api/status") return new Response(JSON.stringify({ ok: true, problems: [], counts: {}, pages: { gundam: { pending: posts.length } }, gundam_token: true }));
    if (path === "/api/posts" && o.method === "POST") { const b = JSON.parse(o.body); posted.push(b); const id = 100 + posts.length; posts.push({ id, page: b.page, status: "pending", template: b.template, title: b.title, created_at: Date.now() / 1000 }); return new Response(JSON.stringify({ ok: true, id })); }
    if (path.startsWith("/api/posts?page=")) { const pg = path.split("=")[1]; return new Response(JSON.stringify({ posts: posts.filter(p => oldSocial || p.page === pg).map(p => oldSocial ? { id: p.id, status: p.status, title: p.title } : p) })); }
  }
  return new Response("no", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const sqlite = new DatabaseSync(":memory:");
const env = { MAX_MEMORY: new D1(sqlite), MAXSOCIAL_URL: SOC, MAXSOCIAL_TOKEN: "tok",
  AI: { run: async (m, req) => { aiCalls++; const msg = req.messages[1].content, tpl = /Template: (\w+)/.exec(msg)[1], name = /Page: (.+)/.exec(msg)[1];
    const bad = aiCalls === 1;   // first answer copies a number that is not on the page → Max refuses it himself, before Max-Social
    return { response: JSON.stringify({ post: { title: name.slice(0, 20) + " " + tpl.slice(0, 4), source_line: "Source: Hobby Isle", caption: "First kit of the line. Which one did you build first? #Gunpla #Gundam",
      data: { series: "Mobile Suit Gundam", specs: [{ label: "Released", value: bad ? "1999" : "1998" }, { label: "Scale", value: "1/60" }, { label: "Parts", value: "120" }], highlights: ["For collectors"] },
      facts: [{ text: "year", must_appear: [bad ? "in 1999" : "came out in 1998"], sources: ["https://example.com/wrong"] }, { text: "scale", must_appear: ["1/60 scale"], sources: ["https://www.scalemates.com/kits/x"] },
        { text: "parts", must_appear: ["120 parts"], sources: ["https://www.scalemates.com/kits/x", "https://example.com/wrong"] }] } }) }; } } };
await T.srvSetting(env, "x", "1");
ok(JSON.stringify(await T.gundamSources()) === JSON.stringify([H + "/gundam/gunpla-grades-explained/", H + "/gundam/perfect-grade-list/", H + "/gundam/real-grade-list/", H + "/gundam/master-grade-list/"]), "sources: only Hobby Isle Gundam pages (feed first, then sitemap; no images, home or about)");
const tue10 = Date.parse("2026-12-08T19:45:00Z");
let out = await T.socialCron(env, tue10);
ok(/Gundam Isle prepared 3 \(ready: 3\)/.test(out), "3 am Manila: Gundam Isle gets 3 posts ready, next to All About Sea", out);
ok(posted.length === 3 && posted.every(p => p.page === "gundam"), "every post is marked for the Gundam Isle page", JSON.stringify(posted.map(p => p.page)));
ok(aiCalls === 4, "a number not written on the page is caught by Max and rewritten before sending", String(aiCalls));
ok(posted.every(p => p.facts[0].sources.join() === p.facts[0].sources[0] && p.facts[0].sources[0].startsWith(H + "/gundam/")), "a fact found on Hobby Isle keeps the Hobby Isle page; a link to an untrusted site is dropped", JSON.stringify(posted[0].facts[0].sources));
ok(posted.every(p => p.facts[1].sources.length === 2 && p.facts[1].sources[1] === "https://www.scalemates.com/kits/x"), "a fact also found on a reliable site (Scalemates) lists both", JSON.stringify(posted[0].facts[1].sources));
ok(posted.every(p => p.facts[2].sources.join() === "https://www.scalemates.com/kits/x"), "a fact not on Hobby Isle is kept only when Max found it on a reliable site", JSON.stringify(posted[0].facts[2].sources));
ok(!pageHits.includes("example") && posted.every(p => !JSON.stringify(p.facts).includes("example.com")), "untrusted sites are never used as sources");
ok(posted.every(p => p.caption.trim().endsWith(p.facts[0].sources[0])), "each caption ends with the link to its Hobby Isle page");
ok(new Set(posted.map(p => p.facts[0].sources[0])).size === 3, "3 posts come from 3 different Hobby Isle pages", JSON.stringify(posted.map(p => p.facts[0].sources[0])));
ok(posted.map(p => p.template).join() === "kitcard,kitcard,kitcard", "every Gundam Isle post is a Featured kit card", posted.map(p => p.template).join());
const before = posted.length; out = await T.socialCron(env, Date.parse("2026-12-09T19:45:00Z"));
ok(posted.length === before && /Gundam Isle prepared 0/.test(out), "3 ready → no new drafts", out);
posts[0].status = "skipped"; const w = await T.gundamFill(env, Date.now(), true);
ok(w.made.length === 1 && !posted.slice(0, 3).some(p => p.facts[0].sources[0] === posted[3].facts[0].sources[0] && posts[1].status !== "skipped" && posts[2].status !== "skipped" && p !== posted[0]), "one rejected → one new post at once, not from a page still in use", JSON.stringify(w.skipped));
ok(!posted.slice(0, 3).some(p => p.facts[0].sources[0] === posted[3].facts[0].sources[0]), "the new post uses the page not used yet", posted[3].facts[0].sources[0]);
ok(posted.slice(0, 3).every(p => /-list\/$/.test(p.facts[0].sources[0])), "13 Dec 2026: the grade list pages are used first", posted.slice(0, 3).map(p => p.facts[0].sources[0]).join(", "));
oldSocial = true; let err = ""; try { await T.gundamFill(env, Date.now(), true); } catch (e) { err = e.message; }
ok(/old version/.test(err), "an old Max-Social (no pages) is reported, not mixed with All About Sea posts", err);
// 11 Dec 2026 (Mark's screenshot: "the number 78 is shown but is in no must_appear"): numbers in the kit's own name are covered by the name
{ oldSocial = false; const full = "RG RX-78-2 Gundam Ver. 2.0 Regular Aug 2024 Mobile Suit Gundam (1979) " + "Notes for collectors. ".repeat(30);
  const env2 = { ...env, AI: { run: async () => ({ response: JSON.stringify({ post: { title: "RG RX-78-2 Gundam Ver. 2.0", source_line: "Source: Hobby Isle RG list", caption: "The new RX-78-2. Have you built it? #Gunpla",
    data: { series: "Mobile Suit Gundam", specs: [{ label: "Grade", value: "RG" }, { label: "Released", value: "Aug 2024" }, { label: "Type", value: "Regular" }], highlights: ["Remade for 2024"] },
    facts: [{ text: "released", must_appear: ["Aug 2024"] }] } }) }) } };
  const n0 = posted.length, r = await T.gundamMakeOne(env2, "keyfacts", { url: H + "/gundam/real-grade-list/", name: "Real Grade list", text: full, full }, []);
  const b = posted[n0]; ok(r.id && b && b.facts.some(f => f.must_appear.some(m => /RX-78-2 Gundam Ver\. 2\.0/.test(m))), "numbers inside the kit name (RX-78-2, Ver. 2.0) are covered by the name written on Hobby Isle — the post is not refused", JSON.stringify(r) + JSON.stringify(b?.facts));
  ok(b && b.template === "kitcard", "Gundam Isle posts are always the Featured kit card, even if an old post of another type is remade", b && b.template); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
