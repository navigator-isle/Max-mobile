import { buildLayout, tableMeasure, numberTokens, TEMPLATES } from '../public/layout.js';
import { WIDTHS } from '../public/widths.js';

const measure = tableMeasure(WIDTHS);
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const now = () => Math.floor(Date.now() / 1000);
const MAX_PAGE_BYTES = 450_000;
const MIN_LEAD = 11 * 60; // Facebook minimum for scheduled posts is 10 min
const SLOT_WEEKDAY = { keyfacts: 1, checklist: 3, timeline: 5, didyouknow: 5 }; // UTC weekday; 20:00 PH = 12:00 UTC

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

// ---------- validation ----------
export function validateContent(env, c) {
  const errors = [];
  if (!c || typeof c !== 'object') return ['body must be a JSON object'];
  if (!TEMPLATES.includes(c.template)) errors.push(`template must be one of ${TEMPLATES.join(', ')}`);
  for (const k of ['title', 'source_line', 'caption']) if (typeof c[k] !== 'string' || !c[k].trim()) errors.push(`${k} is required`);
  if (typeof c.caption === 'string') {
    if (c.caption.length > 1500) errors.push('caption is longer than 1500 characters');
    if (/navigator-isle\.github\.io/i.test(c.caption)) errors.push('caption must not contain navigator-isle.github.io');
    if (/play\.google\.com\/apps\/internaltest/i.test(c.caption)) errors.push('caption must not contain the Play internal-test link');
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
      hosts.add(regHost(h)); if (isPrimary(env, h)) prim = true;
    }
    if (hosts.size < 2) errors.push(`${n}: needs sources from at least 2 different websites`);
    if (!prim) errors.push(`${n}: needs at least 1 primary source (${primaries(env).join(', ')})`);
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
async function readCapped(res) {
  const reader = res.body.getReader(); const dec = new TextDecoder(); let out = '', n = 0;
  while (n < MAX_PAGE_BYTES) {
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
  const fact = JSON.parse(post.content).facts[row.fact_idx];
  let state = 'fail', note = '', matched = 0;
  try {
    const res = await fetch(row.url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; MaxSocialVerifier/1.0)', accept: 'text/html' }, redirect: 'follow' });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok) note = `HTTP ${res.status}`;
    else if (!/text\/html|text\/plain|xml/i.test(ct)) note = `not readable (${ct || 'unknown type'}); check by hand`;
    else {
      let html = await readCapped(res);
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
  const c = JSON.parse(post.content);
  const { results: checks } = await env.DB.prepare(`SELECT * FROM source_checks WHERE post_id=?`).bind(postId).all();
  const reasons = [];
  c.facts.forEach((f, i) => {
    const ok = checks.filter((k) => k.fact_idx === i && k.state === 'ok');
    const hosts = new Set(ok.map((k) => regHost(k.host)));
    if (hosts.size < 2) reasons.push(`Fact ${i + 1} ("${f.text.slice(0, 60)}"): only ${hosts.size} of the sources confirmed it. ${checks.filter((k) => k.fact_idx === i && k.state === 'fail').map((k) => `${k.host}: ${k.note}`).join('; ')}`);
    else if (!ok.some((k) => k.primary_src)) reasons.push(`Fact ${i + 1}: no primary source confirmed it`);
  });
  const un = uncoveredNumbers(c);
  if (un.length) reasons.push(`Numbers in the post not covered by any checked fact: ${un.join(', ')}`);
  await env.DB.prepare(`UPDATE posts SET status=?, hold_reasons=?, updated_at=? WHERE id=?`)
    .bind(reasons.length ? 'held' : 'pending', JSON.stringify(reasons), now(), postId).run();
}

// ---------- slots & Facebook ----------
export async function nextSlot(env, template, from = now()) {
  const wd = SLOT_WEEKDAY[template] ?? 1;
  const hourUtc = (((parseInt(env.POST_HOUR_PH || '20', 10) - 8) % 24) + 24) % 24;
  const { results } = await env.DB.prepare(`SELECT slot_utc FROM posts WHERE status='scheduled'`).all();
  const taken = new Set(results.map((r) => r.slot_utc));
  const d = new Date(from * 1000); d.setUTCHours(hourUtc, 0, 0, 0);
  for (let i = 0; i < 70; i++) {
    const t = Math.floor(d.getTime() / 1000);
    if (d.getUTCDay() === wd && t > from + MIN_LEAD + 240 && !taken.has(t)) return t;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  throw new Error('no free slot in the next 10 weeks');
}

async function fb(env, path, form, method = 'POST') {
  const url = `${apiBase(env)}${path}`;
  const res = method === 'POST' ? await fetch(url, { method, body: form }) : await fetch(`${url}${url.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(env.FB_PAGE_TOKEN)}`);
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(j.error ? `${j.error.message} (code ${j.error.code})` : `HTTP ${res.status}`);
  return j;
}
export async function fbSchedule(env, png, caption, slot) {
  const f1 = new FormData();
  f1.set('access_token', env.FB_PAGE_TOKEN); f1.set('published', 'false'); f1.set('temporary', 'true');
  f1.set('source', new Blob([png], { type: 'image/png' }), 'post.png');
  const ph = await fb(env, `/${env.FB_PAGE_ID}/photos`, f1);
  const f2 = new FormData();
  f2.set('access_token', env.FB_PAGE_TOKEN); f2.set('message', caption);
  f2.set('attached_media[0]', JSON.stringify({ media_fbid: ph.id }));
  f2.set('published', 'false'); f2.set('unpublished_content_type', 'SCHEDULED'); f2.set('scheduled_publish_time', String(slot));
  const feed = await fb(env, `/${env.FB_PAGE_ID}/feed`, f2);
  return feed.id;
}

// ---------- problems / status ----------
const setProblem = (env, key, item, fix) => env.DB.prepare(`INSERT INTO problems(key,item,fix,since) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET item=excluded.item, fix=excluded.fix`).bind(key, item, fix, now()).run();
const clearProblem = (env, key) => env.DB.prepare(`DELETE FROM problems WHERE key=?`).bind(key).run();
const kvGet = async (env, k) => (await env.DB.prepare(`SELECT v FROM kv WHERE k=?`).bind(k).first())?.v ?? null;
const kvSet = (env, k, v) => env.DB.prepare(`INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(k, String(v)).run();

export async function healthChecks(env) {
  // 1. Facebook token still valid?
  try { await fb(env, `/me?fields=id`, null, 'GET'); await clearProblem(env, 'fb_token'); }
  catch (e) { await setProblem(env, 'fb_token', `Facebook Page token is not working: ${String(e.message).slice(0, 120)}`, 'Make a new long-lived Page token (Graph API Explorer -> Access Token Debugger -> Extend -> me/accounts) and run: npx wrangler secret put FB_PAGE_TOKEN'); }
  // 2. Scheduled posts that should be live by now
  const { results } = await env.DB.prepare(`SELECT id,fb_post_id,slot_utc FROM posts WHERE status='scheduled' AND slot_utc < ?`).bind(now() - 20 * 60).all();
  for (const p of results) {
    try {
      const r = await fb(env, `/${p.fb_post_id}?fields=is_published`, null, 'GET');
      if (r.is_published) await env.DB.prepare(`UPDATE posts SET status='posted', updated_at=? WHERE id=?`).bind(now(), p.id).run();
      else await setProblem(env, `late_${p.id}`, `Post #${p.id} was due but Facebook says it is not published`, 'Open Meta Business Suite -> Planner and publish it by hand; check the Page token.');
    } catch (e) {
      // 8 Dec 2026: a post deleted in Meta Planner answers "(#10) Object does not exist" — mark it removed instead of repeating a problem forever
      if (/does not exist/i.test(String(e.message))) { await env.DB.prepare(`UPDATE posts SET status='removed', error=?, updated_at=? WHERE id=?`).bind('not on Facebook (deleted in Planner?)', now(), p.id).run(); await clearProblem(env, `late_${p.id}`); }
      else await setProblem(env, `late_${p.id}`, `Could not check post #${p.id}: ${String(e.message).slice(0, 100)}`, 'Check the Page token and Meta Business Suite -> Planner.'); }
  }
  // 3. Stock of approved/pending posts
  const st = await env.DB.prepare(`SELECT COUNT(*) n FROM posts WHERE status IN ('scheduled','pending')`).first();
  if (st.n < 3) {
    let since = await kvGet(env, 'low_since'); if (!since) { since = now(); await kvSet(env, 'low_since', since); }
    if (now() - Number(since) > 3 * 86400) await setProblem(env, 'low_stock', 'Fewer than 3 posts are ready, for more than 3 days', 'Ask Max to prepare the next batch, then approve it on the review page.');
  } else { await env.DB.prepare(`DELETE FROM kv WHERE k='low_since'`).run(); await clearProblem(env, 'low_stock'); }
}

async function status(env) {
  const { results: probs } = await env.DB.prepare(`SELECT key,item,fix FROM problems ORDER BY since`).all();
  const { results: cnt } = await env.DB.prepare(`SELECT status, COUNT(*) n FROM posts GROUP BY status`).all();
  const counts = Object.fromEntries(cnt.map((r) => [r.status, r.n]));
  const { results: nxt } = await env.DB.prepare(`SELECT id,title,slot_utc FROM posts WHERE status='scheduled' AND slot_utc>? ORDER BY slot_utc LIMIT 5`).bind(now()).all();
  const warnings = [];
  const tick = Number(await kvGet(env, 'last_tick') || 0);
  if (!tick || now() - tick > 30 * 60) warnings.push('Worker cron has not run in the last 30 minutes');
  if ((counts.pending || 0) + (counts.held || 0) > 0) warnings.push(`${(counts.pending || 0) + (counts.held || 0)} post(s) waiting for your approval`);
  if (((counts.scheduled || 0) + (counts.pending || 0)) < 3) warnings.push('Fewer than 3 posts ready');
  return { ok: probs.length === 0, problems: probs.map(({ item, fix }) => ({ item, fix })), warnings, counts, next_posts: nxt.map((r) => ({ id: r.id, title: r.title, when_utc: new Date(r.slot_utc * 1000).toISOString() })) };
}

// ---------- routes ----------
async function handle(req, env) {
  const url = new URL(req.url); const path = url.pathname; const m = req.method;
  if (!authed(req, env)) return J({ error: 'unauthorized' }, 401);

  if (path === '/api/status' && m === 'GET') return J(await status(env));

  if (path === '/api/posts' && m === 'GET') {
    const { results } = await env.DB.prepare(`SELECT id,status,template,title,slot_utc,created_at FROM posts ORDER BY id DESC LIMIT 60`).all();
    return J({ posts: results });
  }
  if (path === '/api/posts' && m === 'POST') {
    let c; try { c = await req.json(); } catch { return J({ error: 'invalid JSON' }, 400); }
    const errors = validateContent(env, c);
    if (errors.length) return J({ ok: false, errors }, 400);
    const t = now();
    const r = await env.DB.prepare(`INSERT INTO posts(status,template,title,caption,content,created_at,updated_at) VALUES('verifying',?,?,?,?,?,?)`).bind(c.template, c.title, c.caption, JSON.stringify(c), t, t).run();
    const id = r.meta.last_row_id;
    const stmts = [];
    c.facts.forEach((f, i) => f.sources.forEach((u) => { const h = hostOf(u); stmts.push(env.DB.prepare(`INSERT INTO source_checks(post_id,fact_idx,url,host,primary_src,state) VALUES(?,?,?,?,?,'todo')`).bind(id, i, u, h, isPrimary(env, h) ? 1 : 0)); }));
    await env.DB.batch(stmts);
    return J({ ok: true, id, checks_queued: stmts.length });
  }
  if (path === '/api/verify-next' && m === 'POST') return J({ processed: await processNextCheck(env) });

  const mm = path.match(/^\/api\/posts\/(\d+)(?:\/(approve|skip))?$/);
  if (mm) {
    const id = Number(mm[1]);
    const post = await env.DB.prepare(`SELECT id,status,template,title,caption,content,hold_reasons,slot_utc,fb_post_id,error FROM posts WHERE id=?`).bind(id).first();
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
      try { slot = test ? now() + Math.max(test, 11) * 60 : await nextSlot(env, post.template); } catch (e) { return J({ error: e.message }, 409); }
      try {
        const fbId = await fbSchedule(env, png, caption, slot);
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
