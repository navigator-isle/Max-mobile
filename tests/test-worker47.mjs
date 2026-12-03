// 3 Dec 2026: departments — status of every department, independent checks, message board, GENO daily digest.
import { DatabaseSync } from "node:sqlite";
class Stmt { constructor(db, sql, a = []) { this.db = db; this.sql = sql; this.args = a; }
  bind(...a) { return new Stmt(this.db, this.sql, a); }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args) }; }
  async first() { return this.db.prepare(this.sql).get(...this.args) ?? null; }
  async run() { const r = this.db.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
class D1 { constructor(db) { this.db = db; } prepare(s) { return new Stmt(this.db, s); }
  async batch(st) { this.db.exec("BEGIN"); try { const o = []; for (const s of st) o.push(/^\s*(select|pragma)/i.test(s.sql) ? await s.all() : await s.run()); this.db.exec("COMMIT"); return o; } catch (e) { this.db.exec("ROLLBACK"); throw e; } } }
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
globalThis.fetch = async () => new Response("", { status: 404 });
const { __test: T } = await import(process.argv[2]);
const db = new D1(new DatabaseSync(":memory:")), env = { MAX_MEMORY: db };
await db.prepare("CREATE TABLE IF NOT EXISTS max_notes (id TEXT PRIMARY KEY, title TEXT, category TEXT, tags TEXT, body TEXT, analysis TEXT, created_at INTEGER, updated_at INTEGER, deleted INTEGER DEFAULT 0)").run();
const add = (id, t, c, b) => db.prepare("INSERT INTO max_notes (id,title,category,tags,body,created_at,updated_at,deleted) VALUES (?,?,?,?,?,?,?,0)").bind(id, t, c, "[]", b, 1, 1).run();
await add("a", "SOLAS 1974 — Safety", "Maritime › IMO › Conventions", "<p>Safety of life at sea convention text here</p>");
await add("b", "SOLAS 1974 — Safety", "Maritime › IMO › Conventions", "<p>Duplicate of the same note text</p>");
await add("c", "My SMS", "Maritime › SMS", "<p>own words</p>");
await add("d", "3 Dec · Wed", "Journal", "<p>day</p>");
const fut = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
await add("e", "To-do list", "To-do", `<p>☐ Renew COC (due ${fut})</p><p>☑ Done thing</p>`);
await db.prepare("CREATE TABLE IF NOT EXISTS max_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();
await db.prepare("INSERT OR REPLACE INTO max_settings VALUES ('mark_todos_v1', '1', 1)").run();   // Mark's own to-dos are tested in test-worker52
const st = await T.deptStatus(env);
ok(st.depts.length === 8, "8 departments (7 + SeaLex)", st.depts.map(d => d.id).join(","));
const lib = st.depts.find(d => d.id === "library"), res = lib.subs.find(s => s.id === "research");
ok(res.light === "red" && /duplicate/i.test(res.problems.join(" ")), "Library › Research Guard finds the duplicate title", JSON.stringify(res.problems));
ok(lib.subs.find(s => s.id === "notes").light === "green" && lib.subs.find(s => s.id === "books").light === "grey", "Notes green, Books grey (later)");
ok(lib.subs.find(s => s.id === "journal").info[0] === "1 note", "Journal counted separately");
ok(st.depts.find(d => d.id === "advertising").subs[0].light !== "red", "Advertising without Max-Social secrets is not a red error");
ok(st.depts.every(d => d.subs.length), "every department has sub-departments even with no data");
// one department failing does not stop the others
const g = await T.genoDaily(env);
ok(/8 departments/.test(g) && /1 dates/.test(g), "GENO daily: departments checked and 1 To-do date collected", g);
const dig = await db.prepare("SELECT * FROM max_notes WHERE id='max-departments-digest'").first();
ok(dig && /Library/.test(dig.body) && /Duplicate|duplicate/.test(dig.body), "Chief Analyst digest note written for Max's brain");
const dates = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='dept_dates'").first()).value);
ok(dates.length === 1 && dates[0].text === "Renew COC" && dates[0].from === "library", "Date collector has the due date from Library", JSON.stringify(dates));
await T.genoDaily(env);
const dates2 = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='dept_dates'").first()).value);
ok(dates2.length === 1, "running again does not duplicate the date");
const act = await db.prepare("SELECT COUNT(*) c FROM max_activity WHERE kind='chief guard'").first();
ok(act.c >= 1, "Chief Guard logged the new problem once", act.c);
const st3 = await T.deptStatus(env); const sec = st3.depts.find(d => d.id === "secretary").subs[0];
ok(sec.info.some(x => /Renew COC/.test(x)), "Secretary › Calendar shows the collected date");

// ---- Library build: Checker compares SeaLex updates with Research notes; both sides search again on a mismatch ----
await db.prepare("UPDATE max_notes SET body = ? WHERE id = 'a'").bind("<p>The amendments enter into force on 1 January 2028.</p>").run();
const ups = [{id: "sx-1", title: "SOLAS amendments adopted", lead: "The SOLAS amendments will enter into force on 1 July 2028.", points: [], codes: ["SOLAS"], src: [["IMO press briefings", "https://www.imo.org/x"]], official: true},
  {id: "sx-2", title: "SOLAS rule news", lead: "Enters into force on 1 January 2028 as planned.", points: [], codes: ["SOLAS"], src: [["IMO", "https://www.imo.org/y"]], official: true},
  {id: "sx-3", title: "Port news", lead: "Nothing about rules", points: [], codes: [], src: [["x", "https://x.com"]]}];
await db.prepare("INSERT OR REPLACE INTO max_settings (key, value, updated_at) VALUES ('sx_updates', ?, 1)").bind(JSON.stringify(ups)).run();
await db.prepare("INSERT OR REPLACE INTO max_settings (key, value, updated_at) VALUES ('max_srv_notecheck', ?, 1)").bind(JSON.stringify({a: {at: Date.now()}, b: {at: Date.now()}})).run();
const cr = await T.libChecker(env);
ok(/3 compared, 1 mismatch/.test(cr), "Checker compared 3 updates and found 1 date mismatch", cr);
const log = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='lib_checker_log'").first()).value);
ok(log.find(r => r.id === "sx-1").result.startsWith("mismatch") && log.find(r => r.id === "sx-2").result === "agrees with your notes" && log.find(r => r.id === "sx-3").result === "no related note", "Checker log: mismatch, agrees, no related note", JSON.stringify(log.map(r => r.result)));
const ck = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='max_srv_notecheck'").first()).value);
ok(!ck.a, "the note goes to the front of the web fact-check (its check stamp removed)");
ok((await T.libChecker(env)) === "0 compared, 0 mismatches", "an update is compared only once");
globalThis.fetch = async u => new Response(`<html><meta property="og:description" content="Corrected: enters into force on 1 January 2028." />2 December 2026</html>`);
const rr = await T.sxRecheck(env);
const ups2 = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='sx_updates'").first()).value);
ok(rr === "1 rechecked" && /Corrected/.test(ups2[0].lead) && ups2[0].date === "2 Dec 2026", "SeaLex re-read its source after the mismatch", JSON.stringify(ups2[0]));
await T.libLeadAnalyst(env);
const br = await db.prepare("SELECT body FROM max_notes WHERE id='max-library-brief'").first();
ok(br && /Checker/.test(br.body) && /Research/.test(br.body) && !/day<\/li>/.test(br.body), "Library brief written for Max (Journal titles stay private)");

// ---- Finance data in Research: the Checker flags a big jump, the next daily search settles it ----
const setS = (k, v) => db.prepare("INSERT OR REPLACE INTO max_settings (key, value, updated_at) VALUES (?, ?, 1)").bind(k, JSON.stringify(v)).run();
const today = new Date().toISOString().slice(0, 10);
await setS("max_invest_guide", {cats: [{key: "savings", title: "Savings", checked: today, items: [{name: "Bank A", rate: "8% a year", rateNum: 8}, {name: "Bank B", rate: "4% a year", rateNum: 4}]}]});
await setS("max_srv_inv_hist", {"savings-bank-a": [["2026-12-01", "4% a year", 4], [today, "8% a year", 8]], "savings-bank-b": [["2026-12-01", "4% a year", 4]]});
const f1 = await T.libFinanceChecker(env);
ok(f1 === "1 flagged, 0 settled", "Checker flags Bank A's jump from 4% to 8%, not Bank B", f1);
const flags = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='lib_fin_flags'").first()).value);
flags["savings-bank-a"].day = "2026-12-01"; await setS("lib_fin_flags", flags);   // a day later…
await setS("max_invest_guide", {cats: [{key: "savings", title: "Savings", checked: today, items: [{name: "Bank A", rate: "4% a year", rateNum: 4}, {name: "Bank B", rate: "4% a year", rateNum: 4}]}]});
const f2 = await T.libFinanceChecker(env);
const log2 = JSON.parse((await db.prepare("SELECT value FROM max_settings WHERE key='lib_checker_log'").first()).value);
ok(f2 === "0 flagged, 1 settled" && /first reading was wrong/.test(log2[0].result), "second search went back to 4%: the first reading is marked wrong", f2 + " " + log2[0].result);
ok(T.libSubOf({category: "Investments › Savings (HYSA)"}) === "research", "Finance's Investments notes count as Library › Research");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
