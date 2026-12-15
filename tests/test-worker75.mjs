// 15 Dec 2026 (Mark: "why does Max always make this error?"): a post that needs no AI — read from the IMO page's own "Adoption / Entry into force"
// line and counted parts, every row confirmed on a second page; an AI failure never uses up a topic.
let pass = 0, fail = 0; const ok = (c, l, x = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + l + (c ? "" : "  → " + x)); };
const { __test: T } = await import(process.argv[2]);
const imo = "Adoption: 20 October 1972; Entry into force: 15 July 1977 The COLREGs include 41 rules divided into six sections. " + "More text. ".repeat(50);
const wiki = "The regulations were adopted on 20 October 1972 and entered into force on 15 July 1977. As of 2022, there are 41 Rules. " + "More text. ".repeat(50);
const a = T.seaAutoPost({ title: "COLREG 1972" }, [{ text: imo }], [{ text: wiki }]);
ok(a && a.template === "didyouknow" && a.data.rows.length >= 3 && a.data.rows[0].text === "Adopted 20 October 1972" && a.data.rows[1].text === "In force 15 July 1977", "automatic post: adopted, in force and a counted part", JSON.stringify(a && a.data));
ok(a && a.facts.every(f => f.must_appear.length) && !a.data.rows.some(r => /six/i.test(r.text)), "a row the second page does not show (\"six sections\") is left out", JSON.stringify(a && a.data.rows));
ok(/\?/.test(a.caption) && a.title.length <= 28, "caption ends with a question, title is short");
ok(T.seaAutoPost({ title: "X" }, [{ text: "A short page without dates. ".repeat(30) }], [{ text: wiki }]) === null, "no dates on the IMO page → no automatic post (never invented)");
ok(T.seaAutoPost({ title: "X" }, [{ text: "Adoption: 1 May 2000; Entry into force: 2 June 2001 " + "x ".repeat(100) }], [{ text: "Nothing alike. ".repeat(40) }]) === null, "dates not on the second page → no automatic post");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
