import fs from 'node:fs';
import opentype from 'opentype.js';
const out = {};
for (const [w, file] of [[400, 'public/fonts/Inter_400Regular.ttf'], [500, 'public/fonts/Inter_500Medium.ttf']]) {
  const buf = fs.readFileSync(file);
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const upm = font.unitsPerEm;
  const table = {};
  const chars = [];
  for (let c = 32; c <= 126; c++) chars.push(c);
  for (const ch of '–—‘’“”•·…×°²³±≥≤→é') chars.push(ch.charCodeAt(0));
  for (const c of chars) {
    const g = font.charToGlyph(String.fromCharCode(c));
    table[c] = Math.round((g.advanceWidth / upm) * 1000);
  }
  out[w] = table;
}
fs.writeFileSync('public/widths.js', 'export const WIDTHS = ' + JSON.stringify(out) + ';\n');
console.log('ok', Object.keys(out[400]).length);
