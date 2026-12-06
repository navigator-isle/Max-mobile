# PSE dividend-stock lab (6 Dec 2026): which rule picks the best dividend stocks? total return = price + dividends (10% tax),
# fees: buy 0.35%, sell 0.95% (incl. 0.6% stock sales tax). Prices: PSE Edge daily 2015–Dec 2026. Dividends: TradingView DPS by fiscal year.
# Point-in-time: at a rebalance in year Y only dividends of years before Y are known. Train 2016–2020, test 2021–Dec 2026.
import json, glob, datetime as dt, numpy as np, itertools, sys
BUY, SELL, DTAX = 0.0035, 0.0095, 0.10
PX = {}
for f in glob.glob('/tmp/pse/*.px.json'):
    s = f.split('/')[-1][:-8]; m = json.load(open(f))
    if m: PX[s] = {dt.datetime.strptime(k.strip(), '%b %d, %Y'): v for k, v in m.items()}
dates = sorted(PX['AETF']); N = len(dates); D = dates
P, V = {}, {}
for s, m in PX.items():
    a = np.array([m[d][0] if d in m else np.nan for d in dates], float); v = np.array([m[d][1] if d in m else 0 for d in dates], float)
    # splits / big stock dividends: one-day move beyond −40%/+70% while the stock is not suspended → adjust earlier prices
    for i in range(1, N):
        if not np.isnan(a[i]) and not np.isnan(a[i - 1]):
            r = a[i] / a[i - 1]
            if r < 0.6 or r > 1.7: a[:i] *= r
    last = np.nan
    for i in range(N):
        if np.isnan(a[i]): a[i] = last
        else: last = a[i]
    P[s], V[s] = a, v
tv = json.load(open('/tmp/pse/tv_dps.json'))['data']
DPS = {x['d'][0]: [d or 0 for d in (x['d'][1] or [])] for x in tv}
SECTOR = {x['d'][0]: (x['d'][3] or '', x['d'][4] or '') for x in tv}
LATEST_FY = 2025
def dps(s, y):   # dividend per share for fiscal year y (assumed paid during year y)
    L = DPS.get(s, []); k = LATEST_FY - y
    return L[k] if 0 <= k < len(L) else 0
def years_in_row(s, y):   # consecutive years with a dividend, counting back from y
    n = 0
    while dps(s, y - n) > 0 and n < 25: n += 1
    return n
def group(s):
    sec, ind = SECTOR.get(s, ('', ''))
    return 'telecom' if 'Telecommunications' in ind else 'banks' if 'Banks' in ind else 'reit' if 'Real Estate Investment Trusts' in ind else 'property' if 'Real Estate' in ind else 'utilities' if sec == 'Utilities' else ind or sec
UNIV = [s for s in P if s != 'AETF']
ME = [i for i in range(N - 1) if D[i].month != D[i + 1].month]
def idx(y, m=1): return next(i for i in range(N) if D[i] >= dt.datetime(y, m, 1))
def sma(s, i, n): return np.nanmean(P[s][max(0, i - n + 1):i + 1])
def liquid(s, i): return np.nanmean(V[s][max(0, i - 60):i + 1]) >= 5e6 and P[s][i] >= 1 and not np.isnan(P[s][max(0, i - 252)])

def strategy(K, score, minyrs, trend, stop, every, start, end):
    """every: months between re-picks. stop: trailing stop from highest close (None = no stop). Returns daily equity."""
    eq = np.full(N, np.nan); cash = 1.0; pos = {}   # s -> [shares, high]
    rebal = [i for i in ME if start <= i <= end][::every]
    for t in range(start, end + 1):
        y = D[t].year
        # dividends: 1/252 of the year's DPS per trading day, after tax
        for s, p in pos.items(): cash += p[0] * dps(s, y) / 252 * (1 - DTAX)
        # trailing stop
        if stop:
            for s in list(pos):
                pos[s][1] = max(pos[s][1], P[s][t])
                if P[s][t] < pos[s][1] * (1 - stop): cash += pos[s][0] * P[s][t] * (1 - SELL); del pos[s]
        if t in rebal:
            cand = []
            for s in UNIV:
                if not liquid(s, t): continue
                yld = dps(s, y - 1) / P[s][t]; yrs = years_in_row(s, y - 1)
                if yld < 0.03 or yrs < minyrs: continue
                if trend and P[s][t] < sma(s, t, 200): continue
                mom = P[s][t] / P[s][t - 252] - 1 + yld
                cand.append((s, yld, mom, yrs))
            if score == 'yield': key = {c[0]: c[1] for c in cand}
            elif score == 'momentum': key = {c[0]: c[2] for c in cand}
            else:   # combined rank of yield and 12-month total return
                ry = {c[0]: r for r, c in enumerate(sorted(cand, key=lambda c: -c[1]))}; rm = {c[0]: r for r, c in enumerate(sorted(cand, key=lambda c: -c[2]))}
                key = {s: -(ry[s] + rm[s]) for s in ry}
            pick, used = [], set()
            for s in sorted(key, key=key.get, reverse=True):
                g = group(s)
                if g in used: continue
                pick.append(s); used.add(g)
                if len(pick) == K: break
            val = cash + sum(p[0] * P[s][t] for s, p in pos.items())
            for s in list(pos):
                if s not in pick: cash += pos[s][0] * P[s][t] * (1 - SELL); del pos[s]
            val = cash + sum(p[0] * P[s][t] for s, p in pos.items())
            for s in pick:
                if s not in pos and cash > 0:
                    amt = min(cash, val / K); pos[s] = [amt * (1 - BUY) / P[s][t], P[s][t]]; cash -= amt
        eq[t] = cash + sum(p[0] * P[s][t] for s, p in pos.items())
    return eq
def metrics(eq, a, b):
    seg = eq[a:b + 1]; yrs = len(seg) / 245
    cagr = (seg[-1] / seg[0]) ** (1 / yrs) - 1; r = np.diff(seg) / seg[:-1]
    return dict(cagr=round(cagr * 100, 2), dd=round((1 - seg / np.maximum.accumulate(seg)).max() * 100, 1), sh=round(r.mean() / (r.std() + 1e-12) * np.sqrt(245), 2))
TR = (idx(2016), idx(2021) - 1); TE = (idx(2021), N - 1)
rows = []
bench = P['AETF'] / P['AETF'][TR[0]]
rows.append(('PSEi fund (FMETF/AETF), price only', None, metrics(bench, *TR), metrics(bench, *TE)))
for K, sc, my, tr, st, ev in itertools.product([3, 4, 5, 6, 8], ['yield', 'momentum', 'combo'], [0, 3, 5, 10], [0, 1], [None, 0.10, 0.15, 0.20, 0.25], [3, 12]):
    for (a, b), lab in ((TR, 'tr'), (TE, 'te')):
        pass
    e1 = strategy(K, sc, my, tr, st, ev, TR[0], TR[1]); e2 = strategy(K, sc, my, tr, st, ev, TE[0], TE[1])
    rows.append((f'K{K} {sc} min{my}y{" trend" if tr else ""} stop{int(st*100) if st else "-"} every{ev}m', (K, sc, my, tr, st, ev), metrics(e1, *TR), metrics(e2, *TE)))
json.dump([dict(name=n, p=p, tr=a, te=b) for n, p, a, b in rows], open(sys.argv[1], 'w'))
print(len(rows))
