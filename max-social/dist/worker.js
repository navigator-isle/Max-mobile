// public/layout.js
var W = 380;
var MAX_H = 475;
var MIN_H = 380;
var BRAND = "All About Sea";
var C = { bg: "#0B2A4A", teal: "#5DCAA5", white: "#FFFFFF", muted: "#CECBF6", amber: "#EF9F27" };
var PAGES = ["sea", "gundam"];
var THEMES = {
  sea: { brand: BRAND, C, logo: null, crewLine: true },
  gundam: { brand: "Gundam Isle", C: { bg: "#12161F", teal: "#F5C518", white: "#FFFFFF", muted: "#B9C3D3", amber: "#E5484D" }, logo: "vfin", crewLine: false }
};
var themeOf = (c) => THEMES[c && c.page || "sea"] || THEMES.sea;
var TAGS = { keyfacts: "Key facts", checklist: "Checklist", timeline: "Timeline", didyouknow: "Did you know?", mythfact: "Myth or fact", keynumbers: "Key numbers", onboard: "On board", qa: "Seafarer Q&A", kitcard: "Featured kit" };
var TEMPLATES = Object.keys(TAGS);
var LOGO = [
  { d: "M512 302 L512 790", stroke: "#FFFFFF" },
  { d: "M400 400 L624 400", stroke: "#FFFFFF" },
  { d: "M290 590 Q300 790 512 790 Q724 790 734 590", stroke: "#FFFFFF" },
  { d: "M240 640 L290 580 L340 640", stroke: "#FFFFFF" },
  { d: "M684 640 L734 580 L784 640", stroke: "#FFFFFF" },
  { d: "M564 250 a52 52 0 1 0 -104 0 a52 52 0 1 0 104 0", stroke: "#5DCAA5" }
];
var VFIN = [
  { d: "M232 330 L512 700 L792 330", stroke: "#F5C518" },
  { d: "M412 560 L512 470 L612 560 L512 780 Z", stroke: "#FFFFFF" },
  { d: "M470 600 L554 600", stroke: "#E5484D" }
];
var isStr = (s) => typeof s === "string" && s.trim().length > 0;
var rrect = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
function buildLayout(content, measure2) {
  const errors = [];
  const warnings = [];
  const prims = [];
  const c = content || {};
  const d = c.data || {};
  const th = themeOf(c);
  const C2 = th.C;
  if (c.page != null && !PAGES.includes(c.page)) errors.push(`page must be one of: ${PAGES.join(", ")}`);
  const fit = (text, size, weight, max, what) => {
    if (!isStr(text)) {
      errors.push(`${what} is missing`);
      return;
    }
    const w = measure2(text, size, weight);
    if (w > max) errors.push(`${what} is too long (${Math.round(w)}px, limit ${max}px): "${text}"`);
  };
  const wrap = (text, size, weight, max, maxLines, what) => {
    if (!isStr(text)) {
      errors.push(`${what} is missing`);
      return [];
    }
    const lines = [];
    let cur = "";
    for (const w of String(text).trim().split(/\s+/)) {
      if (measure2(w, size, weight) > max) {
        errors.push(`${what}: the word "${w}" is too long for one line`);
        return [];
      }
      const t = cur ? cur + " " + w : w;
      if (measure2(t, size, weight) <= max) cur = t;
      else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) errors.push(`${what} is too long (${lines.length} lines, limit ${maxLines}): "${String(text).slice(0, 40)}\u2026"`);
    return lines;
  };
  const T = (x, y2, s, size, weight, color, anchor = "start") => prims.push({ k: "text", x, y: y2, s, size, weight, color, anchor });
  const P = (dd, o = {}) => prims.push({ k: "path", d: dd, ...o });
  const hline = (y2) => {
    P(`M24 ${y2} L356 ${y2}`, { stroke: "#FFFFFF", sw: 0.5, op: 0.25 });
    return prims.length - 1;
  };
  let lastH = -1;
  if (!TEMPLATES.includes(c.template)) {
    errors.push(`template must be one of: ${TEMPLATES.join(", ")}`);
    return { width: W, height: MIN_H, prims, errors, warnings, bg: C2.bg };
  }
  if (!isStr(c.source_line)) errors.push('source_line is missing (for example "Source: ILO, MLC 2006")');
  else fit(c.source_line, 12, 400, 270, "source_line");
  T(24, 34, TAGS[c.template], 13, 500, C2.teal);
  T(24, 66, c.title, 22, 500, C2.white);
  fit(c.title, 22, 500, 332, "title");
  let y = 86;
  if (c.template === "kitcard" && !(d && d.image)) {
    if (isStr(d.series)) {
      T(24, 88, d.series, 14, 400, C2.muted);
      fit(d.series, 14, 400, 332, "series");
      y = 102;
    } else errors.push("kitcard needs series (the anime it comes from)");
  }
  lastH = hline(y);
  if (c.template === "keyfacts") {
    if (!d.cols && !d.blocks && !d.list) errors.push("keyfacts needs cols, blocks or list");
    if (d.cols) {
      let maxSub = 0;
      for (const [k, x, mw] of [["a", 24, 152], ["b", 200, 156]]) {
        const col = d.cols[k];
        if (!col || !isStr(col.label) || !isStr(col.value)) {
          errors.push(`cols.${k} needs label and value`);
          continue;
        }
        T(x, y + 22, col.label, 13, 500, C2.teal);
        T(x, y + 46, col.value, 20, 500, C2.white);
        fit(col.value, 20, 500, mw, `cols.${k}.value`);
        const sub = col.sub || [];
        sub.forEach((s, i) => {
          T(x, y + 64 + 18 * i, s, 14, 400, C2.muted);
          fit(s, 14, 400, mw, `cols.${k}.sub[${i}]`);
        });
        maxSub = Math.max(maxSub, sub.length);
      }
      const last = maxSub ? y + 64 + 18 * (maxSub - 1) : y + 46;
      P(`M188 ${y + 12} L188 ${last}`, { stroke: "#FFFFFF", sw: 0.5, op: 0.25 });
      y = last + 12;
      lastH = hline(y);
    }
    for (const [bi, b] of (d.blocks || []).entries()) {
      if (!isStr(b.label) || !Array.isArray(b.lines) || !b.lines.length) {
        errors.push(`blocks[${bi}] needs label and lines`);
        continue;
      }
      T(24, y + 20, b.label, 13, 500, C2.teal);
      let ly = y + 40;
      b.lines.forEach((s, i) => {
        T(24, ly + 18 * i, s, 16, 500, C2.white);
        fit(s, 16, 500, 332, `blocks[${bi}].lines[${i}]`);
      });
      let last = ly + 18 * (b.lines.length - 1);
      const sub = b.sub || [];
      sub.forEach((s, i) => {
        T(24, last + 20 + 18 * i, s, 14, 400, C2.muted);
        fit(s, 14, 400, 332, `blocks[${bi}].sub[${i}]`);
      });
      if (sub.length) last = last + 20 + 18 * (sub.length - 1);
      y = last + 14;
      lastH = hline(y);
    }
    if (d.list) {
      const L = d.list;
      if (!isStr(L.label) || !Array.isArray(L.items) || !L.items.length) errors.push("list needs label and items");
      else {
        T(24, y + 20, L.label, 13, 500, C2.teal);
        const first = y + 40;
        L.items.forEach((s, i) => {
          T(24, first + 19 * i, String(i + 1), 14, 500, C2.amber);
          T(44, first + 19 * i, s, 16, 500, C2.white);
          fit(s, 16, 500, 312, `list.items[${i}]`);
        });
        y = first + 19 * (L.items.length - 1) + 14;
        lastH = hline(y);
      }
    }
  } else if (c.template === "checklist") {
    const items = d.items || [];
    if (items.length < 1 || items.length > 5) errors.push("checklist needs 1 to 5 items");
    let by = y + 20;
    let lastBase = by;
    items.forEach((it, i) => {
      if (!isStr(it.head)) {
        errors.push(`items[${i}].head is missing`);
        return;
      }
      P(rrect(24, by, 24, 24, 4), { stroke: C2.teal, sw: 2 });
      P(`M30 ${by + 12} L36 ${by + 18} L44 ${by + 7}`, { stroke: C2.teal, sw: 2.5, cap: "round", join: "round" });
      T(64, by + 18, it.head, 16, 500, C2.white);
      fit(it.head, 16, 500, 292, `items[${i}].head`);
      const sub = it.sub || [];
      sub.forEach((s, j) => {
        T(64, by + 40 + 18 * j, s, 14, 400, C2.muted);
        fit(s, 14, 400, 292, `items[${i}].sub[${j}]`);
      });
      lastBase = sub.length ? by + 40 + 18 * (sub.length - 1) : by + 18;
      by = lastBase + 24;
    });
    y = lastBase + 36;
    lastH = hline(y);
  } else if (c.template === "timeline") {
    const items = d.items || [];
    if (items.length < 3 || items.length > 6) errors.push("timeline needs 3 to 6 items");
    const y0 = y + 30;
    const n = items.length;
    if (n > 1) P(`M40 ${y0} L40 ${y0 + 58 * (n - 1)}`, { stroke: C2.teal, sw: 2 });
    let lastSub = false;
    items.forEach((it, i) => {
      const yi = y0 + 58 * i;
      const col = i === n - 1 ? C2.amber : C2.teal;
      P(`M47 ${yi} a7 7 0 1 0 -14 0 a7 7 0 1 0 14 0`, { fill: col });
      if (!isStr(it.year) || !isStr(it.head)) {
        errors.push(`items[${i}] needs year and head`);
        return;
      }
      T(64, yi + 5, it.year, 16, 500, col);
      fit(it.year, 16, 500, 50, `items[${i}].year`);
      T(120, yi, it.head, 16, 500, C2.white);
      fit(it.head, 16, 500, 236, `items[${i}].head`);
      lastSub = isStr(it.sub);
      if (lastSub) {
        T(120, yi + 18, it.sub, 14, 400, C2.muted);
        fit(it.sub, 14, 400, 236, `items[${i}].sub`);
      }
    });
    y = y0 + 58 * Math.max(n - 1, 0) + (lastSub ? 18 : 0) + 26;
    lastH = hline(y);
  } else if (c.template === "kitcard") {
    const specs = d.specs || [], hi = d.highlights || [], pic = d.image;
    const hasPic = pic !== void 0 && pic !== null;
    if (hasPic && !(isStr(pic) && /^\/images\/[a-z0-9-]{3,90}\.webp$/.test(pic))) errors.push("kitcard image must be a Hobby Isle picture path such as /images/rg-sazabi-md.webp");
    if (!hasPic && (specs.length < 3 || specs.length > 6)) errors.push("kitcard needs 3 to 6 specs");
    if (!hasPic && (hi.length < 1 || hi.length > 4)) errors.push("kitcard needs 1 to 4 highlights");
    if (hasPic) {
      prims.splice(lastH, 1);
      prims.push({ k: "img", src: pic, x: 30, y: y - 6, w: 320, h: 320 });
      T(190, y + 330, "Picture: AI illustration, not the actual kit or box", 10, 400, C2.muted, "middle");
      fit("Picture: AI illustration, not the actual kit or box", 10, 400, 322, "picture note");
      y = y + 340;
      lastH = hline(y);
    } else {
      specs.forEach((sp, i) => {
        if (!isStr(sp.label) || !isStr(sp.value)) {
          errors.push(`specs[${i}] needs label and value`);
          return;
        }
        const x = 24 + i % 3 * 112, yy = y + 22 + Math.floor(i / 3) * 48;
        T(x, yy, sp.label, 12, 500, C2.teal);
        fit(sp.label, 12, 500, 104, `specs[${i}].label`);
        T(x, yy + 22, sp.value, 16, 500, C2.white);
        fit(sp.value, 16, 500, 104, `specs[${i}].value`);
      });
      y = y + 22 + 48 * Math.ceil(Math.max(specs.length, 1) / 3) - 12;
      lastH = hline(y);
      T(24, y + 20, "Highlights", 13, 500, C2.teal);
      hi.forEach((h, i) => {
        P(`M30 ${y + 36 + 21 * i} a3 3 0 1 0 -6 0 a3 3 0 1 0 6 0`, { fill: C2.amber });
        T(38, y + 41 + 21 * i, h, 15, 500, C2.white);
        fit(h, 15, 500, 318, `highlights[${i}]`);
      });
      y = y + 41 + 21 * Math.max(hi.length - 1, 0) + 16;
      lastH = hline(y);
    }
  } else if (c.template === "didyouknow") {
    const rows = d.rows || [];
    if (rows.length < 3 || rows.length > 9) errors.push("didyouknow needs 3 to 9 rows");
    let yy = y + 34;
    const keyW = Math.max(0, ...rows.map((r) => isStr(r.key) ? measure2(r.key, 16, 500) : 0));
    const tx = Math.round(24 + keyW + 16);
    rows.forEach((r, i) => {
      if (!isStr(r.key) || !isStr(r.text)) {
        errors.push(`rows[${i}] needs key and text`);
        return;
      }
      T(24, yy, r.key, 16, 500, C2.teal);
      fit(r.key, 16, 500, 40, `rows[${i}].key`);
      T(tx, yy, r.text, 16, 500, C2.white);
      fit(r.text, 16, 500, 356 - tx, `rows[${i}].text`);
      const sub = isStr(r.sub) ? wrap(r.sub, 13, 400, 356 - tx, 2, `rows[${i}].sub`) : [];
      sub.forEach((ln, k) => T(tx, yy + 17 + 15 * k, ln, 13, 400, C2.muted));
      yy += sub.length ? 17 + 15 * sub.length + 12 : 38;
    });
    y = yy - 14;
    lastH = hline(y);
  } else if (c.template === "mythfact") {
    const myth = wrap(d.myth, 17, 500, 332, 3, "myth"), fact = wrap(d.fact, 15, 500, 332, 6, "fact"), pts = Array.isArray(d.points) ? d.points : [];
    if (pts.length > 3) errors.push("mythfact allows up to 3 points");
    let yy = y + 28;
    T(24, yy, "MYTH", 12, 500, C2.amber);
    yy += 20;
    myth.forEach((ln) => {
      T(24, yy, ln, 17, 500, C2.white);
      yy += 22;
    });
    yy += 4;
    lastH = hline(yy);
    yy += 26;
    T(24, yy, "FACT", 12, 500, C2.teal);
    yy += 20;
    fact.forEach((ln) => {
      T(24, yy, ln, 15, 500, C2.white);
      yy += 20;
    });
    pts.slice(0, 3).forEach((pt, i) => {
      const ls = wrap(pt, 14, 400, 318, 2, `points[${i}]`);
      yy += 6;
      P(`M30 ${yy - 4} a3 3 0 1 0 -6 0 a3 3 0 1 0 6 0`, { fill: C2.amber });
      ls.forEach((ln) => {
        T(38, yy, ln, 14, 400, C2.muted);
        yy += 18;
      });
    });
    y = yy + 4;
    lastH = hline(y);
  } else if (c.template === "keynumbers") {
    const items = d.items || [];
    if (items.length < 3 || items.length > 6) errors.push("keynumbers needs 3 to 6 items");
    let yy = y + 20;
    for (let r = 0; r < Math.ceil(items.length / 2); r++) {
      const row = items.slice(r * 2, r * 2 + 2), subs = row.map((it, k) => it && isStr(it.sub) ? wrap(it.sub, 12, 400, 156, 3, `items[${r * 2 + k}].sub`) : []);
      row.forEach((it, k) => {
        const x = 24 + k * 176, idx = r * 2 + k;
        if (!it || !isStr(it.value) || !isStr(it.label)) {
          errors.push(`items[${idx}] needs value and label`);
          return;
        }
        T(x, yy + 30, it.value, 30, 500, C2.teal);
        fit(it.value, 30, 500, 156, `items[${idx}].value`);
        T(x, yy + 50, it.label, 14, 500, C2.white);
        fit(it.label, 14, 500, 156, `items[${idx}].label`);
        subs[k].forEach((ln, m) => T(x, yy + 66 + 14 * m, ln, 12, 400, C2.muted));
      });
      yy += 68 + 14 * Math.max(0, ...subs.map((a) => a.length)) + 14;
    }
    y = yy - 6;
    lastH = hline(y);
  } else if (c.template === "onboard") {
    const items = d.items || [];
    if (items.length < 2 || items.length > 4) errors.push("onboard needs 2 to 4 items");
    let yy = y + 30;
    items.forEach((it, i) => {
      if (!it || !isStr(it.head) || !isStr(it.text)) {
        errors.push(`items[${i}] needs head and text`);
        return;
      }
      P(`M31 ${yy - 5} a4 4 0 1 0 -8 0 a4 4 0 1 0 8 0`, { fill: C2.amber });
      T(38, yy, it.head, 16, 500, C2.white);
      fit(it.head, 16, 500, 318, `items[${i}].head`);
      wrap(it.text, 14, 400, 332, 3, `items[${i}].text`).forEach((ln, k) => T(24, yy + 20 + 18 * k, ln, 14, 400, C2.muted));
      yy += 20 + 18 * Math.max(1, wrap(it.text, 14, 400, 332, 9, "x").length) + 16;
    });
    y = yy - 8;
    lastH = hline(y);
  } else if (c.template === "qa") {
    const q = wrap(d.question, 18, 500, 318, 3, "question"), ans = Array.isArray(d.answer) ? d.answer : [];
    if (ans.length < 1 || ans.length > 3) errors.push("qa needs 1 to 3 answer paragraphs");
    let yy = y + 30;
    T(24, yy, "Q", 18, 500, C2.amber);
    q.forEach((ln) => {
      T(46, yy, ln, 18, 500, C2.white);
      yy += 23;
    });
    yy += 0;
    lastH = hline(yy);
    yy += 24;
    ans.forEach((a, i) => {
      const ls = wrap(a, 14, 400, 332, 5, `answer[${i}]`);
      ls.forEach((ln) => {
        T(24, yy, ln, 14, 400, C2.white);
        yy += 19;
      });
      yy += 8;
    });
    y = yy - 2;
    lastH = hline(y);
  }
  let fy = y;
  if (fy + 42 < MIN_H) {
    fy = MIN_H - 42;
    if (lastH >= 0) prims[lastH].d = `M24 ${fy} L356 ${fy}`;
  }
  T(24, fy + 18, c.source_line || "", 12, 400, C2.white);
  T(24, fy + 34, th.brand, 13, 500, C2.teal);
  for (const p of th.logo === "vfin" ? VFIN : LOGO) P(p.d, { stroke: p.stroke, sw: 44, cap: "round", join: "round", tr: { x: 319, y: fy + 2, s: 0.045 } });
  const height = fy + 42;
  if (height > MAX_H) errors.push(`post is too tall for Facebook feed without cropping (${height} > ${MAX_H}); shorten it`);
  const caption = c.caption;
  if (!isStr(caption)) errors.push("caption is missing");
  else {
    if (caption.length > 1500) errors.push("caption is longer than 1500 characters");
    if (/navigator-isle\.github\.io/i.test(caption)) errors.push("caption must not use navigator-isle.github.io");
    if (th.crewLine && !/share with your crew/i.test(caption)) warnings.push('caption has no "Share with your crew" line');
    if (/play\.google\.com\/apps\/internaltest/i.test(caption)) errors.push("caption uses an internal test link; use the public Play Store link");
    if (c.page === "gundam" && !/https:\/\/(www\.)?hobbyisle\.com\/\S*/i.test(caption)) errors.push("caption must end with the link to the Hobby Isle page (https://hobbyisle.com/...)");
  }
  return { width: W, height, prims, errors, warnings, bg: C2.bg };
}
function tableMeasure(WIDTHS2) {
  return (text, size, weight) => {
    const t = WIDTHS2[weight >= 500 ? 500 : 400];
    let w = 0;
    for (const ch of String(text)) w += t[ch.codePointAt(0)] ?? 600;
    return w * size / 1e3 * 1.01;
  };
}
function numberTokens(content) {
  const texts = [content.title];
  const d = content.data || {};
  const walk = (v, k) => {
    if (k === "key" && typeof v === "string" && /^\d$/.test(v.trim())) return;
    if (typeof v === "string") texts.push(v);
    else if (Array.isArray(v)) v.forEach((x) => walk(x));
    else if (v && typeof v === "object") Object.entries(v).forEach(([kk, x]) => walk(x, kk));
  };
  walk(d);
  const set = /* @__PURE__ */ new Set();
  for (const t of texts) for (const m of String(t || "").matchAll(/\d+(?:[.,]\d+)*%?/g)) set.add(m[0]);
  return [...set];
}

// public/widths.js
var WIDTHS = { "400": { "32": 281, "33": 288, "34": 466, "35": 633, "36": 642, "37": 982, "38": 644, "39": 300, "40": 365, "41": 365, "42": 501, "43": 662, "44": 288, "45": 460, "46": 288, "47": 360, "48": 631, "49": 407, "50": 610, "51": 618, "52": 646, "53": 593, "54": 620, "55": 566, "56": 619, "57": 620, "58": 288, "59": 302, "60": 662, "61": 662, "62": 662, "63": 511, "64": 966, "65": 690, "66": 654, "67": 730, "68": 722, "69": 601, "70": 590, "71": 746, "72": 743, "73": 269, "74": 571, "75": 672, "76": 565, "77": 903, "78": 753, "79": 765, "80": 639, "81": 765, "82": 644, "83": 642, "84": 646, "85": 744, "86": 690, "87": 985, "88": 682, "89": 679, "90": 629, "91": 365, "92": 360, "93": 365, "94": 471, "95": 456, "96": 323, "97": 562, "98": 612, "99": 571, "100": 612, "101": 583, "102": 370, "103": 613, "104": 591, "105": 242, "106": 242, "107": 549, "108": 242, "109": 876, "110": 591, "111": 600, "112": 612, "113": 612, "114": 376, "115": 528, "116": 327, "117": 591, "118": 562, "119": 818, "120": 546, "121": 562, "122": 552, "123": 426, "124": 333, "125": 426, "126": 662, "176": 456, "177": 662, "178": 442, "179": 446, "183": 288, "215": 662, "233": 583, "8211": 500, "8212": 1e3, "8216": 261, "8217": 261, "8220": 440, "8221": 440, "8226": 563, "8230": 864, "8594": 954, "8804": 662, "8805": 662 }, "500": { "32": 267, "33": 304, "34": 494, "35": 639, "36": 646, "37": 993, "38": 653, "39": 313, "40": 369, "41": 369, "42": 521, "43": 667, "44": 303, "45": 462, "46": 303, "47": 370, "48": 646, "49": 415, "50": 616, "51": 627, "52": 656, "53": 603, "54": 630, "55": 571, "56": 629, "57": 630, "58": 303, "59": 315, "60": 667, "61": 667, "62": 667, "63": 527, "64": 982, "65": 709, "66": 657, "67": 733, "68": 722, "69": 603, "70": 589, "71": 748, "72": 745, "73": 272, "74": 575, "75": 688, "76": 565, "77": 913, "78": 756, "79": 767, "80": 642, "81": 769, "82": 648, "83": 646, "84": 653, "85": 740, "86": 709, "87": 1003, "88": 701, "89": 696, "90": 641, "91": 369, "92": 370, "93": 369, "94": 477, "95": 463, "96": 337, "97": 568, "98": 618, "99": 577, "100": 618, "101": 587, "102": 379, "103": 620, "104": 602, "105": 252, "106": 252, "107": 559, "108": 252, "109": 888, "110": 602, "111": 604, "112": 618, "113": 618, "114": 387, "115": 539, "116": 340, "117": 602, "118": 575, "119": 829, "120": 557, "121": 575, "122": 559, "123": 440, "124": 346, "125": 440, "126": 667, "176": 457, "177": 667, "178": 448, "179": 455, "183": 303, "215": 667, "233": 587, "8211": 500, "8212": 1e3, "8216": 277, "8217": 277, "8220": 474, "8221": 471, "8226": 533, "8230": 910, "8594": 954, "8804": 667, "8805": 667 } };

// src/index.js
var measure = tableMeasure(WIDTHS);
var J = (o, status2 = 200) => new Response(JSON.stringify(o), { status: status2, headers: { "content-type": "application/json" } });
var now = () => Math.floor(Date.now() / 1e3);
var MAX_SOCIAL_VERSION = "max-social-2026-12-17a";
var MAX_PAGE_BYTES = 45e4;
var MIN_LEAD = 11 * 60;
var SLOT_WEEKDAY = { keyfacts: 1, checklist: 3, timeline: 5, didyouknow: 5 };
var GUNDAM_PAGE_ID = "101056871517232";
function pageCfg(env, page = "sea") {
  if (page === "gundam") return { key: "gundam", name: "Gundam Isle", id: env.FB_PAGE_ID_GUNDAM || GUNDAM_PAGE_ID, token: env.FB_PAGE_TOKEN_GUNDAM, tokenName: "FB_PAGE_TOKEN_GUNDAM", days: [2, 4, 6], primaries: ["hobbyisle.com", ...GUNDAM_TRUSTED], minHosts: 1, maxBytes: 3e6, mustLink: "hobbyisle.com" };
  return { key: "sea", name: "All About Sea", id: env.FB_PAGE_ID, token: env.FB_PAGE_TOKEN, tokenName: "FB_PAGE_TOKEN", days: [1, 3, 5], primaries: primaries(env), minHosts: 2, maxBytes: MAX_PAGE_BYTES };
}
var pageOfContent = (c) => c && c.page || "sea";
var schemaOk = false;
async function ensureSchema(env) {
  if (schemaOk) return;
  try {
    await env.DB.prepare(`ALTER TABLE posts ADD COLUMN page TEXT NOT NULL DEFAULT 'sea'`).run();
  } catch (e) {
    if (!/duplicate column/i.test(String(e.message || e))) throw e;
  }
  schemaOk = true;
}
var apiBase = (env) => `${env.FB_API_BASE || "https://graph.facebook.com"}/${env.FB_API_VERSION || "v21.0"}`;
var hostOf = (u) => {
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};
var regHost = (h) => h.split(".").slice(-2).join(".");
var primaries = (env) => (env.PRIMARY_DOMAINS || "").split(",").map((s) => s.trim()).filter(Boolean);
function authed(req, env) {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!env.ADMIN_TOKEN || t.length !== env.ADMIN_TOKEN.length) return false;
  let d = 0;
  for (let i = 0; i < t.length; i++) d |= t.charCodeAt(i) ^ env.ADMIN_TOKEN.charCodeAt(i);
  return d === 0;
}
var GUNDAM_TRUSTED = ["bandai-hobby.net", "gundam.info", "bandai.co.jp", "p-bandai.jp", "bandainamco.co.jp", "gundam-official.com", "scalemates.com", "game.watch.impress.co.jp", "hobby.dengeki.com", "hobbylink.tv"];
function validateContent(env, c) {
  const errors = [];
  if (!c || typeof c !== "object") return ["body must be a JSON object"];
  if (!TEMPLATES.includes(c.template)) errors.push(`template must be one of ${TEMPLATES.join(", ")}`);
  if (c.page != null && !PAGES.includes(c.page)) {
    errors.push(`page must be one of ${PAGES.join(", ")}`);
    return errors;
  }
  const pg = pageCfg(env, pageOfContent(c));
  const isPrim = (h) => pg.primaries.some((p) => h === p || h.endsWith("." + p));
  for (const k of ["title", "source_line", "caption"]) if (typeof c[k] !== "string" || !c[k].trim()) errors.push(`${k} is required`);
  if (typeof c.caption === "string") {
    if (c.caption.length > 1500) errors.push("caption is longer than 1500 characters");
    if (/navigator-isle\.github\.io/i.test(c.caption)) errors.push("caption must not contain navigator-isle.github.io");
    if (/play\.google\.com\/apps\/internaltest/i.test(c.caption)) errors.push("caption must not contain the Play internal-test link");
    if (pg.mustLink && !c.caption.toLowerCase().includes(pg.mustLink)) errors.push(`caption must link to ${pg.mustLink}`);
  }
  if (!errors.length) {
    const lay = buildLayout(c, measure);
    errors.push(...lay.errors);
  }
  if (!Array.isArray(c.facts) || !c.facts.length) {
    errors.push("facts[] is required");
    return errors;
  }
  const covered = [];
  c.facts.forEach((f, i) => {
    const n = `fact ${i + 1}`;
    if (!f || typeof f.text !== "string" || !f.text.trim()) errors.push(`${n}: text is required`);
    if (!Array.isArray(f?.must_appear) || !f.must_appear.length) errors.push(`${n}: must_appear[] is required`);
    else covered.push(...f.must_appear.map(String));
    const hosts = /* @__PURE__ */ new Set();
    let prim = false;
    for (const u of f?.sources || []) {
      const h = hostOf(u);
      if (!h || !/^https?:/i.test(u)) {
        errors.push(`${n}: bad source URL ${u}`);
        continue;
      }
      hosts.add(regHost(h));
      if (isPrim(h)) prim = true;
    }
    if (hosts.size < pg.minHosts) errors.push(`${n}: needs sources from at least ${pg.minHosts} different websites`);
    if (!prim) errors.push(`${n}: needs at least 1 primary source (${pg.primaries.join(", ")})`);
  });
  return errors;
}
function uncoveredNumbers(c) {
  const cov = (c.facts || []).flatMap((f) => (f.must_appear || []).map(String));
  return numberTokens(c).filter((t) => !cov.some((m) => m.includes(t)));
}
var ENT = { nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", ndash: "-", mdash: "-", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"' };
function norm(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n ? String.fromCodePoint(n) : " ";
    }
    return ENT[e.toLowerCase()] ?? " ";
  }).replace(/[   ]/g, " ").replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").toLowerCase().trim();
}
async function readCapped(res, cap = MAX_PAGE_BYTES) {
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let out = "", n = 0;
  while (n < cap) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    out += dec.decode(value, { stream: true });
  }
  try {
    await reader.cancel();
  } catch {
  }
  return out;
}
async function processNextCheck(env) {
  const row = await env.DB.prepare(`SELECT * FROM source_checks WHERE state='todo' ORDER BY id LIMIT 1`).first();
  if (!row) return null;
  const post = await env.DB.prepare(`SELECT content,status FROM posts WHERE id=?`).bind(row.post_id).first();
  if (!post || post.status !== "verifying") {
    await env.DB.prepare(`UPDATE source_checks SET state='fail', note='post no longer verifying' WHERE id=?`).bind(row.id).run();
    return row.id;
  }
  const pc = JSON.parse(post.content), fact = pc.facts[row.fact_idx], cap = pageCfg(env, pageOfContent(pc)).maxBytes;
  let state = "fail", note = "", matched = 0;
  try {
    const res = await fetch(row.url, { headers: { "user-agent": "Mozilla/5.0 (compatible; MaxSocialVerifier/1.0)", accept: "text/html" }, redirect: "follow" });
    const ct = res.headers.get("content-type") || "";
    if (!res.ok) note = `HTTP ${res.status}`;
    else if (!/text\/html|text\/plain|xml/i.test(ct)) note = `not readable (${ct || "unknown type"}); check by hand`;
    else {
      let html = await readCapped(res, cap);
      html = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ");
      const text = norm(html);
      const missing = [];
      for (const m of fact.must_appear) {
        if (text.includes(norm(String(m)))) matched++;
        else missing.push(m);
      }
      if (!missing.length) state = "ok";
      else note = `not found on page: ${missing.join(" | ")}`;
    }
  } catch (e) {
    note = `fetch failed: ${String(e.message || e).slice(0, 80)}`;
  }
  await env.DB.prepare(`UPDATE source_checks SET state=?, note=?, matched=? WHERE id=?`).bind(state, note, matched, row.id).run();
  const left = await env.DB.prepare(`SELECT COUNT(*) n FROM source_checks WHERE post_id=? AND state='todo'`).bind(row.post_id).first();
  if (!left.n) await finalize(env, row.post_id);
  return row.id;
}
async function finalize(env, postId) {
  const post = await env.DB.prepare(`SELECT content FROM posts WHERE id=?`).bind(postId).first();
  const c = JSON.parse(post.content);
  const pg = pageCfg(env, pageOfContent(c));
  const { results: checks } = await env.DB.prepare(`SELECT * FROM source_checks WHERE post_id=?`).bind(postId).all();
  const reasons = [];
  c.facts.forEach((f, i) => {
    const ok = checks.filter((k) => k.fact_idx === i && k.state === "ok");
    const hosts = new Set(ok.map((k) => regHost(k.host)));
    if (hosts.size < pg.minHosts) reasons.push(`Fact ${i + 1} ("${f.text.slice(0, 60)}"): only ${hosts.size} of the sources confirmed it. ${checks.filter((k) => k.fact_idx === i && k.state === "fail").map((k) => `${k.host}: ${k.note}`).join("; ")}`);
    else if (!ok.some((k) => k.primary_src)) reasons.push(`Fact ${i + 1}: no primary source confirmed it`);
  });
  const un = uncoveredNumbers(c);
  if (un.length) reasons.push(`Numbers in the post not covered by any checked fact: ${un.join(", ")}`);
  await env.DB.prepare(`UPDATE posts SET status=?, hold_reasons=?, updated_at=? WHERE id=?`).bind(reasons.length ? "held" : "pending", JSON.stringify(reasons), now(), postId).run();
}
async function nextSlot(env, template, from = now(), page = "sea") {
  const pg = pageCfg(env, page);
  const days = pg.days || [SLOT_WEEKDAY[template] ?? 1];
  const hourUtc = ((parseInt(env.POST_HOUR_PH || "20", 10) - 8) % 24 + 24) % 24;
  await ensureSchema(env);
  const { results } = await env.DB.prepare(`SELECT slot_utc FROM posts WHERE status='scheduled' AND page=?`).bind(page).all();
  const taken = new Set(results.map((r) => r.slot_utc));
  const d = new Date(from * 1e3);
  d.setUTCHours(hourUtc, 0, 0, 0);
  for (let i = 0; i < 70; i++) {
    const t = Math.floor(d.getTime() / 1e3);
    if (days.includes(d.getUTCDay()) && t > from + MIN_LEAD + 240 && !taken.has(t)) return t;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  throw new Error("no free slot in the next 10 weeks");
}
async function fb(env, path, form, method = "POST", token = env.FB_PAGE_TOKEN) {
  const url = `${apiBase(env)}${path}`;
  const res = method === "POST" ? await fetch(url, { method, body: form }) : await fetch(`${url}${url.includes("?") ? "&" : "?"}access_token=${encodeURIComponent(token)}`);
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(j.error ? `${j.error.message} (code ${j.error.code})` : `HTTP ${res.status}`);
  return j;
}
async function fbSchedule(env, png, caption, slot, page = "sea") {
  const pg = pageCfg(env, page);
  if (!pg.token) throw new Error(`${pg.name} has no Page token yet (Cloudflare secret ${pg.tokenName})`);
  const f1 = new FormData();
  f1.set("access_token", pg.token);
  f1.set("published", "false");
  f1.set("temporary", "true");
  f1.set("source", new Blob([png], { type: "image/png" }), "post.png");
  const ph = await fb(env, `/${pg.id}/photos`, f1);
  const f2 = new FormData();
  f2.set("access_token", pg.token);
  f2.set("message", caption);
  f2.set("attached_media[0]", JSON.stringify({ media_fbid: ph.id }));
  f2.set("published", "false");
  f2.set("unpublished_content_type", "SCHEDULED");
  f2.set("scheduled_publish_time", String(slot));
  const feed = await fb(env, `/${pg.id}/feed`, f2);
  return feed.id;
}
var setProblem = (env, key, item, fix) => env.DB.prepare(`INSERT INTO problems(key,item,fix,since) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET item=excluded.item, fix=excluded.fix`).bind(key, item, fix, now()).run();
var clearProblem = (env, key) => env.DB.prepare(`DELETE FROM problems WHERE key=?`).bind(key).run();
var kvGet = async (env, k) => (await env.DB.prepare(`SELECT v FROM kv WHERE k=?`).bind(k).first())?.v ?? null;
var kvSet = (env, k, v) => env.DB.prepare(`INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(k, String(v)).run();
async function healthChecks(env) {
  await ensureSchema(env);
  for (const page of PAGES) {
    const pg = pageCfg(env, page), key = page === "sea" ? "fb_token" : `fb_token_${page}`;
    if (!pg.token) {
      if (page === "sea") await setProblem(env, key, "Facebook Page token is missing", "Save the Page token as the secret FB_PAGE_TOKEN");
      else await clearProblem(env, key);
      continue;
    }
    try {
      await fb(env, `/me?fields=id`, null, "GET", pg.token);
      await clearProblem(env, key);
    } catch (e) {
      await setProblem(env, key, `${pg.name}: Facebook Page token is not working: ${String(e.message).slice(0, 120)}`, `Make a new long-lived Page token (Graph API Explorer -> Access Token Tool -> Extend -> ${pg.id}?fields=access_token) and save it as the secret ${pg.tokenName}`);
    }
  }
  const { results } = await env.DB.prepare(`SELECT id,fb_post_id,slot_utc,page FROM posts WHERE status='scheduled' AND slot_utc < ?`).bind(now() - 20 * 60).all();
  for (const p of results) {
    try {
      const r = await fb(env, `/${p.fb_post_id}?fields=is_published`, null, "GET", pageCfg(env, p.page || "sea").token);
      if (r.is_published) await env.DB.prepare(`UPDATE posts SET status='posted', updated_at=? WHERE id=?`).bind(now(), p.id).run();
      else await setProblem(env, `late_${p.id}`, `Post #${p.id} was due but Facebook says it is not published`, "Open Meta Business Suite -> Planner and publish it by hand; check the Page token.");
    } catch (e) {
      if (/does not exist/i.test(String(e.message))) {
        await env.DB.prepare(`UPDATE posts SET status='removed', error=?, updated_at=? WHERE id=?`).bind("not on Facebook (deleted in Planner?)", now(), p.id).run();
        await clearProblem(env, `late_${p.id}`);
      } else await setProblem(env, `late_${p.id}`, `Could not check post #${p.id}: ${String(e.message).slice(0, 100)}`, "Check the Page token and Meta Business Suite -> Planner.");
    }
  }
  for (const page of PAGES) {
    const pg = pageCfg(env, page), sfx = page === "sea" ? "" : `_${page}`;
    if (!pg.token && page !== "sea") continue;
    const st = await env.DB.prepare(`SELECT COUNT(*) n FROM posts WHERE status IN ('scheduled','pending') AND page=?`).bind(page).first();
    if (st.n < 3) {
      let since = await kvGet(env, "low_since" + sfx);
      if (!since) {
        since = now();
        await kvSet(env, "low_since" + sfx, since);
      }
      if (now() - Number(since) > 3 * 86400) await setProblem(env, "low_stock" + sfx, `${pg.name}: fewer than 3 posts are ready, for more than 3 days`, "Ask Max to prepare the next batch, then approve it on the review page.");
    } else {
      await env.DB.prepare(`DELETE FROM kv WHERE k=?`).bind("low_since" + sfx).run();
      await clearProblem(env, "low_stock" + sfx);
    }
  }
}
async function status(env) {
  await ensureSchema(env);
  const { results: probs } = await env.DB.prepare(`SELECT key,item,fix FROM problems ORDER BY since`).all();
  const { results: cnt } = await env.DB.prepare(`SELECT status, COUNT(*) n FROM posts GROUP BY status`).all();
  const counts = Object.fromEntries(cnt.map((r) => [r.status, r.n]));
  const { results: byPage } = await env.DB.prepare(`SELECT page, status, COUNT(*) n FROM posts GROUP BY page, status`).all();
  const pages = {};
  for (const r of byPage) (pages[r.page || "sea"] ||= {})[r.status] = r.n;
  const { results: nxt } = await env.DB.prepare(`SELECT id,title,slot_utc,page FROM posts WHERE status='scheduled' AND slot_utc>? ORDER BY slot_utc LIMIT 5`).bind(now()).all();
  const warnings = [];
  const tick = Number(await kvGet(env, "last_tick") || 0);
  if (!tick || now() - tick > 30 * 60) warnings.push("Worker cron has not run in the last 30 minutes");
  if ((counts.pending || 0) + (counts.held || 0) > 0) warnings.push(`${(counts.pending || 0) + (counts.held || 0)} post(s) waiting for your approval`);
  if ((counts.scheduled || 0) + (counts.pending || 0) < 3) warnings.push("Fewer than 3 posts ready");
  return { ok: probs.length === 0, version: MAX_SOCIAL_VERSION, problems: probs.map(({ item, fix }) => ({ item, fix })), warnings, counts, pages, gundam_token: !!env.FB_PAGE_TOKEN_GUNDAM, next_posts: nxt.map((r) => ({ id: r.id, page: r.page || "sea", title: r.title, when_utc: new Date(r.slot_utc * 1e3).toISOString() })) };
}
async function handle(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const m = req.method;
  if (!authed(req, env)) return J({ error: "unauthorized" }, 401);
  await ensureSchema(env);
  if (path === "/api/status" && m === "GET") return J(await status(env));
  if (path === "/api/kitimg" && m === "GET") {
    const p = url.searchParams.get("path") || "";
    if (!/^\/images\/[a-z0-9-]{3,90}\.webp$/.test(p)) return J({ error: "not a Hobby Isle picture path" }, 400);
    const r = await fetch("https://hobbyisle.com" + p, { headers: { "User-Agent": "Mozilla/5.0 (compatible; MaxSocial)" }, cf: { cacheTtl: 86400 } });
    if (!r.ok) return J({ error: "picture not found (" + r.status + ")" }, 404);
    return new Response(r.body, { status: 200, headers: { "content-type": "image/webp", "cache-control": "private, max-age=86400" } });
  }
  if (path === "/api/posts" && m === "GET") {
    const pf = url.searchParams.get("page");
    const { results } = pf ? await env.DB.prepare(`SELECT id,page,status,template,title,slot_utc,created_at FROM posts WHERE page=? ORDER BY id DESC LIMIT 60`).bind(pf).all() : await env.DB.prepare(`SELECT id,page,status,template,title,slot_utc,created_at FROM posts ORDER BY id DESC LIMIT 60`).all();
    return J({ posts: results });
  }
  if (path === "/api/posts" && m === "POST") {
    let c;
    try {
      c = await req.json();
    } catch {
      return J({ error: "invalid JSON" }, 400);
    }
    const errors = validateContent(env, c);
    if (errors.length) return J({ ok: false, errors }, 400);
    const t = now();
    const r = await env.DB.prepare(`INSERT INTO posts(status,page,template,title,caption,content,created_at,updated_at) VALUES('verifying',?,?,?,?,?,?,?)`).bind(pageOfContent(c), c.template, c.title, c.caption, JSON.stringify(c), t, t).run();
    const id = r.meta.last_row_id;
    const stmts = [];
    const pg = pageCfg(env, pageOfContent(c)), isPrim = (h) => pg.primaries.some((p) => h === p || h.endsWith("." + p));
    c.facts.forEach((f, i) => f.sources.forEach((u) => {
      const h = hostOf(u);
      stmts.push(env.DB.prepare(`INSERT INTO source_checks(post_id,fact_idx,url,host,primary_src,state) VALUES(?,?,?,?,?,'todo')`).bind(id, i, u, h, isPrim(h) ? 1 : 0));
    }));
    await env.DB.batch(stmts);
    return J({ ok: true, id, checks_queued: stmts.length });
  }
  if (path === "/api/verify-next" && m === "POST") return J({ processed: await processNextCheck(env) });
  const mm = path.match(/^\/api\/posts\/(\d+)(?:\/(approve|skip))?$/);
  if (mm) {
    const id = Number(mm[1]);
    const post = await env.DB.prepare(`SELECT id,page,status,template,title,caption,content,hold_reasons,slot_utc,fb_post_id,error FROM posts WHERE id=?`).bind(id).first();
    if (!post) return J({ error: "not found" }, 404);
    if (!mm[2] && m === "GET") {
      const { results: checks } = await env.DB.prepare(`SELECT fact_idx,url,host,primary_src,state,note FROM source_checks WHERE post_id=?`).bind(id).all();
      return J({ ...post, content: JSON.parse(post.content), hold_reasons: JSON.parse(post.hold_reasons || "[]"), checks });
    }
    if (mm[2] === "skip" && m === "POST") {
      if (post.status === "posted") return J({ error: "already posted" }, 409);
      await env.DB.prepare(`UPDATE posts SET status='skipped', updated_at=? WHERE id=?`).bind(now(), id).run();
      await clearProblem(env, `late_${id}`);
      return J({ ok: true, note: post.status === "scheduled" ? "Marked skipped here. It is already on Facebook: delete it in Meta Business Suite -> Planner." : void 0 });
    }
    if (mm[2] === "approve" && m === "POST") {
      if (post.status === "verifying") return J({ error: "still verifying sources" }, 409);
      if (!["pending", "held"].includes(post.status)) return J({ error: `status is ${post.status}` }, 409);
      const form = await req.formData();
      if (post.status === "held" && form.get("override") !== "true") return J({ error: 'held: verification failed. Use "approve anyway" to override.', hold_reasons: JSON.parse(post.hold_reasons || "[]") }, 409);
      const img = form.get("image");
      if (!img || typeof img === "string") return J({ error: "image (PNG) is required" }, 400);
      const png = new Uint8Array(await img.arrayBuffer());
      const magic = [137, 80, 78, 71].every((b, i) => png[i] === b);
      const wpx = magic ? new DataView(png.buffer).getUint32(16) : 0;
      if (!magic || wpx !== 1080 || png.length > 4e6) return J({ error: "image must be a PNG, 1080 px wide, under 4 MB" }, 400);
      let caption = post.caption;
      const edited = form.get("caption");
      if (typeof edited === "string" && edited.trim()) {
        const c2 = { ...JSON.parse(post.content), caption: edited };
        const errs = validateContent(env, c2).filter((e) => e.startsWith("caption"));
        if (errs.length) return J({ error: errs.join("; ") }, 400);
        caption = edited;
      }
      const test = Number(form.get("test_in_minutes") || 0);
      let slot;
      const page = post.page || "sea";
      if (!pageCfg(env, page).token) return J({ error: `${pageCfg(env, page).name} has no Page token yet: save it in Cloudflare as the secret ${pageCfg(env, page).tokenName}` }, 409);
      try {
        slot = test ? now() + Math.max(test, 11) * 60 : await nextSlot(env, post.template, now(), page);
      } catch (e) {
        return J({ error: e.message }, 409);
      }
      try {
        const fbId = await fbSchedule(env, png, caption, slot, page);
        await env.DB.prepare(`UPDATE posts SET status='scheduled', caption=?, slot_utc=?, fb_post_id=?, error=NULL, updated_at=? WHERE id=?`).bind(caption, slot, fbId, now(), id).run();
        return J({ ok: true, scheduled_utc: new Date(slot * 1e3).toISOString(), fb_post_id: fbId });
      } catch (e) {
        await env.DB.prepare(`UPDATE posts SET error=?, updated_at=? WHERE id=?`).bind(String(e.message).slice(0, 300), now(), id).run();
        return J({ ok: false, error: `Facebook refused the post: ${e.message}` }, 502);
      }
    }
  }
  return J({ error: "not found" }, 404);
}
var index_default = {
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    if (!p.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      return await handle(req, env);
    } catch (e) {
      return J({ error: "server error", detail: String(e.message || e).slice(0, 200) }, 500);
    }
  },
  async scheduled(event, env) {
    await kvSet(env, "last_tick", now());
    await processNextCheck(env);
    const d = new Date(event.scheduledTime);
    if (d.getUTCMinutes() < 3 && d.getUTCHours() % 6 === 0) await healthChecks(env);
  }
};
export {
  GUNDAM_TRUSTED,
  MAX_SOCIAL_VERSION,
  index_default as default,
  fbSchedule,
  healthChecks,
  nextSlot,
  pageCfg,
  processNextCheck,
  validateContent
};
