import re, os, sys
W = sys.argv[1]
LOGO = '<svg class="logo" width="34" height="34" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#2f7d46"/><path d="M20 33V19" stroke="#fff" stroke-width="3" fill="none"/><path d="M20 21C9 22 8 14 8 10c8-1 13 3 12 11zM20 18c0-8 5-11 12-10 0 7-4 11-12 10z" fill="#fff"/></svg>'
NAV = [("/", "Home"), ("/guides/", "Guides"), ("/best-siling-labuyo/", "Sili"), ("/plant/", "Planting"), ("/about/", "About"), ("/contact/", "Contact")]
FOOT = [("/", "Home"), ("/guides/", "All guides"), ("/about/", "About"), ("/contact/", "Contact"), ("/disclosure/", "Affiliate Disclosure"), ("/privacy/", "Privacy Policy")]
def nav(cur): return '<nav aria-label="Main">' + "".join(f'<a href="{h}"{" aria-current=page" if h == cur else ""}>{t}</a>' for h, t in NAV) + '</nav>'
def foot(cur): return '<footer><div class="wrap">' + "".join(f'<a href="{h}"{" aria-current=page" if h == cur else ""}>{t}</a>' for h, t in FOOT) + '<small>© 2026 Binhi Guide. Not affiliated with any seed company or store.</small></div></footer>'
def header(cur): return f'<header class="top"><div class="wrap"><a class="brand" href="/">{LOGO}<span>Binhi Guide</span></a>{nav(cur)}</div></header>'
def page(path, title, desc, cur, body, extra_head=""):
    html = f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{title}</title><meta name="description" content="{desc}">{extra_head}<link rel="stylesheet" href="/style.css"></head><body>{header(cur)}<main>{body}</main>{foot(cur)}</body></html>'
    os.makedirs(os.path.dirname(os.path.join(W, path)), exist_ok=True); open(os.path.join(W, path), "w").write(html)

# 1) every existing page: same header (adds Guides) and footer (All guides -> /guides/)
for root, _, files in os.walk(W):
    for f in files:
        if not f.endswith(".html"): continue
        p = os.path.join(root, f); s = open(p).read()
        rel = "/" + os.path.relpath(root, W).replace(".", "").strip("/"); rel = (rel.rstrip("/") + "/") if rel != "/" else "/"
        s = re.sub(r'<header class="top">.*?</header>', header(rel), s, count=1, flags=re.S)
        if '<header class="top">' not in s: s = s.replace("<body>", "<body>" + header(rel), 1)
        s = re.sub(r'<footer>.*?</footer>', foot(rel), s, count=1, flags=re.S)
        open(p, "w").write(s)

# 2) Guides index — only the 3 real guides, plus sections coming soon
card = lambda h, img, alt, tag, t, d: f'<a class="card pc" href="{h}"><img src="{img}" alt="{alt}" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">{tag}</span><h3>{t}</h3><p>{d}</p><span class="go">Read guide →</span></div></a>'
page("guides/index.html", "All Guides · Binhi Guide", "Every Binhi Guide: variety comparisons, planting guides and head-to-head comparisons.", "/guides/",
 '<section class="hero"><div class="wrap"><p class="crumbs"><a href="/">Home</a> › Guides</p><h1>All guides</h1><p class="lead">Sourced seed guides for Filipino pots and backyards.</p></div></section><div class="wrap">'
 '<div class="chips" role="list"><a role="listitem" href="#varieties">Variety lists</a><a role="listitem" href="#compare">Compare</a><a role="listitem" href="#howto">How to plant</a></div>'
 '<h2 class="sec" id="varieties">Variety lists</h2><div class="cards">' + card("/sili/", "/pics/cover-sili.jpg", "Siling labuyo on the plant", "Variety list", "Sili variety comparison", "Twelve varieties with pros and cons.") + '<div class="card soon"><span class="tag">Coming soon</span><h3>Talong varieties</h3><p>Eggplant variety guide.</p></div><div class="card soon"><span class="tag">Coming soon</span><h3>Kamatis varieties</h3><p>Tomato variety guide.</p></div></div>'
 '<h2 class="sec" id="compare">Compare</h2><div class="cards">' + card("/vs/", "/pics/cover-vs.jpg", "Siling pangsigang, whole and sliced", "Compare", "Siling labuyo vs siling haba", "Size, heat and kitchen use.") + '</div>'
 '<h2 class="sec" id="howto">How to plant</h2><div class="cards">' + card("/plant/", "/pics/cover-plant.jpg", "Siling labuyo, a closer look", "How to", "How to plant sili", "Season, soil, spacing and common problems.") + '</div></div>')

# 3) Post layout — the standard post every writer follows (placeholders only, never invented facts)
ph = lambda t: f'<span class="ph">[{t}]</span>'
page("post-template/index.html", "Post layout · Binhi Guide", "The standard Binhi Guide post layout.", "", 
 '<div class="tpl-note"><div class="wrap"><b>Post layout</b> — the template every Binhi Guide post follows. Text in [brackets] is filled from the research record; nothing is invented. This page is not listed or indexed.</div></div>'
 '<section class="hero"><div class="wrap"><p class="crumbs"><a href="/">Home</a> › <a href="/guides/">Guides</a> › ' + ph("Crop") + '</p><span class="grade-badge">' + ph("Compare / How to / Variety list") + '</span>'
 '<h1>' + ph("Title: main keyword, 30–65 characters") + '</h1><p class="lead">' + ph("Search description, 70–160 characters") + '</p><p class="meta">By Mark Jun · Updated ' + ph("Month DD, YYYY") + '</p>'
 '<p class="disc-top">This guide may contain affiliate links. If you buy through them we may earn a small commission at no extra cost to you. <a href="/disclosure/">Disclosure</a>.</p>'
 '<figure class="cover"><div class="ph-img">' + ph("Cover photo 1200×630 — your photo, a company photo with written permission, or an openly licensed one") + '</div><figcaption class="muted small center">Photo: ' + ph("credit and licence") + '</figcaption></figure></div></section>'
 '<div class="wrap"><nav class="toc" aria-label="Contents"><strong>In this guide</strong><ol><li><a href="#answer">Quick answer</a></li><li><a href="#table">Comparison table</a></li><li><a href="#proscons">Pros and cons</a></li><li><a href="#choose">Who should choose what</a></li><li><a href="#plant">How to plant</a></li><li><a href="#problems">Common problems</a></li><li><a href="#growers">What growers report</a></li><li><a href="#faq">FAQ</a></li><li><a href="#tagalog">Buod sa Tagalog</a></li><li><a href="#sources">Sources</a></li></ol></nav>'
 '<section class="answer prose" id="answer"><span class="kicker">Quick answer</span><p>' + ph("2–3 sentences that answer the main keyword directly") + '</p></section>'
 '<h2 id="table">Comparison table</h2><div class="table-wrap"><table><thead><tr><th>Variety</th><th>Type</th><th>Days to harvest</th><th>Season</th><th>Pot size</th><th>Price (date checked)</th><th>Buy</th></tr></thead><tbody>'
 + "".join(f'<tr><td>{ph("Variety " + str(i))}</td><td>{ph("F1 / OP")}</td><td>{ph("from source")}</td><td>{ph("dry / wet")}</td><td>{ph("L")}</td><td>{ph("₱ · date")}</td><td>{ph("your link")}</td></tr>' for i in (1, 2, 3)) +
 '</tbody></table></div><p class="muted small prose">Seller and company claims are labeled. Where sources disagree, both figures are shown or the figure is left out.</p>'
 '<h2 id="proscons">Pros and cons</h2><div class="pc-grid prose"><div class="pros"><h3>Pros</h3><ul><li>' + ph("from sources") + '</li><li>' + ph("from sources") + '</li></ul></div><div class="cons"><h3>Cons</h3><ul><li>' + ph("from sources") + '</li><li>' + ph("from sources") + '</li></ul></div></div>'
 '<h2 id="choose">Who should choose what</h2><ul class="plain prose"><li><b>' + ph("Situation, e.g. small pot") + '</b><span>' + ph("Variety") + '</span></li><li><b>' + ph("Situation") + '</b><span>' + ph("Variety") + '</span></li></ul>'
 '<h2 id="plant">How to plant</h2><ol class="steps prose"><li>' + ph("Step with source") + '</li><li>' + ph("Step") + '</li><li>' + ph("Step") + '</li></ol>'
 '<h2 id="problems">Common problems</h2><div class="prose"><p><b>' + ph("Problem") + '</b> — ' + ph("cause and fix, with source") + '</p></div>'
 '<h2 id="growers">What growers report</h2><blockquote class="growers prose">Some growers report ' + ph("real feedback only — no names, never invented") + '</blockquote>'
 '<h2 id="faq">FAQ</h2><div class="faq prose"><details><summary>' + ph("Question people search") + '</summary><p>' + ph("Short answer") + '</p></details><details><summary>' + ph("Question") + '</summary><p>' + ph("Answer") + '</p></details></div>'
 '<h2 id="related">Related guides</h2><div class="cards">' + card("/sili/", "/pics/cover-sili.jpg", "Siling labuyo on the plant", "Variety list", "Sili variety comparison", "Twelve varieties with pros and cons.") + card("/plant/", "/pics/cover-plant.jpg", "Siling labuyo, a closer look", "How to", "How to plant sili", "Season, soil, spacing and common problems.") + '</div>'
 '<section class="tagalog prose" id="tagalog"><h2>Buod sa Tagalog</h2><p>' + ph("Maikling buod ng gabay") + '</p></section>'
 '<div class="disc prose" id="sources"><p class="sources">Sources: ' + ph("government / research → company → seller → competitor, each linked") + '</p><p>Affiliate links use rel="nofollow sponsored". <a href="/disclosure/">Affiliate disclosure</a>.</p></div></div>',
 '<meta name="robots" content="noindex">')

# 4) 404
page("404.html", "Page not found · Binhi Guide", "Page not found.", "", '<section class="hero home"><div class="wrap"><h1>Page not found</h1><p class="lead">That page has moved or never grew. Try one of these:</p><p><a class="btn main" href="/guides/">All guides</a> <a class="btn alt" href="/">Home</a></p></div></section>')

# 5) CSS for the new pieces
css = '''
/* 14 Dec 2026: guides index, post layout, 404 */
.chips{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 4px}.chips a{padding:7px 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;color:var(--ink);font-weight:600;font-size:14px;background:var(--card)}.chips a:hover{border-color:var(--accent);color:var(--accent)}
.tpl-note{background:#fff7d6;border-bottom:1px solid #ecd98a;font-size:14px;padding:10px 0;color:#5b4a00}
.ph{background:#eef6ee;border:1px dashed #9cc7a4;border-radius:6px;padding:0 6px;color:#2f6b3f;font-style:normal}
.ph-img{aspect-ratio:1200/630;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;background:repeating-linear-gradient(45deg,#f2f7f1,#f2f7f1 12px,#e8f1e7 12px,#e8f1e7 24px);border-radius:14px;border:1px dashed #9cc7a4}
.answer{background:var(--card);border:1px solid var(--line);border-left:5px solid var(--accent);border-radius:14px;padding:16px 20px;box-shadow:var(--shadow);margin:24px auto}
.answer .kicker,.kicker{display:block;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);margin-bottom:4px}
.pc-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.pc-grid>div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 18px}.pc-grid h3{margin:0 0 6px;font-size:17px}.pros h3{color:#2f7d46}.cons h3{color:#b4532a}.pc-grid ul{margin:0;padding-left:20px}
.steps{padding-left:22px}.steps li{margin:6px 0}
.growers{margin:12px auto;padding:12px 18px;border-left:4px solid var(--line);color:var(--muted);font-style:italic}
.faq details{border:1px solid var(--line);border-radius:12px;padding:10px 16px;margin:8px 0;background:var(--card)}.faq summary{font-weight:600;cursor:pointer}.faq p{margin:8px 0 2px}
.tagalog{background:#f3f8f1;border-radius:14px;padding:6px 20px 14px;margin:28px auto}
@media(max-width:600px){.pc-grid{grid-template-columns:1fr}}
'''
cs = os.path.join(W, "style.css"); s = open(cs).read()
if "14 Dec 2026: guides index" not in s: open(cs, "a").write(css)
print("ok")
