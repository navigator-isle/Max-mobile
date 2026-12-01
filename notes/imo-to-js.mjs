// Turns the Obsidian IMO notes (notes/imo/**.md) into Max's note format and writes them into worker.js (const IMO_NOTES).
//   node notes/imo-to-js.mjs
import fs from "fs"; import path from "path"; import crypto from "crypto";
// v = a hash of the note text, so Max updates the note in the app whenever its text changes here.
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = s => esc(s.replace(/\[\[([^\]|]+)(\|([^\]]+))?\]\]/g, (_, a, __, b) => b || a)).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
function toHtml(md) {
  let tags = [], lines = md.replace(/\r/g, "").split("\n");
  if (lines[0] === "---") { const end = lines.indexOf("---", 1); const fm = lines.slice(1, end).join("\n"); const m = /tags:\s*\[([^\]]*)\]/.exec(fm); if (m) tags = m[1].split(",").map(t => t.trim()).filter(Boolean); lines = lines.slice(end + 1); }
  let out = "", depth = 0, inTable = false;
  const close = to => { while (depth > to) { out += depth > 1 ? "</li></ul>" : "</li></ul>"; depth--; } };
  for (const raw of lines) {
    const m = /^(\s*)- (.*)$/.exec(raw);
    if (m) {
      const d = Math.floor(m[1].length / 2) + 1;
      if (d > depth) { while (depth < d) { out += "<ul><li>"; depth++; } out += inline(m[2]); }
      else { close(d); out += "</li><li>" + inline(m[2]); }
      continue;
    }
    close(0);
    const t = raw.trim();
    if (inTable && !t.startsWith("|")) { out += "</tbody></table>"; inTable = false; }
    if (!t) continue;
    const dg = /^!\[\[diagram:([a-z0-9-]+)(?:\|([^\]]*))?\]\]$/.exec(t);
    if (dg) { out += `<figure class="note-diagram" data-diagram="${dg[1]}"><figcaption>${inline(dg[2] || "Diagram")}</figcaption></figure>`; continue; }
    let hm;
    if ((hm = /^(#{1,3}) (.+)$/.exec(t))) { out += `<h${hm[1].length}>` + inline(hm[2]) + `</h${hm[1].length}>`; continue; }
    if (t.startsWith("> ")) { out += "<blockquote>" + inline(t.slice(2)) + "</blockquote>"; continue; }
    if (t.startsWith("|")) { // table: | a | b |  then |---|---|  then rows
      const cells = t.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      if (cells.every(c => /^:?-{3,}:?$/.test(c))) continue;
      if (!inTable) { out += "<table><thead><tr>" + cells.map(c => "<th>" + inline(c) + "</th>").join("") + "</tr></thead><tbody>"; inTable = true; }
      else out += "<tr>" + cells.map(c => "<td>" + inline(c) + "</td>").join("") + "</tr>";
      continue;
    }
    if (t === "---") out += "<hr>";
    else if (/^\*\*[^*]+\*\*$/.test(t)) out += "<p><b>" + inline(t.slice(2, -2)) + "</b></p>";
    else out += "<p>" + inline(t) + "</p>";
  }
  close(0); if (inTable) out += "</tbody></table>";
  return { body: out.replace(/<ul><li><\/li>/g, "<ul>"), tags };
}
const notes = [];
for (const [dir, cat] of [["", "Maritime › IMO"], ["Conventions", "Maritime › IMO › Conventions"], ["Codes", "Maritime › IMO › Codes"], ["ILO", "Maritime › ILO › Conventions"], ["Topics", "Maritime › Topics"], ["SeaLex", "Maritime › SeaLex"], ["SeaLex/Updates", "Maritime › SeaLex › Updates"], ["SeaLex/Ports", "Maritime › SeaLex › Ports"], ["SeaLex/Flag States", "Maritime › SeaLex › Flag States"]]) {
  const d = path.join(ROOT, "notes", "imo", dir);
  for (const f of fs.readdirSync(d).filter(f => f.endsWith(".md")).sort()) {
    const rawMd = fs.readFileSync(path.join(d, f), "utf8"), tm = /^title:\s*(.+)$/m.exec(rawMd.split("\n---")[0] || ""), title = (rawMd.startsWith("---") && tm) ? tm[1].trim() : f.slice(0, -3), { body, tags } = toHtml(rawMd);
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    notes.push({ id: "note-imo-" + (slug.length > 56 ? slug.slice(0, 48).replace(/-$/, "") + "-" + crypto.createHash("sha1").update(slug).digest("hex").slice(0, 7) : slug), v: parseInt(crypto.createHash("sha1").update(body + (dir === "Topics" ? "|" + cat : "")).digest("hex").slice(0, 7), 16), title, category: cat, tags: [...new Set([...(tags.length ? tags : [slug.split("-")[0]]), ...(dir === "ILO" ? [] : ["imo"]), dir ? dir.toLowerCase().replace(/s$/, "") : "index"])].slice(0, 12), body });
  }
}
const W = path.join(ROOT, "worker.js"), src = fs.readFileSync(W, "utf8"), line = "const IMO_NOTES = " + JSON.stringify(notes) + ";";
// Diagrams (notes/diagrams.mjs) go into the app (index.html) so the notes can show them.
const { DIAGRAMS } = await import("./diagrams.mjs");
{ const I = path.join(ROOT, "index.html"), h = fs.readFileSync(I, "utf8"), re = /const DIAGRAMS=\{.*\};\/\*diagrams-end\*\//;
  if (!re.test(h)) throw new Error("index.html has no DIAGRAMS placeholder");
  const nh = h.replace(re, () => "const DIAGRAMS=" + JSON.stringify(DIAGRAMS) + ";/*diagrams-end*/"); if (nh !== h) fs.writeFileSync(I, nh); }
const next = /^const IMO_NOTES = .*;$/m.test(src) ? src.replace(/^const IMO_NOTES = .*;$/m, () => line) : src.replace(/^(const SEED_NOTES = .*;)$/m, (all) => all + "\n// IMO conventions and codes (Obsidian notes in notes/imo, made by notes/imo-to-js.mjs).\n" + line);
fs.writeFileSync(W, next);
console.log(notes.length + " IMO notes, " + line.length + " bytes");
