// Shared layout engine for All About Sea and Gundam Isle posts.
// Runs on the Worker (validation only) and in the browser (rendering). No DOM, no Node APIs.

export const W = 380;
export const MAX_H = 475; // 4:5 portrait, the tallest shape Facebook shows uncropped
export const MIN_H = 380; // square
export const BRAND = 'All About Sea';
export const C = { bg: '#0B2A4A', teal: '#5DCAA5', white: '#FFFFFF', muted: '#CECBF6', amber: '#EF9F27' };
// 9 Dec 2026: second Facebook page "Gundam Isle" (Hobby Isle). Same layouts, own colours and mark (an original V-fin, no Bandai art).
export const PAGES = ['sea', 'gundam'];
export const THEMES = {
  sea: { brand: BRAND, C, logo: null, crewLine: true },
  gundam: { brand: 'Gundam Isle', C: { bg: '#12161F', teal: '#F5C518', white: '#FFFFFF', muted: '#B9C3D3', amber: '#E5484D' }, logo: 'vfin', crewLine: false },
};
export const themeOf = (c) => THEMES[(c && c.page) || 'sea'] || THEMES.sea;
export const TAGS = { keyfacts: 'Key facts', checklist: 'Checklist', timeline: 'Timeline', didyouknow: 'Did you know?', kitcard: 'Featured kit' };   // kitcard: 11 Dec 2026, Gundam Isle
export const TEMPLATES = Object.keys(TAGS);

const LOGO = [
  { d: 'M512 302 L512 790', stroke: '#FFFFFF' },
  { d: 'M400 400 L624 400', stroke: '#FFFFFF' },
  { d: 'M290 590 Q300 790 512 790 Q724 790 734 590', stroke: '#FFFFFF' },
  { d: 'M240 640 L290 580 L340 640', stroke: '#FFFFFF' },
  { d: 'M684 640 L734 580 L784 640', stroke: '#FFFFFF' },
  { d: 'M564 250 a52 52 0 1 0 -104 0 a52 52 0 1 0 104 0', stroke: '#5DCAA5' },
];

const VFIN = [
  { d: 'M232 330 L512 700 L792 330', stroke: '#F5C518' },
  { d: 'M412 560 L512 470 L612 560 L512 780 Z', stroke: '#FFFFFF' },
  { d: 'M470 600 L554 600', stroke: '#E5484D' },
];

const isStr = (s) => typeof s === 'string' && s.trim().length > 0;
const rrect = (x, y, w, h, r) =>
  `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;

// content -> { width, height, prims, errors, warnings }
export function buildLayout(content, measure) {
  const errors = [];
  const warnings = [];
  const prims = [];
  const c = content || {};
  const d = c.data || {};
  const th = themeOf(c);
  const C = th.C;
  if (c.page != null && !PAGES.includes(c.page)) errors.push(`page must be one of: ${PAGES.join(', ')}`);
  const fit = (text, size, weight, max, what) => {
    if (!isStr(text)) { errors.push(`${what} is missing`); return; }
    const w = measure(text, size, weight);
    if (w > max) errors.push(`${what} is too long (${Math.round(w)}px, limit ${max}px): "${text}"`);
  };
  const T = (x, y, s, size, weight, color, anchor = 'start') => prims.push({ k: 'text', x, y, s, size, weight, color, anchor });
  const P = (dd, o = {}) => prims.push({ k: 'path', d: dd, ...o });
  const hline = (y) => { P(`M24 ${y} L356 ${y}`, { stroke: '#FFFFFF', sw: 0.5, op: 0.25 }); return prims.length - 1; };
  let lastH = -1;

  if (!TEMPLATES.includes(c.template)) {
    errors.push(`template must be one of: ${TEMPLATES.join(', ')}`);
    return { width: W, height: MIN_H, prims, errors, warnings, bg: C.bg };
  }
  if (!isStr(c.source_line)) errors.push('source_line is missing (for example "Source: ILO, MLC 2006")');
  else fit(c.source_line, 12, 400, 270, 'source_line');

  T(24, 34, TAGS[c.template], 13, 500, C.teal);
  T(24, 66, c.title, 22, 500, C.white);
  fit(c.title, 22, 500, 332, 'title');
  let y = 86;
  if (c.template === 'kitcard') {   // the kit's series under its name
    if (isStr(d.series)) { T(24, 88, d.series, 14, 400, C.muted); fit(d.series, 14, 400, 332, 'series'); y = 102; } else errors.push('kitcard needs series (the anime it comes from)');
  }
  lastH = hline(y);

  if (c.template === 'keyfacts') {
    if (!d.cols && !d.blocks && !d.list) errors.push('keyfacts needs cols, blocks or list');
    if (d.cols) {
      let maxSub = 0;
      for (const [k, x, mw] of [['a', 24, 152], ['b', 200, 156]]) {
        const col = d.cols[k];
        if (!col || !isStr(col.label) || !isStr(col.value)) { errors.push(`cols.${k} needs label and value`); continue; }
        T(x, y + 22, col.label, 13, 500, C.teal);
        T(x, y + 46, col.value, 20, 500, C.white);
        fit(col.value, 20, 500, mw, `cols.${k}.value`);
        const sub = col.sub || [];
        sub.forEach((s, i) => { T(x, y + 64 + 18 * i, s, 14, 400, C.muted); fit(s, 14, 400, mw, `cols.${k}.sub[${i}]`); });
        maxSub = Math.max(maxSub, sub.length);
      }
      const last = maxSub ? y + 64 + 18 * (maxSub - 1) : y + 46;
      P(`M188 ${y + 12} L188 ${last}`, { stroke: '#FFFFFF', sw: 0.5, op: 0.25 });
      y = last + 12;
      lastH = hline(y);
    }
    for (const [bi, b] of (d.blocks || []).entries()) {
      if (!isStr(b.label) || !Array.isArray(b.lines) || !b.lines.length) { errors.push(`blocks[${bi}] needs label and lines`); continue; }
      T(24, y + 20, b.label, 13, 500, C.teal);
      let ly = y + 40;
      b.lines.forEach((s, i) => { T(24, ly + 18 * i, s, 16, 500, C.white); fit(s, 16, 500, 332, `blocks[${bi}].lines[${i}]`); });
      let last = ly + 18 * (b.lines.length - 1);
      const sub = b.sub || [];
      sub.forEach((s, i) => { T(24, last + 20 + 18 * i, s, 14, 400, C.muted); fit(s, 14, 400, 332, `blocks[${bi}].sub[${i}]`); });
      if (sub.length) last = last + 20 + 18 * (sub.length - 1);
      y = last + 14;
      lastH = hline(y);
    }
    if (d.list) {
      const L = d.list;
      if (!isStr(L.label) || !Array.isArray(L.items) || !L.items.length) errors.push('list needs label and items');
      else {
        T(24, y + 20, L.label, 13, 500, C.teal);
        const first = y + 40;
        L.items.forEach((s, i) => {
          T(24, first + 19 * i, String(i + 1), 14, 500, C.amber);
          T(44, first + 19 * i, s, 16, 500, C.white);
          fit(s, 16, 500, 312, `list.items[${i}]`);
        });
        y = first + 19 * (L.items.length - 1) + 14;
        lastH = hline(y);
      }
    }
  } else if (c.template === 'checklist') {
    const items = d.items || [];
    if (items.length < 1 || items.length > 5) errors.push('checklist needs 1 to 5 items');
    let by = y + 20;
    let lastBase = by;
    items.forEach((it, i) => {
      if (!isStr(it.head)) { errors.push(`items[${i}].head is missing`); return; }
      P(rrect(24, by, 24, 24, 4), { stroke: C.teal, sw: 2 });
      P(`M30 ${by + 12} L36 ${by + 18} L44 ${by + 7}`, { stroke: C.teal, sw: 2.5, cap: 'round', join: 'round' });
      T(64, by + 18, it.head, 16, 500, C.white);
      fit(it.head, 16, 500, 292, `items[${i}].head`);
      const sub = it.sub || [];
      sub.forEach((s, j) => { T(64, by + 40 + 18 * j, s, 14, 400, C.muted); fit(s, 14, 400, 292, `items[${i}].sub[${j}]`); });
      lastBase = sub.length ? by + 40 + 18 * (sub.length - 1) : by + 18;
      by = lastBase + 24;
    });
    y = lastBase + 36;
    lastH = hline(y);
  } else if (c.template === 'timeline') {
    const items = d.items || [];
    if (items.length < 3 || items.length > 6) errors.push('timeline needs 3 to 6 items');
    const y0 = y + 30;
    const n = items.length;
    if (n > 1) P(`M40 ${y0} L40 ${y0 + 58 * (n - 1)}`, { stroke: C.teal, sw: 2 });
    let lastSub = false;
    items.forEach((it, i) => {
      const yi = y0 + 58 * i;
      const col = i === n - 1 ? C.amber : C.teal;
      P(`M47 ${yi} a7 7 0 1 0 -14 0 a7 7 0 1 0 14 0`, { fill: col });
      if (!isStr(it.year) || !isStr(it.head)) { errors.push(`items[${i}] needs year and head`); return; }
      T(64, yi + 5, it.year, 16, 500, col);
      fit(it.year, 16, 500, 50, `items[${i}].year`);
      T(120, yi, it.head, 16, 500, C.white);
      fit(it.head, 16, 500, 236, `items[${i}].head`);
      lastSub = isStr(it.sub);
      if (lastSub) { T(120, yi + 18, it.sub, 14, 400, C.muted); fit(it.sub, 14, 400, 236, `items[${i}].sub`); }
    });
    y = y0 + 58 * Math.max(n - 1, 0) + (lastSub ? 18 : 0) + 26;
    lastH = hline(y);
  } else if (c.template === 'kitcard') {
    // 11 Dec 2026 (Mark): one featured Gunpla kit — a spec grid (3 per row) and short highlights
    const specs = d.specs || [], hi = d.highlights || [];
    if (specs.length < 3 || specs.length > 6) errors.push('kitcard needs 3 to 6 specs');
    if (hi.length < 1 || hi.length > 4) errors.push('kitcard needs 1 to 4 highlights');
    specs.forEach((sp, i) => {
      if (!isStr(sp.label) || !isStr(sp.value)) { errors.push(`specs[${i}] needs label and value`); return; }
      const x = 24 + (i % 3) * 112, yy = y + 22 + Math.floor(i / 3) * 48;
      T(x, yy, sp.label, 12, 500, C.teal); fit(sp.label, 12, 500, 104, `specs[${i}].label`);
      T(x, yy + 22, sp.value, 16, 500, C.white); fit(sp.value, 16, 500, 104, `specs[${i}].value`);
    });
    y = y + 22 + 48 * Math.ceil(Math.max(specs.length, 1) / 3) - 12;
    lastH = hline(y);
    T(24, y + 20, 'Highlights', 13, 500, C.teal);
    hi.forEach((h, i) => {
      P(`M30 ${y + 36 + 21 * i} a3 3 0 1 0 -6 0 a3 3 0 1 0 6 0`, { fill: C.amber });
      T(38, y + 41 + 21 * i, h, 15, 500, C.white); fit(h, 15, 500, 318, `highlights[${i}]`);
    });
    y = y + 41 + 21 * Math.max(hi.length - 1, 0) + 16;
    lastH = hline(y);
  } else if (c.template === 'didyouknow') {
    const rows = d.rows || [];
    if (rows.length < 3 || rows.length > 9) errors.push('didyouknow needs 3 to 9 rows');
    const y0 = y + 34;
    const keyW = Math.max(0, ...rows.map((r) => (isStr(r.key) ? measure(r.key, 16, 500) : 0)));
    const tx = Math.round(24 + keyW + 16);
    rows.forEach((r, i) => {
      if (!isStr(r.key) || !isStr(r.text)) { errors.push(`rows[${i}] needs key and text`); return; }
      T(24, y0 + 38 * i, r.key, 16, 500, C.teal);
      fit(r.key, 16, 500, 40, `rows[${i}].key`);
      T(tx, y0 + 38 * i, r.text, 16, 500, C.white);
      fit(r.text, 16, 500, 356 - tx, `rows[${i}].text`);
    });
    y = y0 + 38 * Math.max(rows.length - 1, 0) + 24;
    lastH = hline(y);
  }

  // footer
  let fy = y;
  if (fy + 42 < MIN_H) { fy = MIN_H - 42; if (lastH >= 0) prims[lastH].d = `M24 ${fy} L356 ${fy}`; }
  T(24, fy + 18, c.source_line || '', 12, 400, C.white);
  T(24, fy + 34, th.brand, 13, 500, C.teal);
  for (const p of (th.logo === 'vfin' ? VFIN : LOGO)) P(p.d, { stroke: p.stroke, sw: 44, cap: 'round', join: 'round', tr: { x: 319, y: fy + 2, s: 0.045 } });
  const height = fy + 42;
  if (height > MAX_H) errors.push(`post is too tall for Facebook feed without cropping (${height} > ${MAX_H}); shorten it`);

  const caption = c.caption;
  if (!isStr(caption)) errors.push('caption is missing');
  else {
    if (caption.length > 1500) errors.push('caption is longer than 1500 characters');
    if (/navigator-isle\.github\.io/i.test(caption)) errors.push('caption must not use navigator-isle.github.io');
    if (th.crewLine && !/share with your crew/i.test(caption)) warnings.push('caption has no "Share with your crew" line');
    if (/play\.google\.com\/apps\/internaltest/i.test(caption)) errors.push('caption uses an internal test link; use the public Play Store link');
    if (c.page === 'gundam' && !/https:\/\/(www\.)?hobbyisle\.com\/\S*/i.test(caption)) errors.push('caption must end with the link to the Hobby Isle page (https://hobbyisle.com/...)');
  }
  return { width: W, height, prims, errors, warnings, bg: C.bg };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function toSvg(layout) {
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${layout.width} ${layout.height}" width="${layout.width}" height="${layout.height}">`,
    `<rect width="${layout.width}" height="${layout.height}" fill="${layout.bg || C.bg}"/>`];
  for (const p of layout.prims) {
    if (p.k === 'text') {
      out.push(`<text x="${p.x}" y="${p.y}" font-family="Inter" font-size="${p.size}" font-weight="${p.weight}" fill="${p.color}" text-anchor="${p.anchor}">${esc(p.s)}</text>`);
    } else {
      const tr = p.tr ? ` transform="translate(${p.tr.x - 240 * p.tr.s} ${p.tr.y - 198 * p.tr.s}) scale(${p.tr.s})"` : '';
      out.push(`<path d="${p.d}" fill="${p.fill || 'none'}"${p.stroke ? ` stroke="${p.stroke}" stroke-width="${p.sw || 1}"` : ''}${p.op != null ? ` stroke-opacity="${p.op}"` : ''}${p.cap ? ` stroke-linecap="${p.cap}"` : ''}${p.join ? ` stroke-linejoin="${p.join}"` : ''}${tr}/>`);
    }
  }
  out.push('</svg>');
  return out.join('');
}

// ctx: CanvasRenderingContext2D; Path2D: constructor (browser global or napi-rs)
export function drawCanvas(layout, ctx, scale, Path2DCtor) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = layout.bg || C.bg;
  ctx.fillRect(0, 0, layout.width, layout.height);
  for (const p of layout.prims) {
    if (p.k === 'text') {
      ctx.font = `${p.weight} ${p.size}px Inter`;
      ctx.fillStyle = p.color;
      ctx.textAlign = p.anchor === 'middle' ? 'center' : p.anchor === 'end' ? 'right' : 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(p.s, p.x, p.y);
    } else {
      ctx.save();
      if (p.tr) { ctx.translate(p.tr.x - 240 * p.tr.s, p.tr.y - 198 * p.tr.s); ctx.scale(p.tr.s, p.tr.s); }
      const path = new Path2DCtor(p.d);
      ctx.globalAlpha = p.op != null ? p.op : 1;
      if (p.fill) { ctx.fillStyle = p.fill; ctx.globalAlpha = 1; ctx.fill(path); }
      if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.sw || 1; ctx.lineCap = p.cap || 'butt'; ctx.lineJoin = p.join || 'miter'; ctx.stroke(path); }
      ctx.restore();
    }
  }
  ctx.restore();
}

// Server-side measure using the precomputed Inter width table (no font parsing, tiny CPU).
export function tableMeasure(WIDTHS) {
  return (text, size, weight) => {
    const t = WIDTHS[weight >= 500 ? 500 : 400];
    let w = 0;
    for (const ch of String(text)) w += t[ch.codePointAt(0)] ?? 600;
    return (w * size / 1000) * 1.01;
  };
}

// Numbers/dates in the visible post text that must be covered by a verified fact.
export function numberTokens(content) {
  const texts = [content.title];
  const d = content.data || {};
  // didyouknow row keys "1"…"9" are just counters, not facts (9 Dec 2026, Gundam Isle cards)
  const walk = (v, k) => { if (k === 'key' && typeof v === 'string' && /^\d$/.test(v.trim())) return; if (typeof v === 'string') texts.push(v); else if (Array.isArray(v)) v.forEach((x) => walk(x)); else if (v && typeof v === 'object') Object.entries(v).forEach(([kk, x]) => walk(x, kk)); };
  walk(d);
  const set = new Set();
  for (const t of texts) for (const m of String(t || '').matchAll(/\d+(?:[.,]\d+)*%?/g)) set.add(m[0]);
  return [...set];
}
