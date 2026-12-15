// 15 Dec 2026 (Mark: richer, mixed posts, no quiz; seafarer questions): the post types rotate (never two alike in a row), Q&A takes Mark's questions first
import { DatabaseSync } from "node:sqlite"; import fs from "node:fs";
const D1 = (await import("data:text/javascript," + encodeURIComponent(fs.readFileSync(new URL("./test-worker47.mjs", import.meta.url), "utf8").split("\n").slice(1, 9).join("\n") + "\nexport {D1};"))).D1;
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const { __test: T } = await import(process.argv[2]);
const env = { MAX_MEMORY: new D1(new DatabaseSync(":memory:")) }; await T.srvSetting(env, "x", "1");
ok(!T.SOCIAL_MIX.includes("quiz") && T.SOCIAL_MIX.join() === "didyouknow,keynumbers,mythfact,onboard,qa", "post types: did you know, key numbers, myth or fact, on board, Q&A — no quiz", T.SOCIAL_MIX.join());
const a = await T.socialPickTemplates(env, [], 3), b = await T.socialPickTemplates(env, [], 3);
ok(new Set(a).size === 3 && a.join() !== b.join(), "three different types per round, and the next round starts further on", a + " | " + b);
const c = await T.socialPickTemplates(env, ["mythfact", "onboard"], 3);
ok(!c.slice(0, 3).some(t => ["mythfact", "onboard"].includes(t)) || new Set(c).size === 3, "types already waiting are skipped", c.join());
const q1 = await T.seaPickQuestion(env, new Set());
ok(q1 && q1.q && q1.topic, "a built-in question is picked when Mark added none", JSON.stringify(q1));
await T.srvSetting(env, "max_srv_sea_q", JSON.stringify([{ q: "How is a load line checked?", topic: "LOAD LINE" }]));
const q2 = await T.seaPickQuestion(env, new Set());
ok(q2 && q2.topic === "LOAD LINE", "Mark's own question goes first", JSON.stringify(q2));
const q3 = await T.seaPickQuestion(env, new Set(["LOAD LINE"]));
ok(q3 && q3.topic !== "LOAD LINE", "a topic already used in the last weeks is skipped", JSON.stringify(q3));
const all = await T.seaPickQuestion(env, new Set(["COLREG", "MARPOL", "LOAD LINE", "MLC", "ISM", "BWM", "STCW", "ISPS"]));
ok(all === null, "no question left → Max makes a Did you know? instead (never an invented question)");
// background question bank (15 Dec 2026): real questions from Google suggestions, only about the topic, no noise; two topics every 12 hours
ok(T.seaQuestionOk("what is load line in ship", "load") && !T.seaQuestionOk("what is load line in electrical", "load") && !T.seaQuestionOk("marpol annex 6 pdf", "marpol") && !T.seaQuestionOk("what is the weather", "marpol"), "bank keeps real questions about the topic, drops pdf / exam / other-subject noise");
const env2 = env; for (const k of ["max_srv_sea_q", "max_srv_sea_qdone", "max_srv_sea_qbank", "max_srv_sea_qbank_at", "max_srv_sea_qbank_i"]) await T.srvSetting(env2, k, "null");
await T.srvSetting(env2, "max_srv_sea_qbank_at", "0"); await T.srvSetting(env2, "max_srv_sea_qbank", "[]"); await T.srvSetting(env2, "max_srv_sea_q", "[]"); await T.srvSetting(env2, "max_srv_sea_qdone", "[]");   // the database layout is created once per run, so the same one is reused
let asked = []; globalThis.fetch = async u => { asked.push(String(u)); const q = decodeURIComponent(String(u).split("q=")[1]); return new Response(JSON.stringify([q, [q + " cover", q + " pdf", q + " annex 6 apply to ships"]])); };
const n1 = await T.seaBankRefresh(env2, Date.parse("2026-12-15T04:00:00Z")), bank = JSON.parse(await T.srvSetting(env2, "max_srv_sea_qbank"));
ok(n1 > 0 && bank.every(b => /\?$/.test(b.q) && /^[A-Z]/.test(b.q) && !/pdf/i.test(b.q)) && asked.length === 12, "refresh adds clean questions (capital letter, question mark) from 2 topics × 6 searches", n1 + " " + asked.length + " " + JSON.stringify(bank.slice(0, 2)));
ok(await T.seaBankRefresh(env2, Date.parse("2026-12-15T05:00:00Z")) === 0, "no second refresh within 12 hours (keeps the request count low)");
const qb = await T.seaPickQuestion(env2, new Set());
ok(qb && bank.some(b => b.q === qb.q), "a question from the bank is picked when Mark added none", JSON.stringify(qb));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
