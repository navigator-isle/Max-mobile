// 9 Dec 2026 (Mark): second Facebook page "Gundam Isle" — Max drafts 3 Gundam posts from Hobby Isle's own pages (Mark approves each).
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; } bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; } async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); } async batch(st) { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); return o; } }
// 17 Dec 2026 (Mark): Gundam Isle features a kit that has a picture, shows the whole picture, and puts the details in the caption.
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const SOC = "https://max-social.test.workers.dev", H = "https://hobbyisle.com";
let posts = [], posted = [], version = "max-social-2026-12-17a";
const ART = (id, name, pic) => `<article class="kit t-regular${pic ? " has-pic" : ""}" id="${id}">${pic ? `<div class="pic"><img src="/images/${id}-sm.webp" srcset="/images/${id}-xs.webp 240w"></div>` : ""}<div class="body"><h4>${name}</h4><p class="facts">Grade RG · Scale 1/144 · Released Aug 2024 · Regular</p><p class="kdesc">The first RG kit with an inner frame.</p></div></article>`;
globalThis.fetch = async (u, o = {}) => { const url = String(u);
  if (url === H + "/feed.xml") return new Response("<rss></rss>");
  if (url === H + "/sitemap.xml") return new Response(`<urlset><url><loc>${H}/gundam/real-grade-list/</loc></url></urlset>`);
  if (url === H + "/gundam/real-grade-list/") return new Response(`<html><head><title>Real Grade list | Hobby Isle</title></head><body>${ART("rg-no-pic-kit", "RG Plain Kit", false)}${ART("rg-test-gundam", "RG Test Gundam Ver. 2.0", true)}</body></html>`);
  if (url.startsWith(SOC)) { const path = url.slice(SOC.length);
    if (path === "/api/status") return new Response(JSON.stringify({ ok: true, version, problems: [], counts: {}, pages: { gundam: { pending: posts.length } }, gundam_token: true }));
    if (path === "/api/posts" && o.method === "POST") { const b = JSON.parse(o.body); posted.push(b); const id = 100 + posts.length; posts.push({ id, page: b.page, status: "pending", template: b.template, title: b.title, created_at: Date.now() / 1000 }); return new Response(JSON.stringify({ ok: true, id })); }
    if (path.startsWith("/api/posts?page=")) return new Response(JSON.stringify({ posts }));
  }
  return new Response("no", { status: 404 }); };
const { __test: T } = await import(process.argv[2]);
const sqlite = new DatabaseSync(":memory:"); let prompts = [];
const env = { MAX_MEMORY: new D1(sqlite), MAXSOCIAL_URL: SOC, MAXSOCIAL_TOKEN: "tok",
  AI: { run: async (m, req) => { prompts.push(req.messages[1].content);
    return { response: JSON.stringify({ post: { title: "RG Test Gundam Ver. 2.0", source_line: "Source: Hobby Isle", caption: "RG 1/144, released Aug 2024. The first RG kit with an inner frame, and it keeps the classic look. Which RG was your first? #Gunpla #Gundam", data: {},
      facts: [{ text: "scale and date", must_appear: ["1/144", "Aug 2024", "Ver. 2.0"] }] } }) }; } } };
await T.srvSetting(env, "x", "1");
const w = await T.gundamFill(env, Date.now(), true);
const p = posted[0];
ok(p && p.data.image === "/images/rg-test-gundam-md.webp", "the kit with a picture is chosen (not the one without) and its picture is added by Max", JSON.stringify(p?.data));
ok(p && Object.keys(p.data).join() === "image", "the post data is only the picture (no specs or highlights)", JSON.stringify(p?.data));
ok(/PICTURE KIT/.test(prompts[0] || "") && !/RG Plain Kit/.test(prompts[0] || ""), "the AI is told to put the details into the caption and only sees the picture kit's text");
ok(p && p.caption.replace(/#\w+/g,"").trim().length >= 90, "the caption carries the kit details", p?.caption);
ok(p && p.facts.length && p.title === "RG Test Gundam Ver. 2.0", "title is the kit's name", p?.title);
// an old Max-Social cannot draw it → the usual flow (no image)
posted.length = 0; posts.length = 0; version = "max-social-2026-12-10a"; await T.srvSetting(env, "max_srv_gundam_used", "[]"); T.resetSocialVer?.();
await T.gundamFill(env, Date.now(), true).catch(() => {});
ok(posted.every(q => !q.data || !q.data.image), "an old Max-Social gets no picture post", JSON.stringify(posted.map(q => q.data)));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
