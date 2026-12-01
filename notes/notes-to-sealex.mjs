// Builds the conventions/codes that SeaLex shows from Max's IMO notes (the notes are the master) and embeds them in sealex.html.
//   node notes/notes-to-sealex.mjs        (build.mjs runs it)
import fs from "fs"; import path from "path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const { __test: T } = await import(path.join(ROOT, "worker.js"));
const entries = T.IMO_NOTES.map(n => T.noteToSealexEntry({...n, deleted: false})).filter(Boolean);
const p = path.join(ROOT, "sealex.html"); let s = fs.readFileSync(p, "utf8");
const a = "/*NOTE_ENTRIES_START*/", b = "/*NOTE_ENTRIES_END*/", i = s.indexOf(a), j = s.indexOf(b);
if (i < 0 || j < 0) throw new Error("markers missing in sealex.html");
const json = JSON.stringify(entries).replace(/</g, "\\u003c");
fs.writeFileSync(p, s.slice(0, i + a.length) + json + s.slice(j));
console.log("SeaLex entries from notes:", entries.length, "(" + entries.filter(e => e.cat === "conv").length + " conventions, " + entries.filter(e => e.cat !== "conv").length + " codes)");
