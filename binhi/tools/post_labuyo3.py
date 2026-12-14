import os, sys, json, html as H
W = sys.argv[1]
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "gen.py")).read().split("# 1) every existing page")[0], ns)
header, foot = ns["header"], ns["foot"]; e = H.escape
CTA = "https://shopee.ph/"   # generic for now; Max swaps in each variety's affiliate link (data-variety)
S = {
 "harbest": ("Harbest seed catalogue (2026)", "https://www.harbest.com.ph/_files/ugd/318971_7b529b827d1f49d594865de7c5bc7210.pdf"),
 "da2": ("DA Region 2 pepper production guide", "https://cagayanvalley.da.gov.ph/wp-content/uploads/2018/02/Pepper.pdf"),
 "rg-cordelia": ("Ramgo: Cordelia F1", "https://www.ramgoseeds.com/pepper-hot/cordelia-f1"),
 "rg-portia": ("Ramgo: Portia Improved F1", "https://www.ramgoseeds.com/pepper-hot/portia-improved-f1"),
 "rg-hotbird": ("Ramgo: Pepper Upright Hot Bird", "https://www.ramgoseeds.com/seeds/pepper-upright-hot-bird"),
 "ew-py": ("East-West Seed: Piquante Yellow F1", "https://www.eastwestseed.com/variety/piquante-yellow-f1/"),
 "mb-piq": ("East-West's Piquante chillies (2017)", "https://news.agropages.com/News/NewsDetail---24744.htm"),
 "agmag": ("Agriculture Magazine: Red Hot and Super Heat (2020)", "https://www.agriculture.com.ph/2020/05/29/do-you-want-to-be-a-red-hot-millionaire/"),
 "allied": ("Allied Botanical (Condor) pepper range", "https://alliedbotanical.com/project/pepper/"),
 "lz-redhot": ("Lazada listing: Red Hot F1", "https://www.lazada.com.ph/products/east-west-seeds-siling-labuyo-red-hot-f1-in-can-25-grams-i1820516201-s7728599830.html"),
 "uplb": ("Deyto & Cervancia: Red Hot F1 (C. frutescens × C. annuum)", "https://pas.uplb.edu.ph/?p=4031"),
 "grower": ("Grower report: Red Hot F1 (2018)", "https://healthyfarmer.blogspot.com/2018/01/red-hot-pepper-f1-problem-review.html"),
 "inq": ("Inquirer Lifestyle: the real siling labuyo (2021)", "https://lifestyle.inquirer.net/98865/siling-labuyo-chili-confusion-siling-tingala/"),
 "slowfood": ("Slow Food Ark of Taste: Siling labuyo", "https://www.fondazioneslowfood.com/en/ark-of-taste-slow-food/siling-labuyo-2/"),
 "wiki": ("Wikipedia: Siling labuyo", "https://en.wikipedia.org/wiki/Siling_labuyo"),
}
def cite(ks): return ", ".join(f'<a href="{S[k][1]}" target="_blank" rel="noopener">{e(S[k][0])}</a>' for k in ks)
# sc = (climate, disease, easy to grow, fruit quality, pungency) /10 ; est = set of indexes that are our estimates
V = [
 dict(n="Siling labuyo", by="Native", seed="Heirloom · OPV", sc=(9,6,9,5,9), est={1},
  uniq="The true native labuyo: tiny fruits that point up",
  spec=[("Size","2.5 × 0.75 cm"),("Heat","80,000–100,000 SHU"),("Plant","Perennial, about 1 m"),("Climate","Grows throughout the Philippines")],
  pros=["Made for our climate","Very hot","Save your own seed; lives for years"], cons=["Real seed is hard to find","Tiny fruit, slow to pick"],
  verdict="Best all-round for home growers: native, very hot, easy and free to replant.",
  photo=("/pics/labuyo.jpg","Siling labuyo fruits pointing up on the plant",'Photo: <a href="https://commons.wikimedia.org/wiki/File:Capsicum_%27Siling_Labuyo%27_%28Mindanao%2C_Philippines%29_2.jpg" target="_blank" rel="noopener">Obsidian Soul</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>'),
  src=["inq","slowfood","wiki"]),
 dict(n="Piquante Yellow F1", by="East-West", seed="F1 hybrid · habanero type", sc=(8,5,7,8,10), est={1},
  uniq="Yellow habanero type: about three times hotter than Red Hot, very aromatic",
  spec=[("Size","4.5 × 3.3 cm, 10–13 g"),("Color","Light green → bright yellow, glossy"),("Harvest","80–90 days after transplanting"),("Climate","Lowland, rainy and cool season")],
  pros=["Hottest in this list","Fruit shaded from sun scald by thick leaves","Sauce, powder and flakes"], cons=["Big, thin-walled fruit, unlike labuyo","Slower harvest"],
  verdict="The pick for extreme heat and hot sauce, including in the rainy season.",
  draw=dict(color="#f2c230", young="#9cc96b", up=False, length=0.55, n=5, fat=True), src=["ew-py","mb-piq"]),
 dict(n="Pinatubo F1", by="Condor", seed="F1 hybrid", sc=(9,5,6,7,8), est={1,2},
  uniq="Sold as stress-tolerant, especially in the rainy season",
  spec=[("Fruit","Long and heavy"),("Harvest","75–80 days after transplanting"),("Climate","All season, lowland"),("Use","Fresh or processing")],
  pros=["Handles the rainy season","Plant any time of year","Long, heavy, very hot fruit"], cons=["Slower: 75–80 days"],
  verdict="The safest hybrid for the rainy season and year-round planting.",
  draw=dict(color="#c9302c", up=False, length=1.5, n=3), src=["harbest","allied"]),
 dict(n="Piquante Red", by="East-West", seed="Habanero type", sc=(8,5,7,7,10), est={1},
  uniq="Red habanero type, about three times hotter than Red Hot",
  spec=[("Size","4.5 × 3 cm"),("Color","Light green → bright red"),("Harvest","75–85 days after transplanting"),("Climate","Wet and dry season")],
  pros=["Extreme heat","Wet and dry season","Strong plant vigor"], cons=["Only 100–120 fruits per kilo","Not a labuyo shape"],
  verdict="Extreme heat for sauces, in any season.",
  draw=dict(color="#d6312a", young="#9cc96b", up=False, length=0.55, n=5, fat=True), src=["mb-piq"]),
 dict(n="Super Heat F1", by="East-West", seed="F1 hybrid", sc=(8,5,6,7,8), est={1,2},
  uniq="Grows in lowland, upland and rainfed areas",
  spec=[("Heat","Almost the same as Red Hot"),("Yield","High yielding"),("Climate","Lowland, upland, rainfed"),("Note","Still needs water")],
  pros=["Widest area fit: lowland to upland","High yielding","Red Hot-level heat"], cons=["Needs steady water"],
  verdict="A strong Red Hot alternative for upland and rainfed farms.",
  draw=dict(color="#d9342b", up=False, length=1.1, n=5), src=["agmag"]),
 dict(n="Hot Bird", by="Ramgo", seed="OPV", sc=(7,5,9,8,6), est={1},
  uniq="Upright and space-efficient, made for containers",
  spec=[("Plant","Upright, compact"),("Yield","1–2 kg per plant"),("Harvest","70–75 days after transplanting"),("Climate","All season, lowland")],
  pros=["Best for pots and balconies","All-season planting","Up to 1–2 kg per plant"], cons=["Only balanced heat","Needs steady watering and feeding"],
  verdict="The best choice for pots and small spaces.",
  draw=dict(color="#e0472f", up=True, length=0.9, n=5), src=["rg-hotbird"]),
 dict(n="Tinghala", by="Condor", seed="OPV", sc=(7,5,7,7,7), est={0,1,2,4},
  uniq="Common in wet markets in place of real labuyo",
  spec=[("Fruit","Uniform red"),("Yield","High yield"),("Cross","C. frutescens × C. annuum"),("Seed","Open-pollinated")],
  pros=["High yield","Uniform red fruit","Save your own seed"], cons=["Easily confused with labuyo"],
  verdict="A productive, seed-saving red chili for markets.",
  draw=dict(color="#d33a2c", up=True, length=0.8, n=6), src=["inq","allied"]),
 dict(n="Taiwan Express", by="", seed="OPV", sc=(8,5,6,6,8), est={1,2},
  uniq="Small, pointed red chili that tolerates heat and humidity",
  spec=[("Size","4–6 cm, 6–8 g"),("Plant","Semi-spreading, very branchy"),("Harvest","106–113 days after sowing"),("Climate","Heat and humidity tolerant")],
  pros=["Handles heat and humidity","Labuyo-like small red fruit"], cons=["Slowest to harvest","Easily confused with labuyo"],
  verdict="Good for hot, humid places if you can wait for the harvest.",
  draw=dict(color="#d6312a", up=False, length=0.8, n=6), src=["harbest","inq"]),
 dict(n="Red Hot F1", by="East-West", seed="F1 hybrid", sc=(5,6,8,8,8),
  uniq="The market's most preferred hot pepper; a labuyo × annuum cross",
  spec=[("Size","7–9 cm"),("Color","Dark green → bright red"),("Harvest","60–75 days after transplanting"),("Climate","Best in the dry season")],
  pros=["Most preferred in the market","Upright, fits a 5-gallon pot","Fresh sawsawan or processing"], cons=["Fruit fungus in wet, humid weather (grower report)"],
  verdict="The proven market variety. Plant it for a dry-season harvest.",
  draw=dict(color="#e2342a", young="#2f6b2f", up=False, length=1.2, n=4), src=["harbest","agmag","lz-redhot","uplb","grower"]),
 dict(n="Cleopatra F1", by="", seed="F1 hybrid", sc=(5,7,5,9,8), est={0},
  uniq="About 200 fruits per plant, bluish-green when young",
  spec=[("Fruit","Smooth, uniform"),("Color","Bluish-green → red"),("Harvest","75–85 days after sowing"),("Disease","Resistant to viruses")],
  pros=["Heaviest cropper","Virus resistant"], cons=["Spreading plant needs room"],
  verdict="The pick for big harvests where virus is common.",
  draw=dict(color="#d1352b", young="#4d7f86", up=False, length=1.0, n=6), src=["harbest"]),
 dict(n="Ascent F1", by="", seed="F1 hybrid", sc=(5,5,7,8,9), est={0,1},
  uniq="Fruit held on top of the leaves for easy picking",
  spec=[("Fruit","Thin, firm, uniform"),("Plant","Early, semi-spreading, strong branching"),("Harvest","100 days after sowing"),("Heat","Extremely pungent")],
  pros=["Easiest to pick","Very hot","Very good fruit setting"], cons=["Thin fruit"],
  verdict="Fast picking and strong heat for sauce makers.",
  draw=dict(color="#b8241c", up=True, length=1.0, n=6), src=["harbest"]),
 dict(n="Cordelia F1", by="Ramgo", seed="F1 hybrid", sc=(5,9,6,7,6),
  uniq="The widest pest and disease claims: aphids, mites, leafminer, wilt, virus, leaf spot",
  spec=[("Fruit","Glossy, firm, dark red"),("Harvest","50–55 days after transplanting"),("Climate","Dry season, lowland"),("Plant","Vigorous")],
  pros=["Most pest and disease tolerant","Fast: 50–55 days"], cons=["Dry season only","Milder than most here"],
  verdict="The pick for gardens hit by insects and disease, in the dry season.",
  draw=dict(color="#8e1b1b", up=False, length=1.1, n=4), src=["rg-cordelia"]),
 dict(n="Portia Improved F1", by="Ramgo", seed="F1 hybrid", sc=(5,6,6,7,6), est={4},
  uniq="Sold for both the fresh and the dried chili market",
  spec=[("Fruit","Glossy red"),("Harvest","50–55 days after transplanting"),("Climate","Dry season, lowland"),("Disease","Wilt, leaf spot, anthracnose")],
  pros=["Good for drying and flakes","Fast: 50–55 days"], cons=["Dry season only"],
  verdict="The one to grow for dried chili and flakes.",
  draw=dict(color="#cf2f2a", up=False, length=1.1, n=4), src=["rg-portia"]),
]
WT = (2,1,1,1,1)
for v in V:
    v.setdefault("est", set())
    v["total"] = round(sum(w*x for w,x in zip(WT, v["sc"])) / sum(WT), 1)
V.sort(key=lambda v: (-v["total"], -v["sc"][0], -v["sc"][1], -v["sc"][3], -v["sc"][4]))
for i,v in enumerate(V): v["rank"] = i+1
N = len(V)
slug = lambda n: n.lower().replace(" ","-").replace(".","")
NAMES = ["Climate","Disease","Easy to grow","Quality","Pungency"]
def dash(x, est=False):
    k = int(round(x)); return f'<span class="lb-dash{" est" if est else ""}">' + '<i class="on"></i>'*k + '<i></i>'*(10-k) + f'</span><em>{x:g}/10</em>'

def illus(d, name):
    fr = ""; n = d["n"]; L = 70*d["length"]; th = 15 if d.get("fat") else 8
    for i in range(n):
        x = 70 + i*(520/max(n-1,1)); y = 150 + (i%2)*18
        ang = -150 if d["up"] else 70 + (i%3)*8
        col = d.get("young") if (d.get("young") and i%3==0) else d["color"]
        fr += (f'<g transform="translate({x:.0f} {y}) rotate({ang})"><path d="M0 0 C {L*0.15:.0f} -{th}, {L*0.8:.0f} -{th*0.8:.0f}, {L:.0f} 0 C {L*0.8:.0f} {th*0.8:.0f}, {L*0.15:.0f} {th}, 0 0 Z" fill="{col}"/>'
               f'<path d="M0 0 q -6 -2 -12 -10" stroke="#3d7a32" stroke-width="4" fill="none" stroke-linecap="round"/></g>')
    leaves = "".join(f'<ellipse cx="{60+i*95}" cy="{118+(i%2)*40}" rx="46" ry="16" transform="rotate({-20 if i%2 else 18} {60+i*95} {118+(i%2)*40})" fill="{"#5c9a46" if i%2 else "#4b8a3a"}"/>' for i in range(7))
    return (f'<svg viewBox="0 0 660 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of {e(name)}"><rect width="660" height="300" fill="#eef5ea"/>'
            f'<path d="M20 140 C 200 110, 420 170, 640 130" stroke="#3d7a32" stroke-width="7" fill="none"/>{leaves}{fr}</svg>')

def card(v):
    if v.get("photo"):
        img, alt, cr = v["photo"]; media = f'<figure class="lb-media"><img src="{img}" alt="{e(alt)}" width="1200" height="630" loading="lazy"><figcaption>{cr}</figcaption></figure>'
    else:
        media = f'<figure class="lb-media">{illus(v["draw"], v["n"])}<figcaption>Illustration</figcaption></figure>'
    scores = "".join(f'<div class="lb-row"><span>{NAMES[i]}</span>{dash(v["sc"][i], i in v["est"])}</div>' for i in range(5))
    spec = "".join(f'<li><b>{a}</b> {e(b)}</li>' for a,b in v["spec"])
    by = (e(v["by"]) + " · ") if v["by"] else ""
    return f'''<article class="lb-v" id="{slug(v["n"])}">
<div class="lb-a">{media}</div>
<div class="lb-b"><header><span class="lb-rank">#{v["rank"]}</span><div><h3>{e(v["n"])}</h3><p class="lb-by">{by}<span class="lb-seed">{e(v["seed"])}</span></p></div><div class="lb-ov"><b>{v["total"]:.1f}</b><span>/10</span></div></header>
<p class="lb-uniq">{e(v["uniq"])}</p><ul class="lb-spec">{spec}</ul>
<div class="lb-pc"><ul class="pro">{"".join("<li>"+e(x)+"</li>" for x in v["pros"])}</ul><ul class="con">{"".join("<li>"+e(x)+"</li>" for x in v["cons"])}</ul></div></div>
<div class="lb-c"><div class="lb-score">{scores}</div><p class="lb-verdict"><b>Verdict:</b> {e(v["verdict"])}</p>
<a class="lb-cta" href="{CTA}" data-variety="{slug(v["n"])}" target="_blank" rel="nofollow sponsored noopener">Check price on Shopee</a><p class="lb-src">Source: {cite(v["src"])}</p></div></article>'''

def mini(v):
    k = int(round(v["total"]))
    return f'<a class="lb-mini" href="#{slug(v["n"])}"><span class="lb-rank s">#{v["rank"]}</span><span class="lb-mn">{e(v["n"])}<small>{e(v["uniq"])}</small></span><span class="lb-dash s">{"<i class=on></i>"*k}{"<i></i>"*(10-k)}</span><b>{v["total"]:.1f}</b></a>'
T = {v["n"]: f'{v["total"]:.1f}' for v in V}
faq = [
 ("What is the best siling labuyo variety in the Philippines?", f"Native siling labuyo ranks first ({T['Siling labuyo']}/10): it grows throughout the Philippines, is very hot, easy to grow and lives for years. The hottest is Piquante Yellow F1, and the best hybrid for the rainy season is Pinatubo F1."),
 ("What is the hottest sili variety in the Philippines?", "East-West's Piquante Yellow F1 and Piquante Red, habanero types claimed to be about three times hotter than Red Hot F1."),
 ("How do I know if it is real siling labuyo?", "Real labuyo is small and stubby, about 2.5 cm, with fruits pointing up. Long, slender, shiny red chilies sold as labuyo are usually Taiwan chili; tingala is also common in markets."),
 ("Which hot pepper grows best in the rainy season?", "Pinatubo F1 (stress-tolerant especially in the rainy season), Piquante Yellow F1 and Piquante Red (wet season), and Super Heat F1 (rainfed areas). Red Hot F1 does best in the dry season."),
 ("Which are open-pollinated or heirloom?", "Siling labuyo is a native heirloom; Tinghala, Taiwan Express and Hot Bird are open-pollinated. Their saved seed grows true. The rest are F1 hybrids: buy new seed each season."),
]
faq_html = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q,a in faq)
faq_ld = json.dumps({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faq]})
def trow(v): return f'<tr><td>{v["rank"]}</td><td><a href="#{slug(v["n"])}">{e(v["n"])}</a></td><td><b>{v["total"]:.1f}</b></td>' + "".join(f'<td>{x:g}</td>' for x in v["sc"]) + f'<td>{e(v["seed"])}</td></tr>'
cr_os = 'Photo: <a href="https://commons.wikimedia.org/wiki/File:Capsicum_%27Siling_Labuyo%27_%28Mindanao%2C_Philippines%29_1.jpg" target="_blank" rel="noopener">Obsidian Soul</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, cropped'
TITLE = "Best Siling Labuyo and Hot Pepper Varieties in the Philippines, Ranked (2026)"
DESC = f"{N} siling labuyo and hot pepper varieties ranked out of 10 for Philippine climate, disease tolerance, ease of growing, fruit quality and heat, with pros, cons and verdicts."
body = f'''<section class="hero"><div class="wrap"><p class="crumbs"><a href="/">Home</a> › <a href="/guides/">Guides</a> › Siling labuyo</p><span class="grade-badge">Ranked</span>
<h1>Best siling labuyo and hot pepper varieties in the Philippines, ranked</h1>
<p class="lead">{N} hot pepper varieties scored out of 10 for our climate, disease tolerance, ease of growing, fruit quality and heat.</p>
<p class="meta">Updated December 14, 2026</p>
<p class="disc-top">Buttons to Shopee may become affiliate links. We may earn a small commission at no extra cost to you. <a href="/disclosure/">Disclosure</a>.</p></div></section>
<div class="wrap lb-wide">
<section class="answer" id="answer"><span class="kicker">Quick answer</span><p><b>Siling labuyo</b> ranks first ({T['Siling labuyo']}/10): native, very hot and easy to grow. For extreme heat, <b>Piquante Yellow F1</b>; for the rainy season, <b>Pinatubo F1</b>; for pots, <b>Hot Bird</b>; for pests and disease, <b>Cordelia F1</b>.</p></section>
<h2 id="ranking">The ranking</h2><div class="lb-minis">{"".join(mini(v) for v in V)}</div>
<p class="muted small">Scores come from seller, DA, research and grower information; climate counts twice. Striped bars are our estimates.</p>
<div class="lb-vs">{"".join(card(v) for v in V)}</div>
<div class="prose"><h2 id="before">Before you buy</h2>
<ul class="lb-tips"><li><b>Rainy season:</b> Pinatubo F1, Piquante F1 or Super Heat F1. Red Hot, Cordelia and Portia do best in the dry season.</li>
<li><b>Packet days:</b> "after sowing" counts about 30–40 days more than "after transplanting".</li>
<li><b>Saving seed:</b> only heirloom and open-pollinated varieties grow true from saved seed.</li>
<li>Planting steps: <a href="/plant/">how to plant sili</a>.</li></ul>
<h2 id="faq">FAQ</h2><div class="faq">{faq_html}</div></div>
<h2 id="table">Comparison table</h2>
<div class="table-wrap"><table><thead><tr><th>#</th><th>Variety</th><th>Overall</th><th>Climate</th><th>Disease</th><th>Easy</th><th>Quality</th><th>Heat</th><th>Seed</th></tr></thead><tbody>{"".join(trow(v) for v in V)}</tbody></table></div>
<h2 id="related">Related guides</h2><div class="cards">
<a class="card pc" href="/vs/"><img src="/pics/cover-vs.jpg" alt="Siling pangsigang, whole and sliced" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">Compare</span><h3>Siling labuyo vs siling haba</h3><p>Size, heat and kitchen use.</p><span class="go">Read guide →</span></div></a>
<a class="card pc" href="/plant/"><img src="/pics/cover-plant.jpg" alt="Siling labuyo, a closer look" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">How to</span><h3>How to plant sili</h3><p>Season, soil, spacing and problems.</p><span class="go">Read guide →</span></div></a></div>
<div class="disc prose" id="sources"><h2>Sources</h2><ul class="lb-srcs">{"".join(f'<li><a href="{u}" target="_blank" rel="noopener">{e(t)}</a></li>' for t,u in S.values())}</ul>
<p>Checked December 14, 2026. Read the seed packet before you buy.</p></div></div>'''

CSS = '''
/* 14 Dec 2026: best-siling-labuyo post */
.lb-wide{max-width:1240px}
.lb-wide .answer{max-width:none;margin:18px 0}
.lb-minis{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:8px;margin:12px 0}
.lb-mini{display:grid;grid-template-columns:40px 1fr 104px 34px;gap:10px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 12px;text-decoration:none;color:var(--ink)}
.lb-mn{font-weight:700;min-width:0}.lb-mn small{display:block;font-weight:400;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lb-mini b{font-size:15px;color:#2f6b3f;text-align:right}
.lb-rank{background:#2f7d46;color:#fff;font-weight:800;border-radius:9px;padding:3px 8px;font-size:15px;white-space:nowrap}.lb-rank.s{font-size:13px;padding:2px 6px;text-align:center}
.lb-dash{display:inline-flex;gap:3px}.lb-dash i{width:11px;height:6px;border-radius:3px;background:#dde3da}.lb-dash i.on{background:#e0472f}.lb-dash.s i{width:7px}
.lb-dash.est i.on{background:repeating-linear-gradient(90deg,#ee8c74 0 3px,#f7c3b5 3px 6px)}
.lb-vs{display:flex;flex-direction:column;gap:14px;margin:16px 0}
.lb-v{display:grid;grid-template-columns:260px 1fr 330px;gap:18px;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px;box-shadow:var(--shadow);align-items:start}
.lb-media{margin:0}.lb-media img,.lb-media svg{width:100%;height:auto;display:block;border-radius:12px;aspect-ratio:4/3;object-fit:cover}.lb-media figcaption{font-size:11px;color:var(--muted);text-align:center;margin-top:4px}
.lb-b header{display:flex;gap:10px;align-items:center}.lb-b header>div:nth-child(2){flex:1;min-width:0}.lb-v h3{margin:0;font-size:20px}.lb-by{margin:1px 0 0;font-size:12.5px;color:var(--muted)}.lb-seed{font-weight:700;color:#2f6b3f}
.lb-ov{text-align:right;line-height:1;white-space:nowrap}.lb-ov b{font-size:26px;color:#2f6b3f}.lb-ov span{font-size:12px;color:var(--muted)}
.lb-uniq{margin:10px 0 8px;padding:7px 11px;background:#fff3e8;border-left:4px solid #ee7b30;border-radius:8px;font-size:14px;font-weight:600;color:#7a3b12}
.lb-spec{list-style:none;margin:0 0 8px;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;font-size:13.5px}.lb-spec b{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);font-weight:600}
.lb-pc{display:grid;grid-template-columns:1fr 1fr;gap:8px}.lb-v ul.pro,.lb-v ul.con{margin:0;padding:0;list-style:none;font-size:13.5px;line-height:1.4}.lb-v ul.pro li,.lb-v ul.con li{position:relative;padding-left:18px;margin:2px 0}
ul.pro li:before{content:"✓";position:absolute;left:0;color:#2f7d46;font-weight:700}ul.con li:before{content:"✕";position:absolute;left:0;color:#b4532a;font-weight:700}
.lb-score{background:#fbf7f0;border-radius:12px;padding:8px 12px}
.lb-row{display:grid;grid-template-columns:92px 1fr 42px;gap:8px;align-items:center;padding:3px 0;font-size:13px}.lb-row em{font-style:normal;font-weight:700;text-align:right}
.lb-verdict{margin:8px 0;font-size:13.5px;line-height:1.45}.lb-verdict b{color:#2f6b3f}
.lb-cta{display:block;text-align:center;padding:11px;border-radius:11px;background:#ee4d2d;color:#fff;font-weight:800;text-decoration:none;font-size:15px}.lb-cta:hover{filter:brightness(.95)}
.lb-src{margin:6px 0 0;font-size:11.5px;color:var(--muted)}.lb-src a{color:var(--muted)}
.lb-tips li{margin:6px 0}.lb-srcs{columns:2;font-size:14px}
@media(max-width:1060px){.lb-v{grid-template-columns:220px 1fr}.lb-c{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;align-items:start}.lb-c .lb-score{grid-row:span 3}}
@media(max-width:680px){.lb-v{grid-template-columns:1fr;gap:10px;padding:12px}.lb-media img,.lb-media svg{aspect-ratio:16/7}.lb-c{display:block}.lb-minis{grid-template-columns:1fr}.lb-pc{grid-template-columns:1fr 1fr}.lb-srcs{columns:1}.lb-mini{grid-template-columns:36px 1fr 78px 30px}.lb-dash.s i{width:5px}}
'''
cs = os.path.join(W,"style.css"); s = open(cs).read()
if "/* 14 Dec 2026: best-siling-labuyo post */" in s: s = s[:s.index("\n/* 14 Dec 2026: best-siling-labuyo post */")]
open(cs,"w").write(s + CSS)
head = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{e(TITLE)}</title><meta name="description" content="{e(DESC)}">'
        f'<link rel="canonical" href="https://binhiguide.com/best-siling-labuyo/"><meta property="og:title" content="{e(TITLE)}"><meta property="og:description" content="{e(DESC)}"><meta property="og:image" content="https://binhiguide.com/pics/cover-sili.jpg"><meta property="og:type" content="article">'
        f'<script type="application/ld+json">{faq_ld}</script><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"></head>')
open(os.path.join(W,"best-siling-labuyo/index.html"),"w").write(head + "<body>" + header("") + "<main>" + body + "</main>" + foot("") + "</body></html>")
print("\n".join(f'{v["rank"]} {v["n"]} {v["total"]}' for v in V))
