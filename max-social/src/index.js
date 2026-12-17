import { buildLayout, tableMeasure, numberTokens, TEMPLATES, PAGES } from '../public/layout.js';
import { WIDTHS } from '../public/widths.js';

const measure = tableMeasure(WIDTHS);
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const now = () => Math.floor(Date.now() / 1000);
export const MAX_SOCIAL_VERSION = 'max-social-2026-12-17a';
const MAX_PAGE_BYTES = 450_000;
const MIN_LEAD = 11 * 60; // Facebook minimum for scheduled posts is 10 min
const SLOT_WEEKDAY = { keyfacts: 1, checklist: 3, timeline: 5, didyouknow: 5 }; // UTC weekday; 20:00 PH = 12:00 UTC
// 9 Dec 2026 (Mark): second Facebook page "Gundam Isle" (Hobby Isle's Gundam posts only), Tue/Thu/Sat 8 pm Manila.
// Each post belongs to one page; every page has its own Page ID, token, days and source rules.
const GUNDAM_PAGE_ID = '101056871517232';
export function pageCfg(env, page = 'sea') {
  if (page === 'gundam') return { key: 'gundam', name: 'Gundam Isle', id: env.FB_PAGE_ID_GUNDAM || GUNDAM_PAGE_ID, token: env.FB_PAGE_TOKEN_GUNDAM, tokenName: 'FB_PAGE_TOKEN_GUNDAM', days: [2, 4, 6], primaries: ['hobbyisle.com', ...GUNDAM_TRUSTED], minHosts: 1, maxBytes: 3_000_000, mustLink: 'hobbyisle.com' };
  // 11 Dec 2026 (Mark): All About Sea posts are all "Did you know?" now — Mon / Wed / Fri 8 pm, whatever the template
  return { key: 'sea', name: 'All About Sea', id: env.FB_PAGE_ID, token: env.FB_PAGE_TOKEN, tokenName: 'FB_PAGE_TOKEN', days: [1, 3, 5], primaries: primaries(env), minHosts: 2, maxBytes: MAX_PAGE_BYTES };
}
const pageOfContent = (c) => (c && c.page) || 'sea';
// The page column is added on first use, so no manual database step is needed.
let schemaOk = false;
async function ensureSchema(env) {
  if (schemaOk) return;
  try { await env.DB.prepare(`ALTER TABLE posts ADD COLUMN page TEXT NOT NULL DEFAULT 'sea'`).run(); } catch (e) { if (!/duplicate column/i.test(String(e.message || e))) throw e; }
  schemaOk = true;
}

const apiBase = (env) => `${env.FB_API_BASE || 'https://graph.facebook.com'}/${env.FB_API_VERSION || 'v21.0'}`;
const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return null; } };
const regHost = (h) => h.split('.').slice(-2).join('.');
const primaries = (env) => (env.PRIMARY_DOMAINS || '').split(',').map((s) => s.trim()).filter(Boolean);
const isPrimary = (env, h) => primaries(env).some((p) => h === p || h.endsWith('.' + p));

function authed(req, env) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!env.ADMIN_TOKEN || t.length !== env.ADMIN_TOKEN.length) return false;
  let d = 0;
  for (let i = 0; i < t.length; i++) d |= t.charCodeAt(i) ^ env.ADMIN_TOKEN.charCodeAt(i);
  return d === 0;
}

// 11 Dec 2026 (Mark): Gundam facts are checked on Hobby Isle and other reliable Gunpla sites (Bandai's own sites first)
export const GUNDAM_TRUSTED = ['bandai-hobby.net', 'gundam.info', 'bandai.co.jp', 'p-bandai.jp', 'bandainamco.co.jp', 'gundam-official.com', 'scalemates.com', 'game.watch.impress.co.jp', 'hobby.dengeki.com', 'hobbylink.tv'];
// ---------- validation ----------
export function validateContent(env, c) {
  const errors = [];
  if (!c || typeof c !== 'object') return ['body must be a JSON object'];
  if (!TEMPLATES.includes(c.template)) errors.push(`template must be one of ${TEMPLATES.join(', ')}`);
  if (c.page != null && !PAGES.includes(c.page)) { errors.push(`page must be one of ${PAGES.join(', ')}`); return errors; }
  const pg = pageCfg(env, pageOfContent(c));
  const isPrim = (h) => pg.primaries.some((p) => h === p || h.endsWith('.' + p));
  for (const k of ['title', 'source_line', 'caption']) if (typeof c[k] !== 'string' || !c[k].trim()) errors.push(`${k} is required`);
  if (typeof c.caption === 'string') {
    if (c.caption.length > 1500) errors.push('caption is longer than 1500 characters');
    if (/navigator-isle\.github\.io/i.test(c.caption)) errors.push('caption must not contain navigator-isle.github.io');
    if (/play\.google\.com\/apps\/internaltest/i.test(c.caption)) errors.push('caption must not contain the Play internal-test link');
    if (pg.mustLink && !c.caption.toLowerCase().includes(pg.mustLink)) errors.push(`caption must link to ${pg.mustLink}`);
  }
  if (!errors.length) {
    const lay = buildLayout(c, measure);
    errors.push(...lay.errors);
  }
  if (!Array.isArray(c.facts) || !c.facts.length) { errors.push('facts[] is required'); return errors; }
  const covered = [];
  c.facts.forEach((f, i) => {
    const n = `fact ${i + 1}`;
    if (!f || typeof f.text !== 'string' || !f.text.trim()) errors.push(`${n}: text is required`);
    if (!Array.isArray(f?.must_appear) || !f.must_appear.length) errors.push(`${n}: must_appear[] is required`);
    else covered.push(...f.must_appear.map(String));
    const hosts = new Set(); let prim = false;
    for (const u of f?.sources || []) {
      const h = hostOf(u);
      if (!h || !/^https?:/i.test(u)) { errors.push(`${n}: bad source URL ${u}`); continue; }
      hosts.add(regHost(h)); if (isPrim(h)) prim = true;
    }
    if (hosts.size < pg.minHosts) errors.push(`${n}: needs sources from at least ${pg.minHosts} different websites`);
    if (!prim) errors.push(`${n}: needs at least 1 primary source (${pg.primaries.join(', ')})`);
  });
  return errors;
}

// Every number/date shown in the post must be inside some verified fact.
function uncoveredNumbers(c) {
  const cov = (c.facts || []).flatMap((f) => (f.must_appear || []).map(String));
  return numberTokens(c).filter((t) => !cov.some((m) => m.includes(t)));
}

// ---------- verification ----------
const ENT = { nbsp: ' ', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', ndash: '-', mdash: '-', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"' };
function norm(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n ? String.fromCodePoint(n) : ' '; }
    return ENT[e.toLowerCase()] ?? ' ';
  }).replace(/[   ]/g, ' ').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').toLowerCase().trim();
}
async function readCapped(res, cap = MAX_PAGE_BYTES) {
  const reader = res.body.getReader(); const dec = new TextDecoder(); let out = '', n = 0;
  while (n < cap) {
    const { done, value } = await reader.read(); if (done) break;
    n += value.length; out += dec.decode(value, { stream: true });
  }
  try { await reader.cancel(); } catch {}
  return out;
}

export async function processNextCheck(env) {
  const row = await env.DB.prepare(`SELECT * FROM source_checks WHERE state='todo' ORDER BY id LIMIT 1`).first();
  if (!row) return null;
  const post = await env.DB.prepare(`SELECT content,status FROM posts WHERE id=?`).bind(row.post_id).first();
  if (!post || post.status !== 'verifying') { await env.DB.prepare(`UPDATE source_checks SET state='fail', note='post no longer verifying' WHERE id=?`).bind(row.id).run(); return row.id; }
  const pc = JSON.parse(post.content), fact = pc.facts[row.fact_idx], cap = pageCfg(env, pageOfContent(pc)).maxBytes;
  let state = 'fail', note = '', matched = 0;
  try {
    const res = await fetch(row.url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; MaxSocialVerifier/1.0)', accept: 'text/html' }, redirect: 'follow' });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok) note = `HTTP ${res.status}`;
    else if (!/text\/html|text\/plain|xml/i.test(ct)) note = `not readable (${ct || 'unknown type'}); check by hand`;
    else {
      let html = await readCapped(res, cap);
      html = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
      const text = norm(html);
      const missing = [];
      for (const m of fact.must_appear) { if (text.includes(norm(String(m)))) matched++; else missing.push(m); }
      if (!missing.length) state = 'ok'; else note = `not found on page: ${missing.join(' | ')}`;
    }
  } catch (e) { note = `fetch failed: ${String(e.message || e).slice(0, 80)}`; }
  await env.DB.prepare(`UPDATE source_checks SET state=?, note=?, matched=? WHERE id=?`).bind(state, note, matched, row.id).run();
  const left = await env.DB.prepare(`SELECT COUNT(*) n FROM source_checks WHERE post_id=? AND state='todo'`).bind(row.post_id).first();
  if (!left.n) await finalize(env, row.post_id);
  return row.id;
}

async function finalize(env, postId) {
  const post = await env.DB.prepare(`SELECT content FROM posts WHERE id=?`).bind(postId).first();
  const c = JSON.parse(post.content); const pg = pageCfg(env, pageOfContent(c));
  const { results: checks } = await env.DB.prepare(`SELECT * FROM source_checks WHERE post_id=?`).bind(postId).all();
  const reasons = [];
  c.facts.forEach((f, i) => {
    const ok = checks.filter((k) => k.fact_idx === i && k.state === 'ok');
    const hosts = new Set(ok.map((k) => regHost(k.host)));
    if (hosts.size < pg.minHosts) reasons.push(`Fact ${i + 1} ("${f.text.slice(0, 60)}"): only ${hosts.size} of the sources confirmed it. ${checks.filter((k) => k.fact_idx === i && k.state === 'fail').map((k) => `${k.host}: ${k.note}`).join('; ')}`);
    else if (!ok.some((k) => k.primary_src)) reasons.push(`Fact ${i + 1}: no primary source confirmed it`);
  });
  const un = uncoveredNumbers(c);
  if (un.length) reasons.push(`Numbers in the post not covered by any checked fact: ${un.join(', ')}`);
  await env.DB.prepare(`UPDATE posts SET status=?, hold_reasons=?, updated_at=? WHERE id=?`)
    .bind(reasons.length ? 'held' : 'pending', JSON.stringify(reasons), now(), postId).run();
}

// ---------- slots & Facebook ----------
export async function nextSlot(env, template, from = now(), page = 'sea') {
  const pg = pageCfg(env, page);
  const days = pg.days || [SLOT_WEEKDAY[template] ?? 1];
  const hourUtc = (((parseInt(env.POST_HOUR_PH || '20', 10) - 8) % 24) + 24) % 24;
  await ensureSchema(env);
  const { results } = await env.DB.prepare(`SELECT slot_utc FROM posts WHERE status='scheduled' AND page=?`).bind(page).all();
  const taken = new Set(results.map((r) => r.slot_utc));
  const d = new Date(from * 1000); d.setUTCHours(hourUtc, 0, 0, 0);
  for (let i = 0; i < 70; i++) {
    const t = Math.floor(d.getTime() / 1000);
    if (days.includes(d.getUTCDay()) && t > from + MIN_LEAD + 240 && !taken.has(t)) return t;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  throw new Error('no free slot in the next 10 weeks');
}

async function fb(env, path, form, method = 'POST', token = env.FB_PAGE_TOKEN) {
  const url = `${apiBase(env)}${path}`;
  const res = method === 'POST' ? await fetch(url, { method, body: form }) : await fetch(`${url}${url.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(token)}`);
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(j.error ? `${j.error.message} (code ${j.error.code})` : `HTTP ${res.status}`);
  return j;
}
export async function fbSchedule(env, png, caption, slot, page = 'sea') {
  const pg = pageCfg(env, page);
  if (!pg.token) throw new Error(`${pg.name} has no Page token yet (Cloudflare secret ${pg.tokenName})`);
  const f1 = new FormData();
  f1.set('access_token', pg.token); f1.set('published', 'false'); f1.set('temporary', 'true');
  f1.set('source', new Blob([png], { type: 'image/png' }), 'post.png');
  const ph = await fb(env, `/${pg.id}/photos`, f1);
  const f2 = new FormData();
  f2.set('access_token', pg.token); f2.set('message', caption);
  f2.set('attached_media[0]', JSON.stringify({ media_fbid: ph.id }));
  f2.set('published', 'false'); f2.set('unpublished_content_type', 'SCHEDULED'); f2.set('scheduled_publish_time', String(slot));
  const feed = await fb(env, `/${pg.id}/feed`, f2);
  return feed.id;
}

// ---------- problems / status ----------
const setProblem = (env, key, item, fix) => env.DB.prepare(`INSERT INTO problems(key,item,fix,since) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET item=excluded.item, fix=excluded.fix`).bind(key, item, fix, now()).run();
const clearProblem = (env, key) => env.DB.prepare(`DELETE FROM problems WHERE key=?`).bind(key).run();
const kvGet = async (env, k) => (await env.DB.prepare(`SELECT v FROM kv WHERE k=?`).bind(k).first())?.v ?? null;
const kvSet = (env, k, v) => env.DB.prepare(`INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(k, String(v)).run();

export async function healthChecks(env) {
  await ensureSchema(env);
  // 1. Facebook tokens still valid? (each page; Gundam Isle only once its token is saved)
  for (const page of PAGES) {
    const pg = pageCfg(env, page), key = page === 'sea' ? 'fb_token' : `fb_token_${page}`;
    if (!pg.token) { if (page === 'sea') await setProblem(env, key, 'Facebook Page token is missing', 'Save the Page token as the secret FB_PAGE_TOKEN'); else await clearProblem(env, key); continue; }
    try { await fb(env, `/me?fields=id`, null, 'GET', pg.token); await clearProblem(env, key); }
    catch (e) { await setProblem(env, key, `${pg.name}: Facebook Page token is not working: ${String(e.message).slice(0, 120)}`, `Make a new long-lived Page token (Graph API Explorer -> Access Token Tool -> Extend -> ${pg.id}?fields=access_token) and save it as the secret ${pg.tokenName}`); }
  }
  // 2. Scheduled posts that should be live by now
  const { results } = await env.DB.prepare(`SELECT id,fb_post_id,slot_utc,page FROM posts WHERE status='scheduled' AND slot_utc < ?`).bind(now() - 20 * 60).all();
  for (const p of results) {
    try {
      const r = await fb(env, `/${p.fb_post_id}?fields=is_published`, null, 'GET', pageCfg(env, p.page || 'sea').token);
      if (r.is_published) await env.DB.prepare(`UPDATE posts SET status='posted', updated_at=? WHERE id=?`).bind(now(), p.id).run();
      else await setProblem(env, `late_${p.id}`, `Post #${p.id} was due but Facebook says it is not published`, 'Open Meta Business Suite -> Planner and publish it by hand; check the Page token.');
    } catch (e) {
      // 8 Dec 2026: a post deleted in Meta Planner answers "(#10) Object does not exist" — mark it removed instead of repeating a problem forever
      if (/does not exist/i.test(String(e.message))) { await env.DB.prepare(`UPDATE posts SET status='removed', error=?, updated_at=? WHERE id=?`).bind('not on Facebook (deleted in Planner?)', now(), p.id).run(); await clearProblem(env, `late_${p.id}`); }
      else await setProblem(env, `late_${p.id}`, `Could not check post #${p.id}: ${String(e.message).slice(0, 100)}`, 'Check the Page token and Meta Business Suite -> Planner.'); }
  }
  // 3. Stock of approved/pending posts, per page (Gundam Isle only once its token is saved)
  for (const page of PAGES) {
    const pg = pageCfg(env, page), sfx = page === 'sea' ? '' : `_${page}`;
    if (!pg.token && page !== 'sea') continue;
    const st = await env.DB.prepare(`SELECT COUNT(*) n FROM posts WHERE status IN ('scheduled','pending') AND page=?`).bind(page).first();
    if (st.n < 3) {
      let since = await kvGet(env, 'low_since' + sfx); if (!since) { since = now(); await kvSet(env, 'low_since' + sfx, since); }
      if (now() - Number(since) > 3 * 86400) await setProblem(env, 'low_stock' + sfx, `${pg.name}: fewer than 3 posts are ready, for more than 3 days`, 'Ask Max to prepare the next batch, then approve it on the review page.');
    } else { await env.DB.prepare(`DELETE FROM kv WHERE k=?`).bind('low_since' + sfx).run(); await clearProblem(env, 'low_stock' + sfx); }
  }
}

async function status(env) {
  await ensureSchema(env);
  const { results: probs } = await env.DB.prepare(`SELECT key,item,fix FROM problems ORDER BY since`).all();
  const { results: cnt } = await env.DB.prepare(`SELECT status, COUNT(*) n FROM posts GROUP BY status`).all();
  const counts = Object.fromEntries(cnt.map((r) => [r.status, r.n]));
  const { results: byPage } = await env.DB.prepare(`SELECT page, status, COUNT(*) n FROM posts GROUP BY page, status`).all();
  const pages = {}; for (const r of byPage) (pages[r.page || 'sea'] ||= {})[r.status] = r.n;
  const { results: nxt } = await env.DB.prepare(`SELECT id,title,slot_utc,page FROM posts WHERE status='scheduled' AND slot_utc>? ORDER BY slot_utc LIMIT 5`).bind(now()).all();
  const warnings = [];
  const tick = Number(await kvGet(env, 'last_tick') || 0);
  if (!tick || now() - tick > 30 * 60) warnings.push('Worker cron has not run in the last 30 minutes');
  if ((counts.pending || 0) + (counts.held || 0) > 0) warnings.push(`${(counts.pending || 0) + (counts.held || 0)} post(s) waiting for your approval`);
  if (((counts.scheduled || 0) + (counts.pending || 0)) < 3) warnings.push('Fewer than 3 posts ready');
  return { ok: probs.length === 0, version: MAX_SOCIAL_VERSION, problems: probs.map(({ item, fix }) => ({ item, fix })), warnings, counts, pages, gundam_token: !!env.FB_PAGE_TOKEN_GUNDAM, next_posts: nxt.map((r) => ({ id: r.id, page: r.page || 'sea', title: r.title, when_utc: new Date(r.slot_utc * 1000).toISOString() })) };
}

// ---------- routes ----------
async function handle(req, env) {
  const url = new URL(req.url); const path = url.pathname; const m = req.method;
  if (!authed(req, env)) return J({ error: 'unauthorized' }, 401);
  await ensureSchema(env);

  if (path === '/api/status' && m === 'GET') return J(await status(env));
  // 17 Dec 2026 (Mark): the review page draws a Gunpla kit's Hobby Isle picture into the post; it asks for it here (only /images/*.webp of hobbyisle.com)
  if (path === '/api/kitimg' && m === 'GET') {
    const p = url.searchParams.get('path') || '';
    if (!/^\/images\/[a-z0-9-]{3,90}\.webp$/.test(p)) return J({ error: 'not a Hobby Isle picture path' }, 400);
    const r = await fetch('https://hobbyisle.com' + p, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MaxSocial)' }, cf: { cacheTtl: 86400 } });
    if (!r.ok) return J({ error: 'picture not found (' + r.status + ')' }, 404);
    return new Response(r.body, { status: 200, headers: { 'content-type': 'image/webp', 'cache-control': 'private, max-age=86400' } });
  }

  if (path === '/api/posts' && m === 'GET') {
    const pf = url.searchParams.get('page');
    const { results } = pf ? await env.DB.prepare(`SELECT id,page,status,template,title,slot_utc,created_at FROM posts WHERE page=? ORDER BY id DESC LIMIT 60`).bind(pf).all()
      : await env.DB.prepare(`SELECT id,page,status,template,title,slot_utc,created_at FROM posts ORDER BY id DESC LIMIT 60`).all();
    return J({ posts: results });
  }
  if (path === '/api/posts' && m === 'POST') {
    let c; try { c = await req.json(); } catch { return J({ error: 'invalid JSON' }, 400); }
    const errors = validateContent(env, c);
    if (errors.length) return J({ ok: false, errors }, 400);
    const t = now();
    const r = await env.DB.prepare(`INSERT INTO posts(status,page,template,title,caption,content,created_at,updated_at) VALUES('verifying',?,?,?,?,?,?,?)`).bind(pageOfContent(c), c.template, c.title, c.caption, JSON.stringify(c), t, t).run();
    const id = r.meta.last_row_id;
    const stmts = [];
    const pg = pageCfg(env, pageOfContent(c)), isPrim = (h) => pg.primaries.some((p) => h === p || h.endsWith('.' + p));
    c.facts.forEach((f, i) => f.sources.forEach((u) => { const h = hostOf(u); stmts.push(env.DB.prepare(`INSERT INTO source_checks(post_id,fact_idx,url,host,primary_src,state) VALUES(?,?,?,?,?,'todo')`).bind(id, i, u, h, isPrim(h) ? 1 : 0)); }));
    await env.DB.batch(stmts);
    return J({ ok: true, id, checks_queued: stmts.length });
  }
  if (path === '/api/verify-next' && m === 'POST') return J({ processed: await processNextCheck(env) });

  const mm = path.match(/^\/api\/posts\/(\d+)(?:\/(approve|skip))?$/);
  if (mm) {
    const id = Number(mm[1]);
    const post = await env.DB.prepare(`SELECT id,page,status,template,title,caption,content,hold_reasons,slot_utc,fb_post_id,error FROM posts WHERE id=?`).bind(id).first();
    if (!post) return J({ error: 'not found' }, 404);
    if (!mm[2] && m === 'GET') {
      const { results: checks } = await env.DB.prepare(`SELECT fact_idx,url,host,primary_src,state,note FROM source_checks WHERE post_id=?`).bind(id).all();
      return J({ ...post, content: JSON.parse(post.content), hold_reasons: JSON.parse(post.hold_reasons || '[]'), checks });
    }
    if (mm[2] === 'skip' && m === 'POST') {
      if (post.status === 'posted') return J({ error: 'already posted' }, 409);
      await env.DB.prepare(`UPDATE posts SET status='skipped', updated_at=? WHERE id=?`).bind(now(), id).run();
      await clearProblem(env, `late_${id}`);
      return J({ ok: true, note: post.status === 'scheduled' ? 'Marked skipped here. It is already on Facebook: delete it in Meta Business Suite -> Planner.' : undefined });
    }
    if (mm[2] === 'approve' && m === 'POST') {
      if (post.status === 'verifying') return J({ error: 'still verifying sources' }, 409);
      if (!['pending', 'held'].includes(post.status)) return J({ error: `status is ${post.status}` }, 409);
      const form = await req.formData();
      if (post.status === 'held' && form.get('override') !== 'true') return J({ error: 'held: verification failed. Use "approve anyway" to override.', hold_reasons: JSON.parse(post.hold_reasons || '[]') }, 409);
      const img = form.get('image');
      if (!img || typeof img === 'string') return J({ error: 'image (PNG) is required' }, 400);
      const png = new Uint8Array(await img.arrayBuffer());
      const magic = [0x89, 0x50, 0x4e, 0x47].every((b, i) => png[i] === b);
      const wpx = magic ? new DataView(png.buffer).getUint32(16) : 0;
      if (!magic || wpx !== 1080 || png.length > 4_000_000) return J({ error: 'image must be a PNG, 1080 px wide, under 4 MB' }, 400);
      let caption = post.caption; const edited = form.get('caption');
      if (typeof edited === 'string' && edited.trim()) {
        const c2 = { ...JSON.parse(post.content), caption: edited };
        const errs = validateContent(env, c2).filter((e) => e.startsWith('caption'));
        if (errs.length) return J({ error: errs.join('; ') }, 400);
        caption = edited;
      }
      const test = Number(form.get('test_in_minutes') || 0);
      let slot;
      const page = post.page || 'sea';
      if (!pageCfg(env, page).token) return J({ error: `${pageCfg(env, page).name} has no Page token yet: save it in Cloudflare as the secret ${pageCfg(env, page).tokenName}` }, 409);
      try { slot = test ? now() + Math.max(test, 11) * 60 : await nextSlot(env, post.template, now(), page); } catch (e) { return J({ error: e.message }, 409); }
      try {
        const fbId = await fbSchedule(env, png, caption, slot, page);
        await env.DB.prepare(`UPDATE posts SET status='scheduled', caption=?, slot_utc=?, fb_post_id=?, error=NULL, updated_at=? WHERE id=?`).bind(caption, slot, fbId, now(), id).run();
        return J({ ok: true, scheduled_utc: new Date(slot * 1000).toISOString(), fb_post_id: fbId });
      } catch (e) {
        await env.DB.prepare(`UPDATE posts SET error=?, updated_at=? WHERE id=?`).bind(String(e.message).slice(0, 300), now(), id).run();
        return J({ ok: false, error: `Facebook refused the post: ${e.message}` }, 502);
      }
    }
  }
  return J({ error: 'not found' }, 404);
}

export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    try { return await handle(req, env); } catch (e) { return J({ error: 'server error', detail: String(e.message || e).slice(0, 200) }, 500); }
  },
  async scheduled(event, env) {
    await kvSet(env, 'last_tick', now());
    await processNextCheck(env);
    const d = new Date(event.scheduledTime);
    if (d.getUTCMinutes() < 3 && d.getUTCHours() % 6 === 0) await healthChecks(env);
  },
};
