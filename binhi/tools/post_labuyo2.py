import os, sys, json, html as H
W = sys.argv[1]
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "gen.py")).read().split("# 1) every existing page")[0], ns)
header, foot = ns["header"], ns["foot"]; e = H.escape
CTA = "https://shopee.ph/"   # generic for now; Max will put each variety's affiliate link here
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
 "grower": ("Grower report: Red Hot F1 problem review (2018)", "https://healthyfarmer.blogspot.com/2018/01/red-hot-pepper-f1-problem-review.html"),
}
def cite(ks): return " · ".join(f'<a href="{S[k][1]}" target="_blank" rel="noopener">{e(S[k][0])}</a>' for k in ks)
# sc = (climate, disease, easy to grow, fruit quality, pungency) out of 10; None = nothing published
V = [
 dict(n="Siling labuyo", by="Native", seed="Heirloom · open-pollinated", sc=(9,None,9,5,9), est={1:(6,"Native plant grown throughout the country; no disease trial published")}, size="About 2.5 cm long, 0.75 cm wide",
  look="Stubby, tapered fruit pointing up; red-orange, sometimes green", heatw="Very hot: 80,000–100,000 SHU", climate="Grows throughout the Philippines", ease="Easy to cultivate, even in pots in sunny spots; perennial, about 1 m tall",
  desc="The native Philippine chili (Capsicum frutescens): a perennial bush with small, tapered fruits that grow pointing up.",
  pros=["Made for our climate: grows throughout the Philippines","Very hot","Lives for years; save your own seed"], cons=["Real seed is hard to find","Tiny fruit, slow to pick","No disease claim"],
  verdict="The best all-round choice: made for our climate, very hot, easy to keep for years and free to replant from your own seed. Pick a hybrid only if you want bigger fruit or more kilos.",
  photo=("/pics/labuyo.jpg","Siling labuyo fruits pointing up on the plant",'Photo: <a href="https://commons.wikimedia.org/wiki/File:Capsicum_%27Siling_Labuyo%27_%28Mindanao%2C_Philippines%29_2.jpg" target="_blank" rel="noopener">Obsidian Soul</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>'),
  src=["inq","slowfood","wiki"]),
 dict(n="Pinatubo F1", by="Condor", seed="F1 hybrid", sc=(9,None,None,7,8), est={1:(5,"No disease claim published"),2:(6,"Stress-tolerant plant; no growing notes published")}, size="Long and heavy", heatw="Very pungent", climate="All season, lowland; stress-tolerant, especially in the rainy season", harvest="75–80 days after transplanting",
  desc="A hybrid hot pepper sold for every season in the lowlands, with long, heavy, very pungent fruit.",
  pros=["Handles the rainy season","Plant any time of year","Long, heavy, very hot fruit"], cons=["Disease tolerance not published","Slower: 75–80 days"],
  verdict="The safest hybrid for the rainy season and year-round planting. Watch for wilt and leaf spot, since no disease tolerance is claimed.",
  draw=dict(color="#c9302c", up=False, length=1.5, n=3), src=["harbest"]),
 dict(n="Hot Bird", by="Ramgo", seed="Open-pollinated (est.: no F1 in its name)", sc=(7,None,9,8,6), est={1:(5,"No disease claim published")},
  look="Upright, compact plant; vibrant fruit", heatw="Balanced heat", climate="All season, lowland", ease="Upright and space-efficient, for gardens or containers", quality="Potential 1–2 kg per plant", harvest="70–75 days after transplanting",
  desc="An upright hot pepper bred to be space-efficient, for gardens and containers, with vibrant fruit and balanced heat.",
  pros=["Best fit for pots and balconies","All-season planting","Up to 1–2 kg per plant"], cons=["Only balanced heat","Needs steady watering and feeding"],
  verdict="The best choice for pots and balconies. Choose another variety if you want very hot fruit.",
  draw=dict(color="#e0472f", up=True, length=0.9, n=5), src=["rg-hotbird"]),
 dict(n="Taiwan Express", by="", seed="Open-pollinated (est.: no F1 in the catalogue)", sc=(8,None,None,6,8), est={1:(5,"No disease claim published"),2:(6,"Heat-tolerant, very branchy plant; slow to harvest")}, size="4–6 cm, 6–8 g",
  look="Small, pointed, red; semi-spreading, very branchy plant", heatw="Highly pungent", climate="Tolerates heat and humidity", harvest="106–113 days after sowing",
  desc="A small, pointed red chili sold as heat- and humidity-tolerant.",
  pros=["Handles heat and humidity","Small, labuyo-like red fruit","Very branchy plant"], cons=["Slowest to harvest","Often sold as \"labuyo\""],
  verdict="Good for hot, humid places. It is slow to harvest, and it is the chili most often sold as labuyo in markets.",
  draw=dict(color="#d6312a", up=False, length=0.8, n=6), src=["harbest","inq"]),
 dict(n="Red Hot F1", by="East-West", seed="F1 hybrid", sc=(5,6,8,8,8), size="7–9 cm",
  look="Dark green turning bright red; upright plant", heatw="Highly pungent", climate="Best in the dry season; a grower reports fruit fungus in wet, humid weather", disease="Tolerant to diseases", ease="Upright; sold as fine in 5-gallon pots", quality="Very productive, market-preferred", harvest="70–75 days after transplanting",
  desc="A hybrid of Capsicum frutescens (the labuyo species) and C. annuum, on an upright, very productive plant.",
  pros=["Very productive and market-preferred","Fits a big pot","Disease tolerant"], cons=["Fruit fungus in the rainy season (grower report)","Sellers give different harvest days"],
  verdict="A proven market variety that fits a big pot. Plant it in the dry season; a grower reports fruit fungus in wet weather.",
  draw=dict(color="#e2342a", up=False, length=1.2, n=4), src=["harbest","lz-redhot","rg-redhot","grower"]),
 dict(n="Cleopatra F1", by="", seed="F1 hybrid", sc=(None,7,5,9,8), est={0:(5,"No season or climate claim published")},
  look="Smooth, uniform; bluish-green turning red; spreading plant", heatw="Very pungent", disease="Resistant to viruses", quality="About 200 fruits per plant", harvest="75–85 days after sowing",
  desc="A spreading, well-branched hybrid with short internodes and smooth fruit, bluish-green when young.",
  pros=["About 200 fruits per plant","Virus resistant","Easy to spot by its bluish-green young fruit"], cons=["Spreading plant needs room","Climate tolerance not published"],
  verdict="The heaviest cropper, and resistant to viruses. Give it room to spread.",
  draw=dict(color="#d1352b", young="#4d7f86", up=False, length=1.0, n=6), src=["harbest"]),
 dict(n="Ascent F1", by="", seed="F1 hybrid", sc=(None,None,7,8,9), est={0:(5,"No season or climate claim published"),1:(5,"No disease claim published")},
  look="Thin, firm, uniform fruit held on top of the leaves", heatw="Extremely pungent", ease="Fruit on top of the canopy, easy to pick", quality="Very good fruit setting", harvest="100 days after sowing",
  desc="An early, semi-spreading hybrid with strong branching and very hot fruit held above the leaves.",
  pros=["Hottest hybrid in this list","Easiest to pick","Uniform, firm fruit"], cons=["Thin fruit","Climate and disease tolerance not published"],
  verdict="The pick for hot sauce and chili oil, and the easiest to harvest.",
  draw=dict(color="#b8241c", up=True, length=1.0, n=6), src=["harbest"]),
 dict(n="Cordelia F1", by="Ramgo", seed="F1 hybrid", sc=(5,9,6,7,6),
  look="Glossy, firm, dark red fruit; vigorous plant", heatw="Apparent pungency", climate="Dry season, lowland", disease="Tolerant to aphids, leafminer, broad mites, bacterial wilt, virus and leaf spot", harvest="50–55 days after transplanting",
  desc="A vigorous hybrid with glossy, firm, dark red fruit and the widest pest and disease claims in this list.",
  pros=["Widest pest and disease tolerance","Fast: 50–55 days","Glossy, firm fruit"], cons=["Dry season only","Milder than most here"],
  verdict="The pick for gardens hit by aphids, mites or leafminer. Plant it in the dry season.",
  draw=dict(color="#8e1b1b", up=False, length=1.1, n=4), src=["rg-cordelia"]),
 dict(n="Portia Improved F1", by="Ramgo", seed="F1 hybrid", sc=(5,6,6,7,None), est={4:(5,"Heat not published; sold for fresh and dried chili")},
  look="Glossy red when ripe; vigorous plant", climate="Dry season, lowland", disease="Tolerant to bacterial wilt, leaf spot and anthracnose", quality="Good fruit setting; for fresh and dried market", harvest="50–55 days after transplanting",
  desc="A vigorous hybrid with good fruit setting and glossy red fruit, sold for both fresh and dried chili.",
  pros=["Sold for drying","Fast: 50–55 days","Anthracnose tolerance"], cons=["Dry season only","Heat not published"],
  verdict="The one to grow for drying and chili flakes, in the dry season.",
  draw=dict(color="#cf2f2a", up=False, length=1.1, n=4), src=["rg-portia"]),
]
WT = (2,1,1,1,1)
for v in V:
    v.setdefault("est", {})
    v["sc"] = tuple(v["sc"][i] if v["sc"][i] is not None else v["est"][i][0] for i in range(5))
    vals = list(v["sc"])
    v["total"] = round(sum(w*x for w,x in zip(WT, vals)) / sum(WT), 1)
V.sort(key=lambda v: (-v["total"], -v["sc"][0], -v["sc"][1], -v["sc"][3], -v["sc"][4]))
for i,v in enumerate(V): v["rank"] = i+1
slug = lambda n: n.lower().replace(" ","-").replace(".","")
NAMES = ["Climate adaptability","Disease tolerance","Easy to grow","Fruit quality","Pungency"]
def dash(x, est=None):
    k = int(round(x)); cls = "lb-dash est" if est else "lb-dash"
    t = f' title="Estimate: {e(est)}"' if est else ""
    return f'<span class="{cls}"{t}>' + '<i class="on"></i>'*k + '<i></i>'*(10-k) + f'</span><em>{x:g}/10{"<sup>est.</sup>" if est else ""}</em>'

def illus(d, name):
    # a branch with fruit in the published colour, pointing up or down; labelled as an illustration
    fr = ""; n = d["n"]; L = 70*d["length"]
    for i in range(n):
        x = 70 + i*(520/max(n-1,1)); y = 150 + (i%2)*18
        ang = -150 if d["up"] else 70 + (i%3)*8
        col = d.get("young") if (d.get("young") and i%3==0) else d["color"]
        fr += (f'<g transform="translate({x:.0f} {y}) rotate({ang})"><path d="M0 0 C {L*0.18:.0f} -9, {L*0.8:.0f} -6, {L:.0f} 0 C {L*0.8:.0f} 6, {L*0.18:.0f} 9, 0 0 Z" fill="{col}"/>'
               f'<path d="M0 0 q -6 -2 -12 -10" stroke="#3d7a32" stroke-width="4" fill="none" stroke-linecap="round"/></g>')
    leaves = "".join(f'<ellipse cx="{60+i*95}" cy="{118+(i%2)*40}" rx="46" ry="16" transform="rotate({-20 if i%2 else 18} {60+i*95} {118+(i%2)*40})" fill="{"#5c9a46" if i%2 else "#4b8a3a"}"/>' for i in range(7))
    return (f'<svg viewBox="0 0 660 300" role="img" aria-label="Illustration of {e(name)} from the seller\'s description"><rect width="660" height="300" fill="#eef5ea"/>'
            f'<path d="M20 140 C 200 110, 420 170, 640 130" stroke="#3d7a32" stroke-width="7" fill="none"/>{leaves}{fr}</svg>')

def card(v):
    rows = [("Size", v.get("size")), ("Looks like", v.get("look")), ("Heat", v.get("heatw")), ("Climate", v.get("climate")), ("Disease", v.get("disease")), ("Easy to grow", v.get("ease")), ("Quality", v.get("quality")), ("Harvest", v.get("harvest"))]
    dl = "".join(f"<div><dt>{a}</dt><dd>{e(b)}</dd></div>" for a,b in rows if b)
    if v.get("photo"):
        img, alt, cr = v["photo"]; media = f'<figure class="lb-media"><img src="{img}" alt="{e(alt)}" width="1200" height="630" loading="lazy"><figcaption>{cr}</figcaption></figure>'
    else:
        media = f'<figure class="lb-media">{illus(v["draw"], v["n"])}<figcaption>Illustration from the seller\'s description</figcaption></figure>'
    scores = "".join(f'<div class="lb-row"><span>{NAMES[i]}</span>{dash(v["sc"][i], v["est"].get(i, (0, None))[1])}</div>' for i in range(5)) + ("".join(f'<p class="lb-estn">est. {NAMES[i]}: {e(r)}</p>' for i,(x,r) in sorted(v["est"].items())))
    return f'''<article class="lb-v" id="{slug(v["n"])}">{media}
<header><span class="lb-rank">#{v["rank"]}</span><div class="lb-hd"><h3>{e(v["n"])}</h3><p class="lb-by">{e(v["by"]) + " · " if v["by"] else ""}<span class="lb-seed">{e(v["seed"])}</span></p></div><div class="lb-ov"><b>{v["total"]:.1f}</b><span>/10</span></div></header>
<p class="lb-desc">{e(v["desc"])}</p>
<div class="lb-score">{scores}</div>
<dl class="lb-spec">{dl}</dl>
<div class="lb-pc"><div><h4>Pros</h4><ul class="pro">{"".join("<li>"+e(x)+"</li>" for x in v["pros"])}</ul></div><div><h4>Cons</h4><ul class="con">{"".join("<li>"+e(x)+"</li>" for x in v["cons"])}</ul></div></div>
<div class="lb-verdict"><b>Our verdict</b><p>{e(v["verdict"])}</p></div>
<a class="lb-cta" href="{CTA}" data-variety="{slug(v["n"])}" target="_blank" rel="nofollow sponsored noopener">Check price on Shopee</a>
<p class="lb-src">Source: {cite(v["src"])}</p></article>'''

def mini(v):
    return f'<a class="lb-mini" href="#{slug(v["n"])}"><span class="lb-rank s">#{v["rank"]}</span><span class="lb-mn">{e(v["n"])}</span><span class="lb-dash s">{"<i class=on></i>"*int(round(v["total"]))}{"<i></i>"*(10-int(round(v["total"])))}</span><b>{v["total"]:.1f}</b></a>'

T = {v["n"]: f'{v["total"]:.1f}' for v in V}
faq = [
 ("What is the best siling labuyo variety in the Philippines?",f"Native siling labuyo ranks first ({T['Siling labuyo']}/10): it grows throughout the Philippines, is very hot, easy to grow and lives for years. The best hybrid is Pinatubo F1 ({T['Pinatubo F1']}/10), sold for all seasons and as stress-tolerant in the rainy season."),
 ("Is Red Hot F1 a real siling labuyo?","It is a hybrid of Capsicum frutescens, the species of siling labuyo, and C. annuum. Its fruit (7–9 cm) is longer than native labuyo (about 2.5 cm)."),
 ("How do I know if it is real siling labuyo?","Real labuyo is small and stubby, about 2.5 cm, with fruits pointing up. Long, slender, shiny red chilies sold as labuyo are usually Taiwan chili."),
 ("Which hot pepper grows best in the rainy season?","Pinatubo F1 is sold as stress-tolerant especially in the rainy season. Taiwan Express is sold as heat- and humidity-tolerant. Cordelia F1 and Portia Improved F1 are sold for the dry season."),
 ("How were the scores made?","Each trait is scored out of 10 from what the seller, the DA, research or growers publish. Climate counts twice. Where nothing is published, we estimate and mark it est."),
 ("Which are open-pollinated or heirloom?","Siling labuyo is a native heirloom and open-pollinated, so saved seed grows true. Taiwan Express and Hot Bird have no F1 in their names, so they are likely open-pollinated. The rest are F1 hybrids: buy new seed each season."),
]
faq_html = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q,a in faq)
faq_ld = json.dumps({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faq]})
def trow(v): return f'<tr><td>{v["rank"]}</td><td><a href="#{slug(v["n"])}">{e(v["n"])}</a></td><td><b>{v["total"]:.1f}</b></td>' + "".join(f'<td>{"%g" % x}{"*" if i in v["est"] else ""}</td>' for i,x in enumerate(v["sc"])) + f'<td>{e(v["seed"].split(" (")[0])}</td><td>{e(v.get("size") or "")}</td></tr>'

cr_os = 'Photo: <a href="https://commons.wikimedia.org/wiki/File:Capsicum_%27Siling_Labuyo%27_%28Mindanao%2C_Philippines%29_1.jpg" target="_blank" rel="noopener">Obsidian Soul</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, cropped'
TITLE = "Best Siling Labuyo and Hot Pepper Varieties in the Philippines, Ranked (2026)"
DESC = "Nine siling labuyo and hot pepper varieties ranked out of 10 for Philippine climate, disease tolerance, ease of growing, fruit quality and heat, with pros, cons and verdicts."
body = f'''<section class="hero"><div class="wrap"><p class="crumbs"><a href="/">Home</a> › <a href="/guides/">Guides</a> › Siling labuyo</p><span class="grade-badge">Ranked</span>
<h1>Best siling labuyo and hot pepper varieties in the Philippines, ranked</h1>
<p class="lead">Nine labuyo-type varieties scored out of 10 for our climate, disease tolerance, ease of growing, fruit quality and heat.</p>
<p class="meta">Updated December 14, 2026</p>
<p class="disc-top">Buttons to Shopee may become affiliate links. We may earn a small commission at no extra cost to you. <a href="/disclosure/">Disclosure</a>.</p>
<figure class="lb-media hero-m"><img src="/pics/cover-sili.jpg" alt="Siling labuyo fruits on the plant" width="1200" height="630"><figcaption>{cr_os}</figcaption></figure></div></section>
<div class="wrap">
<section class="answer prose" id="answer"><span class="kicker">Quick answer</span><p><b>Siling labuyo</b> is the best hot pepper for the Philippines ({T['Siling labuyo']}/10). The best hybrid is <b>Pinatubo F1</b> ({T['Pinatubo F1']}/10) for its rainy-season tolerance; <b>Hot Bird</b> is best for pots and <b>Cordelia F1</b> for pests and disease.</p></section>
<h2 id="ranking">The ranking</h2><div class="lb-minis">{"".join(mini(v) for v in V)}</div>
<p class="muted small prose">Scores come from what each seller or source publishes; climate counts twice. Where nothing is published, we give an estimate marked <sup>est.</sup> with its reason. No one has grown all nine side by side.</p>
<div class="lb-vs">{"".join(card(v) for v in V)}</div>
<h2 id="before">Before you buy</h2>
<ul class="lb-tips prose"><li><b>Rainy season:</b> Pinatubo F1 or Taiwan Express. Cordelia and Portia are sold for the dry season.</li>
<li><b>Packet days:</b> "after sowing" counts about 30–40 days more than "after transplanting".</li>
<li><b>Saving seed:</b> only siling labuyo grows true from saved seed.</li>
<li>Planting steps: <a href="/plant/">how to plant sili</a>.</li></ul>
<h2 id="faq">FAQ</h2><div class="faq prose">{faq_html}</div>
<h2 id="table">Comparison table</h2>
<div class="table-wrap"><table><thead><tr><th>#</th><th>Variety</th><th>Overall</th><th>Climate</th><th>Disease</th><th>Easy</th><th>Quality</th><th>Heat</th><th>Seed</th><th>Size</th></tr></thead><tbody>{"".join(trow(v) for v in V)}</tbody></table></div>
<p class="muted small prose">* estimate</p>
<h2 id="related">Related guides</h2><div class="cards">
<a class="card pc" href="/vs/"><img src="/pics/cover-vs.jpg" alt="Siling pangsigang, whole and sliced" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">Compare</span><h3>Siling labuyo vs siling haba</h3><p>Size, heat and kitchen use.</p><span class="go">Read guide →</span></div></a>
<a class="card pc" href="/plant/"><img src="/pics/cover-plant.jpg" alt="Siling labuyo, a closer look" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">How to</span><h3>How to plant sili</h3><p>Season, soil, spacing and problems.</p><span class="go">Read guide →</span></div></a></div>
<div class="disc prose" id="sources"><h2>Sources</h2><ul class="lb-srcs">{"".join(f'<li><a href="{u}" target="_blank" rel="noopener">{e(t)}</a></li>' for t,u in S.values())}</ul>
<p>Checked December 14, 2026. Read the seed packet before you buy.</p></div></div>'''

CSS = '''
/* 14 Dec 2026: best-siling-labuyo post */
.lb-media{margin:0}.lb-media img,.lb-media svg{width:100%;height:auto;display:block;border-radius:14px;aspect-ratio:1200/630;object-fit:cover}.lb-media figcaption{font-size:12px;color:var(--muted);text-align:center;margin-top:5px}.hero-m{max-width:860px;margin:18px auto}
.lb-minis{display:grid;gap:8px;margin:12px 0}
.lb-mini{display:grid;grid-template-columns:44px 1fr 112px 34px;gap:10px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;text-decoration:none;color:var(--ink)}
.lb-mn{font-weight:700}.lb-mini b{font-size:15px;color:#2f6b3f;text-align:right}
.lb-rank{background:#2f7d46;color:#fff;font-weight:800;border-radius:10px;padding:4px 9px;font-size:16px}.lb-rank.s{font-size:13px;padding:2px 7px;border-radius:8px}
.lb-dash{display:inline-flex;gap:3px}.lb-dash i{width:12px;height:6px;border-radius:3px;background:#dde3da}.lb-dash i.on{background:#e0472f}.lb-dash.s i{width:8px}.lb-dash.est i.on{background:repeating-linear-gradient(90deg,#f29a83 0 3px,#f6b8a8 3px 6px)}.lb-row sup{font-size:9px;font-weight:600;color:var(--muted);margin-left:2px}.lb-estn{margin:4px 0 0;font-size:11.5px;color:var(--muted)}.lb-seed{font-weight:600;color:#2f6b3f}
.lb-vs{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:16px;margin:16px 0}
.lb-v{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:12px 12px 16px;box-shadow:var(--shadow);display:flex;flex-direction:column}
.lb-v header{display:flex;gap:10px;align-items:center;margin:12px 4px 0}.lb-hd{flex:1}.lb-v h3{margin:0;font-size:21px}.lb-by{margin:2px 0 0;font-size:13px;color:var(--muted)}
.lb-ov{text-align:right;line-height:1}.lb-ov b{font-size:28px;color:#2f6b3f}.lb-ov span{font-size:13px;color:var(--muted)}
.lb-desc{margin:10px 4px;font-size:14.5px;line-height:1.5}
.lb-score{background:#fbf7f0;border-radius:12px;padding:10px 12px;margin:0 2px}
.lb-row{display:grid;grid-template-columns:1fr auto 52px;gap:8px;align-items:center;padding:4px 0;font-size:13.5px}.lb-row em{font-style:normal;font-weight:700;text-align:right;color:#1f2a21}.lb-row em.nd{font-weight:500;color:var(--muted);font-size:12px}
.lb-spec{margin:12px 4px 4px}.lb-spec div{display:grid;grid-template-columns:96px 1fr;gap:8px;padding:5px 0;border-bottom:1px dashed var(--line)}.lb-spec dt{font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);padding-top:2px}.lb-spec dd{margin:0;font-size:14px}
.lb-pc{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 4px}.lb-pc h4{margin:0 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:.05em}
.lb-v ul{margin:0;padding:0;list-style:none;font-size:14px;line-height:1.45}.lb-v li{position:relative;padding-left:20px;margin:3px 0}
ul.pro li:before{content:"✓";position:absolute;left:0;color:#2f7d46;font-weight:700}ul.con li:before{content:"✕";position:absolute;left:0;color:#b4532a;font-weight:700}
.lb-verdict{margin:6px 2px 12px;padding:12px 14px;background:#f1f7ee;border-left:4px solid #2f7d46;border-radius:10px}.lb-verdict b{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#2f6b3f}.lb-verdict p{margin:4px 0 0;font-size:14.5px;line-height:1.5}
.lb-cta{display:block;text-align:center;margin:0 2px;padding:13px;border-radius:12px;background:#ee4d2d;color:#fff;font-weight:800;text-decoration:none;font-size:15.5px}.lb-cta:hover{filter:brightness(.95)}
.lb-src{margin:10px 4px 0;font-size:12px;color:var(--muted)}.lb-src a{color:var(--muted)}
.lb-tips li{margin:6px 0}.lb-srcs{columns:2;font-size:14px}
@media(max-width:600px){.lb-pc{grid-template-columns:1fr}.lb-srcs{columns:1}.lb-vs{grid-template-columns:1fr}.lb-dash i{width:10px}}
'''
cs = os.path.join(W,"style.css"); s = open(cs).read()
if "/* 14 Dec 2026: best-siling-labuyo post */" in s: s = s[:s.index("\n/* 14 Dec 2026: best-siling-labuyo post */")]
open(cs,"w").write(s + CSS)
head = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{e(TITLE)}</title><meta name="description" content="{e(DESC)}">'
        f'<link rel="canonical" href="https://binhiguide.com/best-siling-labuyo/"><meta property="og:title" content="{e(TITLE)}"><meta property="og:description" content="{e(DESC)}"><meta property="og:image" content="https://binhiguide.com/pics/cover-sili.jpg"><meta property="og:type" content="article">'
        f'<script type="application/ld+json">{faq_ld}</script><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"></head>')
open(os.path.join(W,"best-siling-labuyo/index.html"),"w").write(head + "<body>" + header("") + "<main>" + body + "</main>" + foot("") + "</body></html>")
print("\n".join(f'{v["rank"]} {v["n"]} {v["total"]}' for v in V))
