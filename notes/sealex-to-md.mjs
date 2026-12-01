// Turns SeaLex's data (sealex.html) into Obsidian-style notes under notes/imo/SeaLex/**, which notes/imo-to-js.mjs then puts into Max.
//   node notes/sealex-to-md.mjs && node notes/imo-to-js.mjs
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const lines = fs.readFileSync(path.join(ROOT, "sealex.html"), "utf8").split("\n");
const a = lines.findIndex(l => l.startsWith("const UPDATES")), b = lines.findIndex(l => l.startsWith("const DIAGRAMS"));
const ctx = { document: { getElementById: () => ({}) }, localStorage: {}, window: {} }; vm.createContext(ctx);
vm.runInContext(lines.slice(a, b).join("\n") + "\n;globalThis.OUT={UPDATES,REGIONS,PORTS,CALENDAR}", ctx);
const live = JSON.parse(/const LIVE_UPD=(\{.*\});/.exec(lines.join("\n"))[1]);
const { UPDATES, REGIONS, PORTS, CALENDAR } = ctx.OUT;
const T = s => String(s ?? "").replace(/<b>(.*?)<\/b>/g, "**$1**").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const file = s => T(s).replace(/\*\*/g, "").replace(/[\\/:*?"<>|]/g, "-").slice(0, 90).trim();
const out = path.join(ROOT, "notes", "imo", "SeaLex"); fs.rmSync(out, { recursive: true, force: true });
const put = (sub, name, md) => { const d = path.join(out, sub); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, file(name) + ".md"), md); };
const bullets = (arr, ind = "") => (arr || []).map(x => `${ind}- ${T(x)}`).join("\n");
const slugTag = s => T(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Updates (the ones written into the page + the weekly ones that were in SeaLex's database)
const seen = new Set(), all = [...Object.entries(live).map(([id, d]) => ({ id, ...d })), ...UPDATES].filter(u => !seen.has(u.id) && seen.add(u.id));
for (const u of all) {
  const st = Array.isArray(u.status) ? u.status[0] : u.status;
  put("Updates", `${u.date} ${u.title}`, `---\ntags: [sealex, update, ${[...new Set((u.codes || []).map(slugTag))].filter(Boolean).slice(0, 5).join(", ")}]\n---\n# ${T(u.title)}\n\n**${T(u.date)}** · ${T(st)}${u.codes?.length ? " · " + u.codes.map(T).join(", ") : ""}\n\n${T(u.lead)}\n\n## Key points\n${bullets(u.points)}\n` +
    (u.onboard?.length ? `\n## On board\n${bullets(u.onboard)}\n` : "") + (u.src?.length ? `\n## Sources\n${u.src.map(s => `- ${T(s[0])}: ${s[1]}`).join("\n")}\n` : "") + `\n> From SeaLex. Check the sources before relying on it.\n`);
}
const entry = (sub, c, kind) => {
  let md = `---\ntags: [sealex, ${kind}, ${slugTag(c.ab)}]\n---\n# ${T(c.ab)}${c.nm ? " — " + T(c.nm) : ""}\n\n${c.yr ? "**" + T(c.yr) + "**\n\n" : ""}${T(c.summary)}\n`;
  if (c.facts?.length) md += `\n${c.facts.map(f => "- " + T(f)).join("\n")}\n`;
  for (const g of c.groups || []) { md += `\n## ${T(g.label)}\n`; for (const it of g.items || []) { md += `- **${T(it[0])}: ${T(it[1])}**${it[2] ? " — " + T(it[2]) : ""}\n${bullets(it[3], "  ")}\n`; } }
  put(sub, c.ab, md.replace(/\n{3,}/g, "\n\n") + `\n> From SeaLex. Check the original rules before relying on it.\n`);
};
for (const c of PORTS) entry("Ports", c, "port");
for (const c of REGIONS) entry("Flag States", c, "flag-state");
put("", "SeaLex Calendar", `---\ntags: [sealex, calendar]\n---\n# SeaLex Calendar\n\n## Dates to watch\n${CALENDAR.map(r => `- **${T(r[0])}**: ${T(r[1])}`).join("\n")}\n`);
console.log(all.length + " updates, " + PORTS.length + " ports, " + REGIONS.length + " flag States");
