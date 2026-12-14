import os, sys, json, html as H
W = sys.argv[1]
ns = {}; exec(open(os.path.join(os.path.dirname(__file__), "gen.py")).read().split("# 1) every existing page")[0], ns)
header, foot = ns["header"], ns["foot"]; e = H.escape
S = {
 "harbest": ("Harbest seed catalogue (2026)", "https://www.harbest.com.ph/_files/ugd/318971_7b529b827d1f49d594865de7c5bc7210.pdf"),
 "da2": ("DA Region 2 pepper production guide", "https://cagayanvalley.da.gov.ph/wp-content/uploads/2018/02/Pepper.pdf"),
 "rg-cordelia": ("Ramgo: Cordelia F1", "https://www.ramgoseeds.com/pepper-hot/cordelia-f1"),
 "rg-portia": ("Ramgo: Portia Improved F1", "https://www.ramgoseeds.com/pepper-hot/portia-improved-f1"),
 "rg-hotbird": ("Ramgo: Pepper Upright Hot Bird", "https://www.ramgoseeds.com/seeds/pepper-upright-hot-bird"),
 "lz-redhot": ("Lazada listing: Red Hot F1", "https://www.lazada.com.ph/products/east-west-seeds-siling-labuyo-red-hot-f1-in-can-25-grams-i1820516201-s7728599830.html"),
 "rg-redhot": ("Floral biology of Red Hot F1 (C. frutescens × C. annuum)", "https://www.researchgate.net/publication/361656155_Floral_Biology_and_Pollination_of_Red_Hot_F1_Hybrid_Hot_Pepper_Capsicum_frutescens_x_C_annuum_in_the_Philippines"),
 "inq": ("Inquirer Lifestyle: the real siling labuyo (2021)", "https://lifestyle.inquirer.net/98865/siling-labuyo-chili-confusion-siling-tingala/"),
 "slowfood": ("Slow Food Ark of Taste: Siling labuyo", "https://www.fondazioneslowfood.com/en/ark-of-taste-slow-food/siling-labuyo-2/"),
 "wiki": ("Wikipedia: Siling labuyo", "https://en.wikipedia.org/wiki/Siling_labuyo"),
}
def cite(ks): return " · ".join(f'<a href="{S[k][1]}" target="_blank" rel="noopener">{e(S[k][0])}</a>' for k in ks)

# Each field only when published. heat: 1-5 from the seller's words (labuyo: measured SHU).
V = [
 dict(n="Siling labuyo", by="Native, open-pollinated", heat=5, heatw="Very hot, 80,000–100,000 SHU",
  look="Small and stubby, about 2.5 cm; fruits point up; red-orange, sometimes green", size=2.5, young="#5f9e3a", ripe="#d1452b", up=True,
  climate="Grows throughout the Philippines", ease="Easy to cultivate, even in pots in sunny spots; perennial; seed you save stays true",
  pros=["The native, very hot sili","Save your own seed","Lives for years in a pot"], cons=["Real seed is hard to find","Tiny fruit is slow to pick"],
  best="Sawsawan, home pots, saving seed", src=["inq","slowfood","wiki"], kw="siling labuyo seeds"),
 dict(n="Red Hot F1", by="East-West", heat=4, heatw="Highly pungent",
  look="7–9 cm; dark green turning bright red; upright plant", size=9, young="#2f6b2f", ripe="#e2342a", up=True,
  harvest="70–75 days after transplanting", disease="Tolerant to diseases", ease="Upright plant; sold as fine in 5-gallon pots", quality="Market-preferred, very productive",
  extra="A cross of Capsicum frutescens (the labuyo species) and C. annuum.",
  pros=["Very productive and market-preferred","Upright, fits a big pot","Disease tolerant"], cons=["Sellers give different harvest days","Saved seed will not grow true"],
  best="Pots and selling", src=["harbest","lz-redhot","rg-redhot"], kw="East West Red Hot F1 seeds"),
 dict(n="Pinatubo F1", by="Condor", heat=4, heatw="Very pungent",
  look="Long and heavy fruit", size=None, young=None, ripe="#c9302c",
  harvest="75–80 days after transplanting", climate="All season, lowland; stress-tolerant, especially in the rainy season",
  pros=["Handles the rainy season","All-season planting","Long, heavy, very hot fruit"], cons=["No disease claim published","Slower than most"],
  best="Rainy-season planting, hot sauce", src=["harbest"], kw="Condor Pinatubo F1 seeds"),
 dict(n="Ascent F1", heat=5, heatw="Extremely pungent",
  look="Thin, firm, uniform fruit that sits on top of the leaves", size=None, young=None, ripe="#b8241c", up=True,
  harvest="100 days after sowing (about 60–70 after transplanting)", ease="Fruit on top of the canopy for easy picking; early, strong branching", quality="Uniform, firm fruit; very good fruit setting",
  pros=["The hottest wording of any hybrid here","Easiest to pick","Very good fruit setting"], cons=["Thin fruit","No disease or season claim"],
  best="Hot sauce, chili oil", src=["harbest","da2"], kw="Ascent F1 hot pepper seeds"),
 dict(n="Cleopatra F1", heat=4, heatw="Very pungent",
  look="Smooth, uniform; bluish-green when young, red when ripe; spreading plant", size=None, young="#4d7f86", ripe="#d1352b",
  harvest="75–85 days after sowing (about 35–55 after transplanting)", disease="Resistant to viruses", quality="About 200 fruits per plant; uniform, smooth",
  pros=["Virus resistant","About 200 fruits per plant","Easy to recognise by its bluish-green young fruit"], cons=["Spreading plant needs room","No season claim"],
  best="Virus-prone gardens, big harvests", src=["harbest","da2"], kw="Cleopatra F1 hot pepper seeds"),
 dict(n="Taiwan Express", heat=4, heatw="Highly pungent",
  look="Pointed red fruit, 4–6 cm, 6–8 g; semi-spreading, very branchy", size=6, young="#4f8a35", ripe="#d6312a",
  harvest="106–113 days after sowing (about 66–83 after transplanting)", climate="Tolerates heat and humidity",
  pros=["Handles heat and humidity","Small red labuyo-like fruit","Very branchy plant"], cons=["Slowest to harvest here","Often mistaken for real labuyo"],
  best="Hot, humid places", src=["harbest","da2","inq"], kw="Taiwan Express chili seeds"),
 dict(n="Cordelia F1", by="Ramgo", heat=3, heatw="Apparent pungency",
  look="Glossy dark red, firm fruit; vigorous plant", size=None, young=None, ripe="#8e1b1b",
  harvest="50–55 days after transplanting", climate="Dry season, lowland", disease="Tolerant to aphids, leafminer, broad mites, bacterial wilt, virus and leaf spot", quality="Glossy, firm fruit",
  pros=["Widest pest and disease claims here","Fast: 50–55 days","Glossy, firm dark red fruit"], cons=["Dry season only","Milder than most here"],
  best="Gardens with insect pests", src=["rg-cordelia"], kw="Ramgo Cordelia F1 pepper"),
 dict(n="Portia Improved F1", by="Ramgo", heat=None, heatw=None,
  look="Glossy red when ripe; vigorous plant", size=None, young=None, ripe="#cf2f2a",
  harvest="50–55 days after transplanting", climate="Dry season, lowland", disease="Tolerant to bacterial wilt, leaf spot and anthracnose", quality="Good fruit setting; sold for fresh and dried market",
  pros=["The one sold for drying","Fast: 50–55 days","Anthracnose tolerance"], cons=["Dry season only","No virus claim"],
  best="Drying and chili flakes", src=["rg-portia"], kw="Ramgo Portia Improved F1 pepper"),
 dict(n="Hot Bird", by="Ramgo", heat=3, heatw="Balanced heat",
  look="Upright, compact plant; vibrant fruit color", size=None, young=None, ripe="#e0472f", up=True,
  harvest="70–75 days after transplanting", climate="All season, lowland", ease="Upright and space-efficient; made for gardens or containers", quality="Potential 1–2 kg per plant",
  pros=["Best fit for pots and balconies","All-season planting","Up to 1–2 kg per plant (seller)"], cons=["Only balanced heat","Needs steady watering and feeding"],
  best="Pots and small spaces", src=["rg-hotbird"], kw="Ramgo Hot Bird pepper seeds"),
]
SC = {'Siling labuyo': ((2, 0, 3, 3, 1), 'Grows throughout the Philippines, very hot, easy and perennial; no disease claim and tiny fruit.'), 'Red Hot F1': ((0, 1, 2, 2, 2), 'Productive, upright and disease tolerant, but no season or climate claim is published.'), 'Pinatubo F1': ((3, 0, 2, 0, 2), 'The best climate fit: all-season and stress-tolerant in the rainy season; no disease claim.'), 'Ascent F1': ((0, 0, 3, 2, 2), 'Hottest hybrid and easy to pick, but no climate or disease claim.'), 'Cleopatra F1': ((0, 2, 2, 0, 3), 'Virus resistant with about 200 fruits per plant, but no climate claim and a spreading plant.'), 'Taiwan Express': ((2, 0, 2, 0, 1), 'Tolerates heat and humidity, but the slowest to harvest and no disease claim.'), 'Cordelia F1': ((1, 3, 1, 1, 2), 'Widest pest and disease claims, but dry season only and milder heat.'), 'Portia Improved F1': ((1, 2, 0, 1, 2), 'Good for drying with three disease claims, but dry season only and no heat claim.'), 'Hot Bird': ((2, 0, 1, 3, 2), 'All-season and the easiest in pots, but only balanced heat and no disease claim.')}
for v in V: v['sc'], v['why'] = SC[v['n']]
V.sort(key=lambda v: (-(v['sc'][0]*2+sum(v['sc'][1:])), -v['sc'][0], -v['sc'][1], -v['sc'][2]))
for i,v in enumerate(V): v['rank'] = i+1; v['total'] = v['sc'][0]*2+sum(v['sc'][1:])
slug = lambda n: n.lower().replace(" ","-").replace(".","")
def heat(n): return (f'<span class="lb-heat" aria-label="Heat {n} of 5">{"●"*n}<i>{"●"*(5-n)}</i></span>') if n else ""

# criteria: which varieties have a published claim for each
CRIT = [("climate","🌦️","Climate"),("disease","🛡️","Disease"),("ease","🪴","Easy to grow"),("quality","⭐","Fruit quality")]
def chips(v): return "".join(f'<span class="lb-chip{"" if v.get(k) else " off"}" title="{t}">{ic} {t}</span>' for k,ic,t in CRIT)

NAMES = ["Climate","Disease","Heat","Easy to grow","Quality"]
def bars(v):
    return '<div class="lb-score">' + "".join(f'<div><span>{n}{" ×2" if i==0 else ""}</span><b>{"".join("<i class=on></i>" if k < sc else "<i></i>" for k in range(3))}</b></div>' for i,(n,sc) in enumerate(zip(NAMES, v["sc"]))) + f'<p class="lb-total">Score {v["total"]} / 18</p></div>'
def card(v):
    rows = [("Looks like", v["look"]), ("Heat", v.get("heatw")), ("Harvest", v.get("harvest")), ("Climate", v.get("climate")), ("Disease", v.get("disease")), ("Easy to grow", v.get("ease")), ("Quality", v.get("quality"))]
    dl = "".join(f"<div><dt>{a}</dt><dd>{e(b)}</dd></div>" for a,b in rows if b)
    by = f'<p class="lb-by">{e(v["by"])}</p>' if v.get("by") else ""
    ex = f'<p class="lb-extra">{e(v["extra"])}</p>' if v.get("extra") else ""
    return f'''<article class="lb-v" id="{slug(v["n"])}"><header><span class="lb-rank">#{v["rank"]}</span><div class="lb-hd"><h3>{e(v["n"])}</h3>{by}</div>{heat(v.get("heat"))}</header>
<p class="lb-why2"><b>Why #{v["rank"]}:</b> {e(v["why"])}</p>{bars(v)}{ex}<dl class="lb-spec">{dl}</dl>
<div class="lb-pc"><ul class="pro">{"".join("<li>"+e(x)+"</li>" for x in v["pros"])}</ul><ul class="con">{"".join("<li>"+e(x)+"</li>" for x in v["cons"])}</ul></div>
<p class="lb-best"><b>Best for:</b> {e(v["best"])}</p>
<footer><span class="lb-src">Source: {cite(v["src"])}</span><a class="lb-buy" href="https://shopee.ph/search?keyword={v["kw"].replace(" ","%20")}" target="_blank" rel="nofollow sponsored noopener">Find seeds on Shopee</a></footer></article>'''

# tell-them-apart lineup: fruit drawings, colored young->ripe where published
def fruit(color, w, up=False):
    return (f'<svg viewBox="0 0 100 28" style="width:{w}px;height:28px{";transform:rotate(-35deg)" if up else ""}" aria-hidden="true"><path d="M8 14 C 22 3, 75 6, 100 14 C 75 22, 22 25, 8 14 Z" fill="{color}"/><path d="M8 14 q -4 -1 -8 -9" stroke="#3d7a32" stroke-width="3" fill="none"/></svg>')
ID = [
 ("Siling labuyo","Tiny and stubby, points up","#5f9e3a","#d1452b",2.5,True),
 ("Taiwan Express","Small, pointed, red","#4f8a35","#d6312a",6,False),
 ("Red Hot F1","Longer, dark green to bright red","#2f6b2f","#e2342a",9,False),
 ("Cleopatra F1","Bluish-green when young, red when ripe","#4d7f86","#d1352b",None,False),
 ("Cordelia F1","Glossy, firm, dark red","#8e1b1b","#8e1b1b",None,False),
 ("Portia Improved F1","Glossy red when ripe","#cf2f2a","#cf2f2a",None,False),
 ("Pinatubo F1","Long and heavy","#c9302c","#c9302c",None,False),
 ("Ascent F1","Thin and uniform, sits on top of the leaves","#b8241c","#b8241c",None,True),
 ("Hot Bird","Upright, compact plant; vibrant color","#e0472f","#e0472f",None,True),
]
idrows = "".join(f'''<div class="lb-id"><div class="lb-fr">{(fruit(y, 34 + (s or 7)*12, up) + "<span>→</span>") if y!=r else ""}{fruit(r, 34 + (s or 7)*12, up)}</div><div><b>{e(n)}</b><span>{e(t)}{f" · about {s:g} cm" if s and n!="Pinatubo F1" else ""}</span></div></div>''' for n,t,y,r,s,up in ID)

PICKS = [
 ("🏆","Best overall","Siling labuyo","Grows throughout the Philippines, very hot, easy to grow and lives for years."),
 ("🧬","Best hybrid","Pinatubo F1","All-season and stress-tolerant in the rainy season, with very pungent fruit."),
 ("🌧️","Rainy season","Pinatubo F1","The only one sold as stress-tolerant in the rainy season."),
 ("🛡️","Disease and pests","Cordelia F1","Claims tolerance to six problems, including aphids, broad mites and virus. Cleopatra F1 if virus is your main problem."),
 ("🔥","Hottest","Ascent F1","\"Extremely pungent\". For a native, seed-saving choice: siling labuyo."),
 ("🪴","Pots and balconies","Hot Bird","Upright and space-efficient, sold for containers. Red Hot F1 for a bigger pot."),
 ("🌡️","Hot, humid places","Taiwan Express","Sold as heat- and humidity-tolerant."),
 ("🧺","Selling","Red Hot F1","Market-preferred and very productive."),
 ("☀️","Drying","Portia Improved F1","Sold for the dried market."),
 ("⚡","Fastest stated harvest","Cordelia F1 / Portia Improved F1","50–55 days after transplanting."),
]
picks = "".join(f'<div class="lb-pick"><span class="lb-ic" aria-hidden="true">{ic}</span><div><p class="lb-u">{e(u)}</p><p class="lb-w">{"".join(f"<a href=\"#{slug(x.strip())}\">{e(x.strip())}</a>" for x in w.split("/")) if "/" not in w else " / ".join(f"<a href=\"#{slug(x.strip())}\">{e(x.strip())}</a>" for x in w.split("/"))}</p><p class="lb-why">{e(why)}</p></div></div>' for ic,u,w,why in PICKS)

def trow(v):
    tick = lambda k: "✓" if v.get(k) else ""
    return f'<tr><td>{v["rank"]}</td><td><a href="#{slug(v["n"])}">{e(v["n"])}</a></td><td>{v["total"]}</td><td>{e(v.get("heatw") or "")}</td><td>{e(v.get("harvest","").split(" (")[0])}</td><td>{e(v.get("climate") or "")}</td><td>{e(v.get("disease") or "")}</td><td>{tick("ease")}</td><td>{e(v["best"])}</td></tr>'

faq = [
 ("What is the best siling labuyo variety in the Philippines?","Native siling labuyo ranks first: it grows throughout the Philippines, is very hot, easy to grow and lives for years. The best hybrid is Pinatubo F1, sold for all seasons and as stress-tolerant in the rainy season."),
 ("Is Red Hot F1 a real siling labuyo?","It is a hybrid of Capsicum frutescens, the species of siling labuyo, and C. annuum. Its fruit (7–9 cm) is longer than native labuyo (about 2.5 cm)."),
 ("How do I know if it is real siling labuyo?","Real labuyo is small and stubby, about 2.5 cm, with fruits pointing up. Long, slender, shiny red chilies sold as labuyo are usually Taiwan chili."),
 ("Which hot pepper grows best in the rainy season?","Pinatubo F1 is sold as stress-tolerant especially in the rainy season. Taiwan Express is sold as heat- and humidity-tolerant. Ramgo lists Cordelia and Portia for the dry season."),
 ("Can I save seeds from hybrid sili?","Plants from saved F1 seed do not grow true. Siling labuyo is open-pollinated, so its seed does."),
]
faq_html = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q,a in faq)
faq_ld = json.dumps({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faq]})

cr_os = 'Photo: <a href="https://commons.wikimedia.org/wiki/File:Capsicum_%27Siling_Labuyo%27_%28Mindanao%2C_Philippines%29_1.jpg" target="_blank" rel="noopener">Obsidian Soul</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, cropped'
cr_os2 = cr_os.replace("_1.jpg","_2.jpg")
TITLE = "Best Siling Labuyo and Hot Pepper Varieties in the Philippines (2026)"
DESC = "The best siling labuyo and hot pepper varieties for Philippine weather: rainy-season, disease-tolerant, hottest and pot-friendly picks, and how to tell each apart."
body = f'''<section class="hero"><div class="wrap"><p class="crumbs"><a href="/">Home</a> › <a href="/guides/">Guides</a> › Siling labuyo</p><span class="grade-badge">Hot pepper</span>
<h1>Best siling labuyo and hot pepper varieties in the Philippines</h1>
<p class="lead">Nine labuyo-type varieties ranked by climate, disease tolerance, heat, ease of growing and fruit quality, with how to tell each one apart.</p>
<p class="meta">Updated December 14, 2026</p>
<p class="disc-top">Buttons to Shopee may become affiliate links. We may earn a small commission at no extra cost to you. <a href="/disclosure/">Disclosure</a>.</p>
<figure class="lb-fig"><img src="/pics/cover-sili.jpg" alt="Siling labuyo fruits on the plant" width="1200" height="630"><figcaption>{cr_os}</figcaption></figure></div></section>
<div class="wrap">
<nav class="toc" aria-label="Contents"><strong>In this guide</strong><ol><li><a href="#answer">Quick answer</a></li><li><a href="#picks">Best for each need</a></li><li><a href="#apart">How to tell them apart</a></li><li><a href="#compare">How we compared</a></li><li><a href="#varieties">Ranking: best to last</a></li><li><a href="#faq">FAQ</a></li><li><a href="#table">Comparison table</a></li><li><a href="#sources">Sources</a></li></ol></nav>

<section class="answer prose" id="answer"><span class="kicker">Quick answer</span><p><b>Siling labuyo</b> ranks first: it grows throughout the Philippines, is very hot and easy to grow. The best hybrid is <b>Pinatubo F1</b>, all-season and stress-tolerant in the rainy season. Then <b>Hot Bird</b> for pots and <b>Cordelia F1</b> for disease and pests.</p></section>

<h2 id="picks">Best for each need</h2><div class="lb-picks">{picks}</div>

<h2 id="apart">How to tell them apart</h2>
<p class="prose">Real siling labuyo is small and stubby, and its fruits point up. Most "labuyo" in the market is longer Taiwan chili. Hybrids are bigger still. Young fruit on the left, ripe fruit on the right.</p>
<div class="lb-ids">{idrows}</div>
<figure class="lb-fig"><img src="/pics/labuyo.jpg" alt="Real siling labuyo: small fruits pointing up" width="1200" height="630" loading="lazy"><figcaption>Real siling labuyo. {cr_os2}</figcaption></figure>

<h2 id="compare">How we compared</h2>
<div class="lb-crit prose"><p><b>🌦️ Climate:</b> season, rain, heat and humidity tolerance.</p><p><b>🛡️ Disease:</b> the pests and diseases each is sold as tolerant to.</p><p><b><span style="color:#d9481c">●</span> Heat:</b> the seller's own word, from balanced to extremely pungent. Only labuyo has a measured figure.</p><p><b>🪴 Easy to grow:</b> plant shape, pot fit, easy picking.</p><p><b>⭐ Fruit quality:</b> uniformity, gloss, firmness and fruit count.</p>
<p>Each is scored 0–3 per trait from what is published, climate counted twice because our rains and heat matter most. A trait with nothing published scores 0.</p><p class="muted small">Every claim is the seller's or the source's. No one has grown all nine side by side.</p></div>

<h2 id="varieties">Ranking: best to last</h2><div class="lb-vs">{"".join(card(v) for v in V)}</div>

<h2 id="before">Before you buy</h2>
<ul class="lb-tips prose"><li><b>Rainy season:</b> pick Pinatubo F1 or Taiwan Express; Cordelia and Portia are sold for the dry season.</li>
<li><b>Packet days:</b> "after sowing" counts about 30–40 days more than "after transplanting" (the DA transplants at 30–40 days).</li>
<li><b>Saving seed:</b> only siling labuyo grows true from saved seed.</li>
<li>Planting steps: <a href="/plant/">how to plant sili</a>.</li></ul>

<h2 id="faq">FAQ</h2><div class="faq prose">{faq_html}</div>

<h2 id="table">Comparison table</h2>
<div class="table-wrap"><table><thead><tr><th>#</th><th>Variety</th><th>Score</th><th>Heat</th><th>Harvest</th><th>Climate</th><th>Disease</th><th>Easy to grow</th><th>Best for</th></tr></thead><tbody>{"".join(trow(v) for v in V)}</tbody></table></div>

<h2 id="related">Related guides</h2><div class="cards">
<a class="card pc" href="/vs/"><img src="/pics/cover-vs.jpg" alt="Siling pangsigang, whole and sliced" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">Compare</span><h3>Siling labuyo vs siling haba</h3><p>Size, heat and kitchen use.</p><span class="go">Read guide →</span></div></a>
<a class="card pc" href="/plant/"><img src="/pics/cover-plant.jpg" alt="Siling labuyo, a closer look" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">How to</span><h3>How to plant sili</h3><p>Season, soil, spacing and problems.</p><span class="go">Read guide →</span></div></a></div>

<div class="disc prose" id="sources"><h2>Sources</h2><ul class="lb-srcs">{"".join(f'<li><a href="{u}" target="_blank" rel="noopener">{e(t)}</a></li>' for t,u in S.values())}</ul>
<p>Checked December 14, 2026. Read the seed packet before you buy.</p></div></div>'''

CSS = '''
/* 14 Dec 2026: best-siling-labuyo post */
.lb-fig{margin:18px auto;max-width:860px}.lb-fig img{width:100%;height:auto;border-radius:14px;display:block}.lb-fig figcaption{font-size:12.5px;color:var(--muted);text-align:center;margin-top:6px}
.lb-picks{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;margin:14px 0}
.lb-pick{display:flex;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;box-shadow:var(--shadow)}
.lb-ic{font-size:26px;line-height:1}.lb-u{margin:0;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.lb-w{margin:2px 0 4px;font-size:18px;font-weight:800}.lb-w a{color:#c0392b;text-decoration:none}.lb-why{margin:0;font-size:14px;line-height:1.45}
.lb-ids{background:#fbf7f0;border-radius:16px;padding:8px 14px;margin:12px 0}
.lb-id{display:grid;grid-template-columns:minmax(150px,46%) 1fr;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #eee4d6}.lb-id:last-child{border:0}
.lb-fr{display:flex;align-items:center;gap:6px;color:#b0a08a}.lb-id b{display:block;font-size:15px}.lb-id div>span{font-size:13.5px;color:#5d6b60}
.lb-crit p{margin:6px 0}
.lb-vs{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;margin:12px 0}
.lb-v{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px;box-shadow:var(--shadow);display:flex;flex-direction:column}
.lb-v header{display:flex;gap:10px;align-items:flex-start}.lb-hd{flex:1}.lb-rank{background:#2f7d46;color:#fff;font-weight:800;border-radius:10px;padding:4px 9px;font-size:16px}
.lb-why2{margin:10px 0 6px;font-size:14px}.lb-score{display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;background:#f6f9f3;border-radius:12px;padding:10px 12px}.lb-score div{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:#4d5a50}.lb-score b{display:flex;gap:3px}.lb-score i{width:14px;height:8px;border-radius:4px;background:#dfe6dc}.lb-score i.on{background:#2f7d46}.lb-total{grid-column:1/-1;margin:4px 0 0;font-weight:700;font-size:13px;color:#2f6b3f}.lb-v h3{margin:0;font-size:20px}.lb-by{margin:2px 0 0;font-size:13px;color:var(--muted)}
.lb-heat{font-size:15px;white-space:nowrap;color:#d9481c;letter-spacing:1px}.lb-heat i{font-style:normal;color:#e6dccf}
.lb-extra{margin:8px 0 0;padding:8px 12px;background:#fdf1ee;border-radius:10px;font-size:13.5px;color:#8a2c1d}
.lb-spec{margin:10px 0}.lb-spec div{display:grid;grid-template-columns:96px 1fr;gap:8px;padding:5px 0;border-bottom:1px dashed var(--line)}.lb-spec dt{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);padding-top:2px}.lb-spec dd{margin:0;font-size:14px}
.lb-v ul{margin:0;padding:0;list-style:none;font-size:14px;line-height:1.45}.lb-v li{position:relative;padding-left:20px;margin:3px 0}
.lb-pc{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px}
ul.pro li:before{content:"✓";position:absolute;left:0;color:#2f7d46;font-weight:700}ul.con li:before{content:"✕";position:absolute;left:0;color:#b4532a;font-weight:700}
.lb-best{margin:10px 0;font-size:14px}
.lb-v footer{margin-top:auto;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px}
.lb-src{font-size:12px;color:var(--muted)}.lb-src a{color:var(--muted)}
.lb-buy{font-size:13px;font-weight:700;padding:7px 12px;border-radius:10px;background:#ee4d2d;color:#fff;text-decoration:none}
.lb-tips li{margin:6px 0}.lb-srcs{columns:2;font-size:14px}
@media(max-width:600px){.lb-pc{grid-template-columns:1fr}.lb-srcs{columns:1}.lb-vs,.lb-picks{grid-template-columns:1fr}.lb-id{grid-template-columns:1fr}}
'''
cs = os.path.join(W,"style.css"); s = open(cs).read()
if "/* 14 Dec 2026: best-siling-labuyo post */" in s: s = s[:s.index("\n/* 14 Dec 2026: best-siling-labuyo post */")]
open(cs,"w").write(s + CSS)
head = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{e(TITLE)}</title><meta name="description" content="{e(DESC)}">'
        f'<link rel="canonical" href="https://binhiguide.com/best-siling-labuyo/"><meta property="og:title" content="{e(TITLE)}"><meta property="og:description" content="{e(DESC)}"><meta property="og:image" content="https://binhiguide.com/pics/cover-sili.jpg"><meta property="og:type" content="article">'
        f'<script type="application/ld+json">{faq_ld}</script><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"></head>')
os.makedirs(os.path.join(W,"best-siling-labuyo"), exist_ok=True)
open(os.path.join(W,"best-siling-labuyo/index.html"),"w").write(head + "<body>" + header("") + "<main>" + body + "</main>" + foot("") + "</body></html>")
print("ok", len(V))
