// 13 Dec 2026 (Mark: "if Max can't fix this you make the post, tell Max how to do it properly"): hand-made London Convention + Load Lines posts,
// sent first (checked on both pages, waiting for approval), never twice; the London post is the AI's example
import { DatabaseSync } from "node:sqlite"; import fs from "node:fs";
const D1 = (await import("data:text/javascript," + encodeURIComponent(fs.readFileSync(new URL("./test-worker47.mjs", import.meta.url), "utf8").split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const SOC = "https://max-social.test.workers.dev"; const posted = []; let aiCalls = 0, pagesHaveFacts = true;
const { __test: T0 } = await import(process.argv[2]);
const allMust = T0.SEA_READY.flatMap(r => r.post.facts.flatMap(f => f.must_appear)).join(". ");
globalThis.fetch = async (u, o = {}) => { const url = String(u.url || u);
  if (url.startsWith(SOC)) { const path = url.slice(SOC.length).replace(/\?page=sea$/, "");
    if (path === "/api/posts" && o.method === "POST") { posted.push(JSON.parse(o.body)); return new Response(JSON.stringify({ ok: true, id: posted.length })); }
    if (path === "/api/posts") return new Response(JSON.stringify({ posts: [] }));
    return new Response("{}"); }
  if (/^https:\/\/(www\.imo\.org|en\.wikipedia\.org)\//.test(url)) return new Response("<html><body><p>" + (pagesHaveFacts ? allMust + " " : "") + "The convention text. ".repeat(40) + "</p></body></html>", { headers: { "content-type": "text/html" } });
  return new Response("{}", { status: 404 }); };
const T = T0;
const env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")), MAXSOCIAL_URL: SOC, MAXSOCIAL_TOKEN: "tok", AI: { run: async () => { aiCalls++; return { response: "{}" }; } } };
await T.srvSetting(env, "x", "1");
ok(T.SEA_READY.map(r => r.topic).join() === "LONDON,LOAD LINE,NAIROBI,COLREG,MARPOL" && T.SEA_READY.every(r => r.post.template === "didyouknow" && r.post.data.rows.length >= 5 && r.post.data.rows.length <= 6), "five hand-made “Did you know?” posts, 5–6 rows each (Nairobi, COLREG, MARPOL added 15 Dec 2026)");
ok(T.SEA_READY.every(r => /\?\s*Tell us in the comments\.\n\n#\w+ #\w+$/.test(r.post.caption) && (r.post.caption.match(/#\w+/g) || []).length === 2), "captions follow the social rules: a question, then exactly 2 hashtags");
const w = await T.socialPrepare(env, Date.parse("2026-12-13T12:20:00Z"), ["didyouknow", "didyouknow"]);
ok(posted.length === 2 && posted[0].title === "The London Convention" && posted[1].title === "Load Lines, 1966" && aiCalls === 0, "the 2 missing posts are filled with the hand-made ones — no AI needed", JSON.stringify({ t: posted.map(p => p.title), aiCalls, w: w.skipped }));
ok(posted.every(p => p.facts.every(f => f.sources.length === 2 && /imo\.org/.test(f.sources[0]) && /wikipedia/.test(f.sources[1]))), "Max still checks every fact on the IMO page and Wikipedia before sending");
const n = posted.length; await T.socialPrepare(env, Date.parse("2026-12-13T13:20:00Z"), ["didyouknow"]);
ok(!posted.slice(n).some(p => /London|Load Lines/.test(p.title)), "a hand-made post is never sent twice");
ok(/EXAMPLE of a correct post/.test(T.SOCIAL_SYSTEM) && T.SOCIAL_SYSTEM.includes("13 November 1972") && /Pages show too little" is almost never true/.test(T.SOCIAL_SYSTEM), "the AI is shown the London post as the example, and told the IMO page always has enough facts");
// pages changed → the hand-made post is not sent, the AI path still runs
{ const env2 = env; await T.srvSetting(env, "max_srv_social_ready", "[]"); await T.srvSetting(env, "max_srv_social_topics", "[]"); pagesHaveFacts = false; const n2 = posted.length;
  const w2 = await T.socialPrepare(env2, Date.parse("2026-12-13T12:20:00Z"), ["didyouknow"]);
  ok(posted.length === n2 && w2.skipped.some(s => /hand-made post: fact/.test(s)), "if a page no longer shows a fact, the hand-made post is held back (never sent unchecked)", JSON.stringify(w2.skipped)); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
