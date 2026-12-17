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
export const TAGS = { keyfacts: 'Key facts', checklist: 'Checklist', timeline: 'Timeline', didyouknow: 'Did you know?', mythfact: 'Myth or fact', keynumbers: 'Key numbers', onboard: 'On board', qa: 'Seafarer Q&A', kitcard: 'Featured kit' };   // 15 Dec 2026 (Mark): mixed post types with more information; no quiz   // kitcard: 11 Dec 2026, Gundam Isle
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
  // 15 Dec 2026 (Mark: "posts are too short, not enough information"): text that wraps onto several lines. Returns the lines, or null with an error.
  const wrap = (text, size, weight, max, maxLines, what) => {
    if (!isStr(text)) { errors.push(`${what} is missing`); return []; }
    const lines = []; let cur = '';
    for (const w of String(text).trim().split(/\s+/)) {
      if (measure(w, size, weight) > max) { errors.push(`${what}: the word "${w}" is too long for one line`); return []; }
      const t = cur ? cur + ' ' + w : w;
      if (measure(t, size, weight) <= max) cur = t; else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) errors.push(`${what} is too long (${lines.length} lines, limit ${maxLines}): "${String(text).slice(0, 40)}…"`);
    return lines;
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
    const specs = d.specs || [], hi = d.highlights || [], pic = d.image;
    // 17 Dec 2026 (Mark): a featured kit that has a picture on Hobby Isle shows it full width
    const hasPic = pic !== undefined && pic !== null;
    if (hasPic && !(isStr(pic) && /^\/images\/[a-z0-9-]{3,90}\.webp$/.test(pic))) errors.push('kitcard image must be a Hobby Isle picture path such as /images/rg-sazabi-md.webp');
    if (hasPic && specs.length > 4) errors.push('kitcard with a picture needs 3 or 4 specs');
    if (specs.length < 3 || specs.length > 6) errors.push('kitcard needs 3 to 6 specs');
    if (hi.length < 1 || hi.length > 4) errors.push('kitcard needs 1 to 4 highlights');
    if (hasPic) {   // 17 Dec 2026 (Mark: larger picture, smaller words): the picture is the post — full width, specs in one row, 2 highlights
      prims.push({ k: 'img', src: pic, x: 24, y: y + 2, w: 332, h: 200 });
      P(`M24 ${y + 184} h332 v18 h-332 Z`, { fill: '#0B0F1A' });
      T(190, y + 197, 'Picture: AI illustration, not the actual kit or box', 10, 400, C.muted, 'middle'); fit('Picture: AI illustration, not the actual kit or box', 10, 400, 322, 'picture note');
      if (hi.length > 2) errors.push('kitcard with a picture needs 1 or 2 highlights');
      specs.forEach((sp, i) => {
        if (!isStr(sp.label) || !isStr(sp.value)) { errors.push(`specs[${i}] needs label and value`); return; }
        const x = 24 + i * 83, yy = y + 222;
        T(x, yy, sp.label, 11, 500, C.teal); fit(sp.label, 11, 500, 78, `specs[${i}].label`);
        T(x, yy + 18, sp.value, 15, 500, C.white); fit(sp.value, 15, 500, 78, `specs[${i}].value`);
      });
      y = y + 222 + 18 + 12; lastH = hline(y);
      T(24, y + 20, 'Highlights', 12, 500, C.teal);
      hi.forEach((h, i) => {
        P(`M30 ${y + 34 + 19 * i} a3 3 0 1 0 -6 0 a3 3 0 1 0 6 0`, { fill: C.amber });
        T(38, y + 38 + 19 * i, h, 13, 500, C.white); fit(h, 13, 500, 318, `highlights[${i}]`);
      });
      y = y + 38 + 19 * Math.max(hi.length - 1, 0) + 14; lastH = hline(y);
    } else {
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
    }
  } else if (c.template === 'didyouknow') {
    const rows = d.rows || [];
    if (rows.length < 3 || rows.length > 9) errors.push('didyouknow needs 3 to 9 rows');
    let yy = y + 34;
    const keyW = Math.max(0, ...rows.map((r) => (isStr(r.key) ? measure(r.key, 16, 500) : 0)));
    const tx = Math.round(24 + keyW + 16);
    rows.forEach((r, i) => {
      if (!isStr(r.key) || !isStr(r.text)) { errors.push(`rows[${i}] needs key and text`); return; }
      T(24, yy, r.key, 16, 500, C.teal);
      fit(r.key, 16, 500, 40, `rows[${i}].key`);
      T(tx, yy, r.text, 16, 500, C.white);
      fit(r.text, 16, 500, 356 - tx, `rows[${i}].text`);
      const sub = isStr(r.sub) ? wrap(r.sub, 13, 400, 356 - tx, 2, `rows[${i}].sub`) : [];
      sub.forEach((ln, k) => T(tx, yy + 17 + 15 * k, ln, 13, 400, C.muted));
      yy += sub.length ? 17 + 15 * sub.length + 12 : 38;
    });
    y = yy - 14;
    lastH = hline(y);
  } else if (c.template === 'mythfact') {
    // a belief, what the rule really says, and up to 3 extra points
    const myth = wrap(d.myth, 17, 500, 332, 3, 'myth'), fact = wrap(d.fact, 15, 500, 332, 6, 'fact'), pts = Array.isArray(d.points) ? d.points : [];
    if (pts.length > 3) errors.push('mythfact allows up to 3 points');
    let yy = y + 28; T(24, yy, 'MYTH', 12, 500, C.amber); yy += 20;
    myth.forEach((ln) => { T(24, yy, ln, 17, 500, C.white); yy += 22; });
    yy += 4; lastH = hline(yy); yy += 26; T(24, yy, 'FACT', 12, 500, C.teal); yy += 20;
    fact.forEach((ln) => { T(24, yy, ln, 15, 500, C.white); yy += 20; });
    pts.slice(0, 3).forEach((pt, i) => { const ls = wrap(pt, 14, 400, 318, 2, `points[${i}]`); yy += 6; P(`M30 ${yy - 4} a3 3 0 1 0 -6 0 a3 3 0 1 0 6 0`, { fill: C.amber }); ls.forEach((ln) => { T(38, yy, ln, 14, 400, C.muted); yy += 18; }); });
    y = yy + 4; lastH = hline(y);
  } else if (c.template === 'keynumbers') {
    // 3 to 6 big figures, each with a label and an optional two-line explanation
    const items = d.items || [];
    if (items.length < 3 || items.length > 6) errors.push('keynumbers needs 3 to 6 items');
    let yy = y + 20;
    for (let r = 0; r < Math.ceil(items.length / 2); r++) {
      const row = items.slice(r * 2, r * 2 + 2), subs = row.map((it, k) => (it && isStr(it.sub) ? wrap(it.sub, 12, 400, 156, 3, `items[${r * 2 + k}].sub`) : []));
      row.forEach((it, k) => {
        const x = 24 + k * 176, idx = r * 2 + k; if (!it || !isStr(it.value) || !isStr(it.label)) { errors.push(`items[${idx}] needs value and label`); return; }
        T(x, yy + 30, it.value, 30, 500, C.teal); fit(it.value, 30, 500, 156, `items[${idx}].value`);
        T(x, yy + 50, it.label, 14, 500, C.white); fit(it.label, 14, 500, 156, `items[${idx}].label`);
        subs[k].forEach((ln, m) => T(x, yy + 66 + 14 * m, ln, 12, 400, C.muted));
      });
      yy += 68 + 14 * Math.max(0, ...subs.map((a) => a.length)) + 14;
    }
    y = yy - 6; lastH = hline(y);
  } else if (c.template === 'onboard') {
    // what a rule means in practice: 2 to 4 points, each a heading and up to 3 lines
    const items = d.items || [];
    if (items.length < 2 || items.length > 4) errors.push('onboard needs 2 to 4 items');
    let yy = y + 30;
    items.forEach((it, i) => {
      if (!it || !isStr(it.head) || !isStr(it.text)) { errors.push(`items[${i}] needs head and text`); return; }
      P(`M31 ${yy - 5} a4 4 0 1 0 -8 0 a4 4 0 1 0 8 0`, { fill: C.amber });
      T(38, yy, it.head, 16, 500, C.white); fit(it.head, 16, 500, 318, `items[${i}].head`);
      wrap(it.text, 14, 400, 332, 3, `items[${i}].text`).forEach((ln, k) => T(24, yy + 20 + 18 * k, ln, 14, 400, C.muted));
      yy += 20 + 18 * Math.max(1, wrap(it.text, 14, 400, 332, 9, 'x').length) + 16;
    });
    y = yy - 8; lastH = hline(y);
  } else if (c.template === 'qa') {
    // a question seafarers ask, answered from verified notes: question up to 3 lines, answer up to 3 short paragraphs
    const q = wrap(d.question, 18, 500, 318, 3, 'question'), ans = Array.isArray(d.answer) ? d.answer : [];
    if (ans.length < 1 || ans.length > 3) errors.push('qa needs 1 to 3 answer paragraphs');
    let yy = y + 30; T(24, yy, 'Q', 18, 500, C.amber);
    q.forEach((ln) => { T(46, yy, ln, 18, 500, C.white); yy += 23; });
    yy += 0; lastH = hline(yy); yy += 24;
    ans.forEach((a, i) => { const ls = wrap(a, 14, 400, 332, 5, `answer[${i}]`); ls.forEach((ln) => { T(24, yy, ln, 14, 400, C.white); yy += 19; }); yy += 8; });
    y = yy - 2; lastH = hline(y);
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
    if (p.k === 'img') {
      out.push(`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="8" fill="#1B3D63"/>`);
    } else if (p.k === 'text') {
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
    if (p.k === 'img') {   // a picture (layout.images[src] = a loaded Image); without it a plain placeholder box is drawn
      const im = layout.images && layout.images[p.src];
      ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(p.x, p.y, p.w, p.h, 8); else ctx.rect(p.x, p.y, p.w, p.h); ctx.clip();
      ctx.fillStyle = '#1B3D63'; ctx.fillRect(p.x, p.y, p.w, p.h);
      if (im && im.width) { const k = Math.max(p.w / im.width, p.h / im.height), w = im.width * k, h = im.height * k; ctx.drawImage(im, p.x + (p.w - w) / 2, p.y + (p.h - h) / 2, w, h); }
      ctx.restore();
    } else if (p.k === 'text') {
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
