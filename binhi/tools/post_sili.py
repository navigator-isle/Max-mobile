import os, sys, html as H
W = sys.argv[1]
sys.argv = [sys.argv[0], W]
src_gen = open(os.path.join(os.path.dirname(__file__), "gen.py")).read()
# reuse header/footer/page helpers only (skip the site-rewrite part)
ns = {}; exec(src_gen.split("# 1) every existing page")[0], ns)
header, foot = ns["header"], ns["foot"]
e = H.escape

S = {  # sources
 "harbest": ("Harbest seed catalogue (2026)", "https://www.harbest.com.ph/_files/ugd/318971_7b529b827d1f49d594865de7c5bc7210.pdf"),
 "da2": ("DA Region 2 pepper production guide", "https://cagayanvalley.da.gov.ph/wp-content/uploads/2018/02/Pepper.pdf"),
 "rg-magnum": ("Ramgo: Magnum F1", "https://www.ramgoseeds.com/pepper-hot/magnum-f1"),
 "rg-patrimony": ("Ramgo: Patrimony F1", "https://www.ramgoseeds.com/pepper-hot/patrimony-449-f1"),
 "rg-cindy": ("Ramgo: Cindy Gang", "https://www.ramgoseeds.com/pepper-hot/cindy-gang"),
 "rg-cordelia": ("Ramgo: Cordelia F1", "https://www.ramgoseeds.com/pepper-hot/cordelia-f1"),
 "rg-portia": ("Ramgo: Portia Improved F1", "https://www.ramgoseeds.com/pepper-hot/portia-improved-f1"),
 "rg-hotbird": ("Ramgo: Pepper Upright Hot Bird", "https://www.ramgoseeds.com/seeds/pepper-upright-hot-bird"),
 "djdos": ("Agrify: Django Dos F1", "https://agrify.ph/products/django-dos-f1-pepper-seeds"),
 "k207": ("GOEdenPH: Kaneko Hot Pot 207", "https://goedenph.com/product/kaneko-hot-pot-207-hybrid-hot-pepper/"),
 "k505": ("GOEdenPH: Kaneko Hot Pot 505", "https://goedenph.com/product/kaneko-hot-pot-505-hybrid-hot-pepper/"),
 "pking": ("Allied Botanical: Panigang King F1", "https://alliedbotanical.com/project/panigang-king-f1-hybrid-panigang-pepper/"),
 "lz-redhot": ("Lazada listing: Red Hot F1", "https://www.lazada.com.ph/products/east-west-seeds-siling-labuyo-red-hot-f1-in-can-25-grams-i1820516201-s7728599830.html"),
 "slowfood": ("Slow Food Ark of Taste: Siling labuyo", "https://www.fondazioneslowfood.com/en/ark-of-taste-slow-food/siling-labuyo-2/"),
 "inq": ("Inquirer Lifestyle: the real siling labuyo (2021)", "https://lifestyle.inquirer.net/98865/siling-labuyo-chili-confusion-siling-tingala/"),
 "wiki": ("Wikipedia: Siling labuyo", "https://en.wikipedia.org/wiki/Siling_labuyo"),
}
def cite(*keys): return " · ".join(f'<a href="{S[k][1]}" target="_blank" rel="noopener">{e(S[k][0])}</a>' for k in keys)

# ---- varieties: only those with published data ----
# group, name, brand, type, days, season, heat word, heat level 1-5, fruit, unique, pros, cons, best, sources, shopee keyword
V = [
 ("haba","Django F1","East-West","F1 hybrid, panigang","40–45 DAT","All year round","Moderately pungent",2,"Light to medium green, long tapering, thick flesh, very glossy","The fastest harvest stated in days after transplanting: 40–45 DAT.",
  ["First picking 40–45 days after transplanting","Sold as an all-year-round variety","Highly productive, glossy fruit for the market"],["Not for people who want a very hot sili","F1: seed you save will not grow true"],"Sinigang, fast harvest",["harbest","da2"],"Django F1"),
 ("haba","Django Dos F1","East-West","F1 hybrid, panigang","Not stated (seller: early maturing)","Not stated","Mildly pungent",1,"Glossy light green, uniform in size","Seller lists intermediate resistance to cucumber mosaic virus (CMV).",
  ["High yielding and early maturing (seller)","Mild heat suits family cooking","Intermediate resistance to CMV (seller)"],["Exact days to harvest not published","Only one seller page found"],"Mild sinigang, virus-prone areas",["djdos"],"Django Dos F1"),
 ("haba","KY Sinigang F1","KY","F1 hybrid, panigang","80 DAT","Not stated","Light, subtle spiciness",1,"Slim and long","The only one described as aromatic.",
  ["Aromatic fruit with light, subtle spiciness","Medium-tall, slightly spreading plant"],["Slow: 80 days after transplanting","Too mild for heat lovers"],"Aromatic, mild sinigang",["harbest"],"KY Sinigang F1"),
 ("haba","Panigang Best F1","Condor","F1 hybrid, panigang","50–55 DAT","All season, lowland","Slightly pungent",1,"Glossy, light green turning red when ripe","Sold as very prolific and all-season.",
  ["Very prolific (seller)","All-season, lowland","Picked green or left to turn red"],["Lowland only per seller","Mild, not for spicy dishes"],"Everyday sinigang, all-season planting",["harbest"],"Condor Panigang Best F1"),
 ("haba","Panigang King F1","Condor","F1 hybrid, panigang","Not stated","Not stated","Not stated",0,"Not stated","Seller claims about 250 fruits per plant, the highest count we found.",
  ["Prolific: about 250 fruits per plant (seller)","Excellent fruit setting and long productive life (seller)","Good pest and disease resistance rating in season (seller)"],["No days, fruit size or heat published","Only the seller's own claims"],"Most fruit per plant",["pking"],"Condor Panigang King F1"),
 ("haba","Magnum F1","Ramgo","F1 hybrid, panigang","50–55 DAT","Dry season, lowland","Not stated",0,"Thick fruit wall","Thick-walled fruit sold as good for transportation.",
  ["Thick fruit wall, good for transport","Vigorous plants with strong fruit setting","Claimed tolerance to tomato mosaic virus, bacterial wilt, leaf spot, anthracnose and late blight"],["Listed for the dry season only","Ramgo describes Patrimony F1 with the same words"],"Selling to far markets",["rg-magnum"],"Ramgo Magnum F1 pepper"),
 ("haba","Patrimony F1","Ramgo","F1 hybrid, panigang","50–55 DAT","Dry season, lowland","Not stated",0,"Thick fruit wall","Same published traits as Magnum F1.",
  ["Thick fruit wall, good for transport","Vigorous plants with strong fruit setting","Same five disease tolerance claims as Magnum F1"],["Listed for the dry season only","Nothing published that sets it apart from Magnum F1"],"Selling to far markets",["rg-patrimony"],"Ramgo Patrimony F1 pepper"),
 ("haba","Cindy Gang","Ramgo","Panigang (no F1 on the name)","50–55 DAT","Page says all-year round and dry season","Mild",1,"Bright green, turning red when ripe","Sold plainly as mild; others say mildly or slightly pungent.",
  ["Mild pungency","Claimed tolerance to bacterial wilt, virus, leaf spot, anthracnose and late blight"],["Ramgo's page gives two different seasons","Too mild for heat lovers"],"Mild sinigang for kids",["rg-cindy"],"Ramgo Cindy Gang pepper seeds"),
 ("haba","Hot Pot 207 F1","Kaneko","F1 hybrid, sinigang type","100–105 DAS (about 60–75 DAT)","Not stated","Very pungent",4,"Light green, about 15 cm, 12–15 g, long, straight, thick-fleshed","The longest and heaviest siling haba with published sizes, and very hot.",
  ["Biggest fruit listed: about 15 cm and 12–15 g","Very pungent for a sinigang type","Highly tolerant to virus (seller)"],["Slow: 100–105 days from sowing","Too hot for a mild sinigang"],"Spicy siling haba, big fruit",["k207","da2"],"Kaneko Hot Pot 207"),
 ("haba","Hot Pot 505 F1","Kaneko","F1 hybrid, sinigang type","103–110 DAS (about 63–80 DAT)","Not stated","Moderately pungent",2,"Medium green, about 12 cm, 8–10 g, glossy, thick and firm flesh","Glossy, firm finger-length fruit made for market appeal.",
  ["Glossy, thick, firm fruit (seller)","Moderate heat","Semi-spreading plant"],["Slow: 103–110 days from sowing","No disease claim published"],"Market-quality siling haba",["k505","da2"],"Kaneko Hot Pot 505"),
 ("haba","Labonete Hybrid","—","Hybrid","50 DAT","All season (DA Region 2)","Moderately pungent",2,"Long tapering, thick flesh","On the Department of Agriculture's recommended list for Region 2.",
  ["Recommended by DA Region 2","All season, thick flesh"],["Brand and seed availability not confirmed","Guide is from 2017"],"Region 2 growers",["da2"],"Labonete pepper seeds"),
 ("haba","Dolorosa","Aligrow","Not stated","53 DAT","Year round (DA Region 2)","Moderately pungent",2,"Medium green becoming red, pointed, slightly wrinkled","On DA Region 2's recommended list; good green or red.",
  ["Recommended by DA Region 2","Year-round planting"],["Seed availability not confirmed","Guide is from 2017"],"Green or red use",["da2"],"Dolorosa pepper seeds"),
 ("haba","Hot Express","—","Not stated","88 DAT","All season (DA Region 2)","Not stated",0,"Medium green, pointed; 100–120 fruits per plant","DA lists 100–120 fruits per plant.",
  ["100–120 fruits per plant (DA)","All season"],["Slowest in DA's list: 88 days after transplanting","Seed availability not confirmed"],"Patient growers",["da2"],"Hot Express pepper seeds"),
 ("hot","Siling labuyo","Native","Open-pollinated","Not firmly stated","Grown in pots too","Very hot (80,000–100,000 SHU)",5,"Small and stubby, about 2.5 cm; fruits point up","The real native labuyo; seed you save stays true.",
  ["The native, very hot sili","Grows in containers and lives for years","You can save your own seed"],["Hard to find: Taiwan chili is often sold as labuyo","Tiny fruit takes long to pick"],"Sawsawan, pots, saving seed",["inq","slowfood","wiki"],"siling labuyo seeds"),
 ("hot","Red Hot F1","East-West","F1 hybrid, hot pepper","70–75 DAT","Not stated","Highly pungent",4,"Dark green to bright red; 7–9 cm (seller)","Upright, market-preferred and sold as fine in 5-gallon pots.",
  ["Highly pungent, very productive","Upright plant; seller says fine in 5-gallon pots","Tolerant to diseases (catalogue)"],["Sellers give different harvest days","F1: saved seed will not grow true"],"Pots, steady picking, selling",["harbest","lz-redhot"],"East West Red Hot F1 seeds"),
 ("hot","Pinatubo F1","Condor","F1 hybrid, hot pepper","75–80 DAT","All season, lowland","Very pungent",4,"Long and heavy","Stress-tolerant, especially in the rainy season.",
  ["Very pungent, long and heavy fruit","Stress-tolerant, especially in the rainy season","All-season, lowland"],["Slower than most: 75–80 days after transplanting","Wear gloves when handling"],"Rainy season, hot sauce",["harbest"],"Condor Pinatubo F1 seeds"),
 ("hot","Ascent F1","—","F1 hybrid, hot pepper","100 DAS (about 60–70 DAT)","Not stated","Extremely pungent",5,"Thin, firm, uniform","Fruits sit on top of the leaves, so picking is easy.",
  ["Extremely pungent: the hottest hybrid wording we found","Fruit on top of the canopy for easy harvest","Early, strong branching, very good fruit setting"],["Thin fruit, not for stuffing","Brand not named in the catalogue"],"Hot sauce, chili oil",["harbest","da2"],"Ascent F1 hot pepper seeds"),
 ("hot","Cleopatra F1","—","F1 hybrid, hot pepper","75–85 DAS (about 35–55 DAT)","Not stated","Very pungent",4,"Uniform, smooth, bluish-green turning red","About 200 fruits per plant and resistant to viruses.",
  ["About 200 fruits per plant (catalogue)","Resistant to viruses (catalogue)","Unusual bluish-green young fruit"],["Spreading plant needs room","Brand not named in the catalogue"],"Virus-prone areas, big harvests",["harbest","da2"],"Cleopatra F1 hot pepper seeds"),
 ("hot","Taiwan Express","—","Hot pepper (type not stated)","106–113 DAS (about 66–83 DAT)","Heat and humidity tolerant","Highly pungent",4,"Pointed red, 4–6 cm, 6–8 g","Heat- and humidity-tolerant small red chili.",
  ["Tolerant to heat and humidity","Highly pungent red fruit","Very branchy plant"],["Slowest hot pepper here: 106–113 days from sowing","Not the native labuyo, though it looks similar"],"Hot, humid places",["harbest","da2","inq"],"Taiwan Express chili seeds"),
 ("hot","Cordelia F1","Ramgo","F1 hybrid, hot pepper","50–55 DAT","Dry season, lowland","Apparent pungency",3,"Glossy dark red, firm","Claims tolerance to insect pests too: aphids, leafminer and broad mites.",
  ["Glossy, firm dark red fruit","Claimed tolerance to aphids, leafminer, broad mites, bacterial wilt, virus and leaf spot"],["No anthracnose claim","Listed for the dry season only"],"Red fruit, pest pressure",["rg-cordelia"],"Ramgo Cordelia F1 pepper"),
 ("hot","Portia Improved F1","Ramgo","F1 hybrid, hot pepper","50–55 DAT","Dry season, lowland","Not stated",0,"Glossy red at maturity","The only variety sold for both the fresh and the dried market.",
  ["Suitable for fresh and dried market","Claimed tolerance to bacterial wilt, leaf spot and anthracnose"],["No virus claim","Listed for the dry season only"],"Drying, chili flakes",["rg-portia"],"Ramgo Portia Improved F1 pepper"),
 ("hot","Hot Bird","Ramgo","Upright hot pepper","70–75 DAT","All season, lowland","Balanced heat",3,"Vibrant color","Upright and space-efficient, sold for gardens or containers.",
  ["Upright, space-efficient plant for pots (seller)","All-season, lowland","Potential 1–2 kg per plant (seller)"],["Heat described only as balanced","Needs steady watering and feeding (seller)"],"Small spaces, balconies",["rg-hotbird"],"Ramgo Hot Bird pepper seeds"),
]
assert len(V) == 22

USES = [
 ("🍲","Sinigang (siling haba)","Django F1",["Earliest harvest: 40–45 days after transplanting","Sold as all-year round; moderate heat that suits sinigang"],["Not for very hot dishes"],"Panigang Best F1 (all-season), Hot Pot 505 F1 (glossy market fruit)"),
 ("👨‍👩‍👧","Mild, family-friendly","Cindy Gang",["Sold plainly as mild","Five disease tolerance claims (seller)"],["Ramgo's page lists two different seasons"],"Django Dos F1 (mildly pungent), KY Sinigang F1 (aromatic)"),
 ("🔥","Very hot siling haba","Hot Pot 207 F1",["Very pungent, yet a long sinigang type","Biggest published fruit: about 15 cm, 12–15 g"],["Slow: 100–105 days from sowing"],"Red Hot F1 if a shorter, hotter chili is fine"),
 ("🪴","Pots and balconies","Hot Bird",["Upright, space-efficient, sold for containers","All-season planting"],["Heat described only as \"balanced\""],"Red Hot F1 (seller: 5-gallon pots), siling labuyo"),
 ("🥢","Sawsawan and pickles","Siling labuyo",["The native very hot chili, 80,000–100,000 SHU","Save your own seed; lives for years"],["Real labuyo seed is hard to find"],"Taiwan Express (small, pointed, red)"),
 ("🌶️","Hot sauce and chili oil","Ascent F1",["\"Extremely pungent\", the hottest wording we found","Fruit on top of the plant, easy to pick in bulk"],["Brand not named in the catalogue"],"Pinatubo F1 (very pungent, long and heavy)"),
 ("🌧️","Rainy season","Pinatubo F1",["Stress-tolerant, especially in the rainy season","All-season, lowland"],["75–80 days after transplanting"],"Taiwan Express (heat and humidity tolerant)"),
 ("🦠","Where virus is common","Cleopatra F1",["Sold as resistant to viruses","About 200 fruits per plant"],["Spreading plant needs space"],"Hot Pot 207 F1 (highly tolerant to virus), Django Dos F1 (CMV)"),
 ("🧺","Selling to far markets","Magnum F1",["Thick fruit wall, sold as good for transport","Five disease tolerance claims"],["Dry season only"],"Patrimony F1 (same claims), Red Hot F1 (market-preferred)"),
 ("☀️","Drying and chili flakes","Portia Improved F1",["The only one sold for the dried market","Glossy red fruit"],["Dry season only"],"—"),
]

def heat(n):
    if not n: return '<span class="bp-heat none" title="Heat not stated">not stated</span>'
    return '<span class="bp-heat" aria-label="Heat %d of 5">%s%s</span>' % (n, "●"*n, '<i>'+"●"*(5-n)+'</i>')
def vcard(v):
    g,n,b,t,d,se,hw,hl,fr,u,pr,co,best,src,kw = v
    slug = n.lower().replace(" ","-").replace(".","")
    q = kw.replace(" ","%20")
    return f'''<article class="bp-v" id="{slug}"><header><div><h3>{e(n)}</h3><p class="bp-brand">{e(b if b!="—" else "Brand not named")} · {e(t)}</p></div>{heat(hl)}</header>
<p class="bp-unique">{e(u)}</p>
<dl class="bp-spec"><div><dt>Harvest</dt><dd>{e(d)}</dd></div><div><dt>Season</dt><dd>{e(se)}</dd></div><div><dt>Heat</dt><dd>{e(hw)}</dd></div><div><dt>Fruit</dt><dd>{e(fr)}</dd></div></dl>
<div class="bp-pc"><ul class="pro">{"".join("<li>"+e(x)+"</li>" for x in pr)}</ul><ul class="con">{"".join("<li>"+e(x)+"</li>" for x in co)}</ul></div>
<p class="bp-best"><b>Best for:</b> {e(best)}</p>
<footer><span class="bp-src">Source: {cite(*src)}</span><a class="bp-buy" href="https://shopee.ph/search?keyword={q}" target="_blank" rel="nofollow sponsored noopener">Find seeds on Shopee</a></footer></article>'''

def usecard(u):
    ic,use,win,why,whynot,alt = u
    slug = [x for x in V if x[1]==win][0][1].lower().replace(" ","-").replace(".","")
    return f'''<div class="bp-use"><span class="bp-ic" aria-hidden="true">{ic}</span><div><p class="bp-u">{e(use)}</p><p class="bp-win"><a href="#{slug}">{e(win)}</a></p>
<ul class="pro">{"".join("<li>"+e(x)+"</li>" for x in why)}</ul><ul class="con">{"".join("<li>"+e(x)+"</li>" for x in whynot)}</ul>
{"" if alt=="—" else f'<p class="bp-alt"><b>Also good:</b> {e(alt)}</p>'}</div></div>'''

# ---- illustration 1: fruit length (published sizes only) ----
L = [("Siling labuyo",2.5,2.5,"#c0392b"),("Taiwan Express",4,6,"#d35400"),("Red Hot F1",7,9,"#e74c3c"),("Hot Pot 505 F1",12,12,"#5b8f3a"),("Hot Pot 207 F1",15,15,"#7fb24f")]
def chili(x,y,length_cm,color,scale=26):
    w = length_cm*scale; h = max(10, min(26, 6+length_cm*1.3))
    return (f'<path d="M{x} {y} C {x+w*0.15} {y-h/2-2}, {x+w*0.75} {y-h/2}, {x+w} {y} C {x+w*0.75} {y+h/2}, {x+w*0.15} {y+h/2+2}, {x} {y} Z" fill="{color}"/>'
            f'<path d="M{x} {y} q -10 -2 -16 -12" stroke="#3d7a32" stroke-width="4" fill="none" stroke-linecap="round"/>')
def chip(cm,color):
    w=cm/15*100
    return (f'<svg viewBox="0 0 100 20" preserveAspectRatio="none" style="width:{w:.0f}%;height:22px" aria-hidden="true">'
            f'<path d="M4 10 C 18 1, 75 3, 100 10 C 75 17, 18 19, 4 10 Z" fill="{color}"/><path d="M4 10 q -2 -1 -4 -6" stroke="#3d7a32" stroke-width="2.5" fill="none"/></svg>')
svg1 = '<div class="bp-len" role="img" aria-label="Fruit length of sili varieties with published sizes">' + "".join(
  f'<div class="bp-lrow"><span class="bp-ln">{e(n)}</span><span class="bp-lb">{chip(b,c)}<em>{("%g" % a) if a==b else ("%g–%g" % (a,b))} cm</em></span></div>' for n,a,b,c in L) + '</div>'
# ---- illustration 2: heat ladder by the sellers' own words ----
HL = [(1,"Mild / slight","Cindy Gang · Django Dos · Panigang Best · KY Sinigang"),(2,"Moderate","Django F1 · Hot Pot 505 · Labonete · Dolorosa"),(3,"Pungent","Cordelia · Hot Bird (\"balanced\")"),(4,"Very / highly pungent","Red Hot · Pinatubo · Hot Pot 207 · Cleopatra · Taiwan Express"),(5,"Extremely hot","Ascent F1 · siling labuyo (80,000–100,000 SHU)")]
cols = ["#f4d35e","#f2a541","#ee7b30","#e0472f","#a4161a"]
svg2 = '<div class="bp-ladder" role="img" aria-label="Heat of each sili variety in its seller\'s own words">' + "".join(
  f'<div class="bp-rung"><span class="bp-bar" style="width:{30+lv*14}%;background:{cols[lv-1]};color:{"#fff" if lv>=4 else "#3b2a00"}">{e(lab)}</span><span class="bp-names">{e(names)}</span></div>' for lv,lab,names in HL) + '</div>'
def fig(img, alt, credit_html, cap=""):
    return f'<figure class="bp-fig"><img src="{img}" alt="{e(alt)}" width="1200" height="630" loading="lazy"><figcaption>{cap}{" " if cap else ""}{credit_html}</figcaption></figure>'
cr_os = 'Photo: <a href="https://commons.wikimedia.org/wiki/File:Capsicum_%27Siling_Labuyo%27_%28Mindanao%2C_Philippines%29_1.jpg" target="_blank" rel="noopener">Obsidian Soul</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, cropped'
cr_os2 = cr_os.replace("_1.jpg","_2.jpg")
cr_bg = 'Photo: <a href="https://commons.wikimedia.org/wiki/File:Siling_pangsigang_unchopped_and_chopped.jpg" target="_blank" rel="noopener">Bagoto</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, cropped'
cr_bg2 = 'Photo: <a href="https://commons.wikimedia.org/wiki/File:Siling_mahaba.jpg" target="_blank" rel="noopener">Bagoto</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, cropped'

haba = [v for v in V if v[0]=="haba"]; hot = [v for v in V if v[0]=="hot"]
def trow(v):
    g,n,b,t,d,se,hw,hl,fr,u,pr,co,best,src,kw = v
    return f'<tr><td><a href="#{n.lower().replace(" ","-").replace(".","")}">{e(n)}</a></td><td>{e(b if b!='—' else 'Not named')}</td><td>{e(t)}</td><td>{e(d)}</td><td>{e(se)}</td><td>{e(hw)}</td><td>{e(best)}</td></tr>'

faq = [
 ("What is the best sili variety in the Philippines?","There is no single best. For sinigang, Django F1 is the fastest to harvest (40–45 days after transplanting). For pots, Hot Bird and Red Hot F1 are sold as container-friendly. For the hottest fruit, Ascent F1 and the native siling labuyo."),
 ("What is the best siling panigang variety?","Django F1 for a fast, all-year crop; Panigang Best F1 for an all-season lowland crop; Cindy Gang or Django Dos F1 if you want it mild; Hot Pot 207 F1 if you want it hot and big."),
 ("Can I save seeds from F1 sili?","You can, but the plants will not grow true to the parent. Buy new F1 seed each season. Siling labuyo is open-pollinated, so its saved seed stays true."),
 ("What do DAT and DAS mean on a seed packet?","DAT is days after transplanting; DAS is days after sowing. The DA guide says to transplant seedlings 30–40 days after sowing, so a DAS figure is about 30–40 days more than the same crop counted in DAT."),
 ("Is the sili sold as labuyo in the market the real labuyo?","Often not. The Inquirer reports that vendors mostly sell the bigger Taiwan chili but still call it labuyo. Real labuyo is small and stubby, about 2.5 cm, with fruits pointing up."),
]
faq_html = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q,a in faq)
faq_ld = '{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[' + ",".join('{"@type":"Question","name":%s,"acceptedAnswer":{"@type":"Answer","text":%s}}' % (__import__("json").dumps(q),__import__("json").dumps(a)) for q,a in faq) + ']}'

TITLE = "Best Sili Variety in the Philippines for Every Use (2026)"
DESC = "The best sili variety for sinigang, pots, sawsawan, hot sauce, the rainy season and selling: 22 siling haba and siling labuyo varieties compared, with pros and cons."
body = f'''<section class="hero"><div class="wrap"><p class="crumbs"><a href="/">Home</a> › <a href="/guides/">Guides</a> › Sili</p><span class="grade-badge">Best by use</span>
<h1>Best sili variety in the Philippines for every use</h1><p class="lead">Siling haba for sinigang, labuyo for sawsawan, a pot-friendly chili for the balcony: here is the best variety for each job, why, and why not. 22 varieties, every fact from the seller or the Department of Agriculture.</p>
<p class="meta">Updated December 14, 2026</p>
<p class="disc-top">Buttons to Shopee may become affiliate links. If you buy through them we may earn a small commission at no extra cost to you. <a href="/disclosure/">Disclosure</a>.</p>
{fig("/pics/cover-vs.jpg","Siling pangsigang, whole and chopped, on a cutting board",cr_bg)}</div></section>
<div class="wrap">
<nav class="toc" aria-label="Contents"><strong>In this guide</strong><ol><li><a href="#answer">Quick answer</a></li><li><a href="#by-use">Best sili for each use</a></li><li><a href="#heat">How hot is each one?</a></li><li><a href="#haba">Siling haba and panigang varieties</a></li><li><a href="#hot">Labuyo-type and hot varieties</a></li><li><a href="#before">Before you buy</a></li><li><a href="#faq">FAQ</a></li><li><a href="#table">Comparison table</a></li><li><a href="#sources">Sources</a></li></ol></nav>

<section class="answer prose" id="answer"><span class="kicker">Quick answer</span>
<ul class="bp-qa"><li><b>Sinigang:</b> Django F1</li><li><b>Mild:</b> Cindy Gang</li><li><b>Pots:</b> Hot Bird or Red Hot F1</li><li><b>Sawsawan:</b> siling labuyo</li><li><b>Hot sauce:</b> Ascent F1</li><li><b>Rainy season:</b> Pinatubo F1</li><li><b>Selling:</b> Magnum F1</li><li><b>Drying:</b> Portia Improved F1</li></ul></section>

<h2 id="by-use">Best sili for each use</h2>
<p class="prose">Each pick is based only on what the seller or the Department of Agriculture publishes. No one has tested all of these side by side, so treat disease and yield claims as the company's word.</p>
<div class="bp-uses">{"".join(usecard(u) for u in USES)}</div>

<h2 id="heat">How hot is each one?</h2>
<p class="prose">Sellers describe heat in words, not numbers. This chart groups the varieties by those words. Only labuyo has a measured figure (80,000–100,000 SHU, per the Inquirer).</p>
<figure class="bp-fig">{svg2}<figcaption>Illustration: heat in the sellers' own words. Varieties with no heat stated are left out.</figcaption></figure>

<h2 id="haba">Siling haba and panigang varieties</h2>
<p class="prose">Long, green finger chilies for sinigang, paksiw and pinakbet. Most are mild to moderate; Hot Pot 207 F1 is the exception.</p>
{fig("/pics/haba.jpg","Siling haba, long green finger chilies",cr_bg2,"Siling haba.")}
<div class="bp-vs">{"".join(vcard(v) for v in haba)}</div>

<h2 id="hot">Labuyo-type and hot varieties</h2>
<p class="prose">Smaller, hotter chilies for sawsawan, sauces and drying.</p>
{fig("/pics/labuyo.jpg","Siling labuyo fruits pointing up on the plant",cr_os2,"Siling labuyo: small, stubby fruits that point up.")}
<figure class="bp-fig">{svg1}<figcaption>Illustration: fruit length from the sellers' and the Inquirer's published sizes (longest stated size drawn). Varieties without a published size are left out.</figcaption></figure>
<div class="bp-vs">{"".join(vcard(v) for v in hot)}</div>

<h2 id="before">Before you buy</h2>
<ul class="bp-tips prose"><li><b>Check the count on the packet.</b> DAT counts from transplanting, DAS from sowing. The DA guide transplants at 30–40 days after sowing, so DAS figures look 30–40 days longer.</li>
<li><b>F1 seed is for one season.</b> Plants from saved F1 seed do not grow true. Only siling labuyo here is open-pollinated.</li>
<li><b>Watch the season.</b> Ramgo's spec sheets list its five "pepper hot" varieties for the dry season. For the rainy months, look at Pinatubo F1 or Taiwan Express.</li>
<li><b>Real labuyo is small.</b> If the "labuyo" is long, slender and shiny red, it is likely Taiwan chili.</li>
<li>Planting steps are in our <a href="/plant/">sili planting guide</a>.</li></ul>

<h2 id="faq">FAQ</h2><div class="faq prose">{faq_html}</div>

<h2 id="table">Comparison table</h2>
<div class="table-wrap"><table><thead><tr><th>Variety</th><th>Brand</th><th>Type</th><th>Harvest</th><th>Season</th><th>Heat</th><th>Best for</th></tr></thead><tbody>{"".join(trow(v) for v in V)}</tbody></table></div>
<p class="muted small prose">Disease, yield and season claims are the seller's. "About … DAT" is our conversion using the DA's 30–40 nursery days. Read the seed packet before you buy.</p>

<h2 id="related">Related guides</h2><div class="cards">
<a class="card pc" href="/sili/"><img src="/pics/cover-sili.jpg" alt="Siling labuyo on the plant" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">Variety list</span><h3>Sili variety comparison</h3><p>Every sili variety we track, with sources.</p><span class="go">Read guide →</span></div></a>
<a class="card pc" href="/vs/"><img src="/pics/cover-vs.jpg" alt="Siling pangsigang, whole and sliced" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">Compare</span><h3>Siling labuyo vs siling haba</h3><p>Size, heat and kitchen use.</p><span class="go">Read guide →</span></div></a>
<a class="card pc" href="/plant/"><img src="/pics/cover-plant.jpg" alt="Siling labuyo, a closer look" width="1200" height="630" loading="lazy"><div class="pc-body"><span class="tag">How to</span><h3>How to plant sili</h3><p>Season, soil, spacing and problems.</p><span class="go">Read guide →</span></div></a></div>

<div class="disc prose" id="sources"><h2>Sources</h2><ul class="bp-srcs">{"".join(f'<li><a href="{u}" target="_blank" rel="noopener">{e(t)}</a></li>' for t,u in S.values())}</ul>
<p>Checked December 14, 2026. Varieties we found named for sale but with no published details (Amphawa, Berdegud, Bicol Express, Green Dynamite, Hiwaga, Inokra, Pimiento, Tinghala) are left out until a seller publishes them.</p>
<p>Shopee buttons use rel="nofollow sponsored". <a href="/disclosure/">Affiliate disclosure</a>.</p></div></div>'''

CSS = '''
/* 14 Dec 2026: best-sili-variety post */
.bp-qa{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin:6px 0 0;padding-left:18px}
.bp-uses{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;margin:16px 0 8px}
.bp-use{display:flex;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;box-shadow:var(--shadow)}
.bp-ic{font-size:28px;line-height:1}.bp-u{margin:0;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.bp-win{margin:2px 0 6px;font-size:19px;font-weight:800}.bp-win a{color:var(--accent);text-decoration:none}
.bp-use ul,.bp-v ul{margin:0;padding:0;list-style:none;font-size:14px;line-height:1.45}.bp-use li,.bp-v li{position:relative;padding-left:20px;margin:3px 0}
ul.pro li:before{content:"✓";position:absolute;left:0;color:#2f7d46;font-weight:700}ul.con li:before{content:"✕";position:absolute;left:0;color:#b4532a;font-weight:700}
.bp-alt{margin:8px 0 0;font-size:13px;color:var(--muted)}
.bp-ladder,.bp-len{background:#fbf7f0;border-radius:14px;padding:14px}.bp-len{background:#f6f9f3}
.bp-rung{margin:8px 0}.bp-bar{display:inline-block;min-width:130px;padding:8px 12px;border-radius:10px;font-weight:700;font-size:14px}.bp-names{display:block;font-size:13.5px;color:#4d5a50;margin:4px 2px 0}
.bp-lrow{display:grid;grid-template-columns:130px 1fr;align-items:center;gap:8px;margin:8px 0}.bp-ln{font-weight:600;font-size:14px}.bp-lb{display:flex;align-items:center;gap:6px}.bp-lb em{font-style:normal;font-size:13px;color:#5d6b60;white-space:nowrap}
.bp-lscale{display:flex;justify-content:space-between;margin-left:138px;margin-right:60px;border-top:1px solid #b9c2ba;font-size:11px;color:#7b867d;padding-top:2px}
.bp-fig{margin:18px auto;max-width:860px}.bp-fig img{width:100%;height:auto;border-radius:14px;display:block}.bp-fig figcaption{font-size:12.5px;color:var(--muted);text-align:center;margin-top:6px}
.bp-vs{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;margin:12px 0 10px}
.bp-v{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px;box-shadow:var(--shadow);display:flex;flex-direction:column}
.bp-v header{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.bp-v h3{margin:0;font-size:19px}.bp-brand{margin:2px 0 0;font-size:13px;color:var(--muted)}
.bp-heat{white-space:nowrap;color:#d9481c;font-size:14px;letter-spacing:1px}.bp-heat i{font-style:normal;color:#e6dccf}.bp-heat.none{color:var(--muted);font-size:12px;letter-spacing:0}
.bp-unique{margin:10px 0;padding:8px 12px;background:#f3f8f1;border-radius:10px;font-size:14px;font-weight:600;color:#2f6b3f}
.bp-spec{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin:0 0 10px}.bp-spec div{min-width:0}.bp-spec dt{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}.bp-spec dd{margin:0;font-size:13.5px}
.bp-pc{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bp-best{margin:10px 0;font-size:14px}
.bp-v footer{margin-top:auto;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px}
.bp-src{font-size:12px;color:var(--muted)}.bp-src a{color:var(--muted)}
.bp-buy{font-size:13px;font-weight:700;padding:7px 12px;border-radius:10px;background:#ee4d2d;color:#fff;text-decoration:none}
.bp-tips li{margin:6px 0}.bp-srcs{columns:2;font-size:14px}
@media(max-width:600px){.bp-qa{grid-template-columns:1fr}.bp-pc{grid-template-columns:1fr}.bp-srcs{columns:1}.bp-vs,.bp-uses{grid-template-columns:1fr}}
'''
cs = os.path.join(W,"style.css"); s = open(cs).read()
if "best-sili-variety post" not in s: open(cs,"a").write(CSS)
head = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{e(TITLE)}</title><meta name="description" content="{e(DESC)}">'
        f'<link rel="canonical" href="https://binhiguide.com/best-sili-variety/"><meta property="og:title" content="{e(TITLE)}"><meta property="og:description" content="{e(DESC)}"><meta property="og:image" content="https://binhiguide.com/pics/cover-vs.jpg"><meta property="og:type" content="article">'
        f'<script type="application/ld+json">{faq_ld}</script><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"></head>')
os.makedirs(os.path.join(W,"best-sili-variety"), exist_ok=True)
open(os.path.join(W,"best-sili-variety/index.html"),"w").write(head + "<body>" + header("") + "<main>" + body + "</main>" + foot("") + "</body></html>")
print("ok", len(V), "varieties")
