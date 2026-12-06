# US stocks strategy lab (6 Dec 2026): hundreds of strategies on 2004-2026 daily data.
# Pick on 2006-2016 (training), confirm on 2017-2026 (test, never used for choosing).
import json, glob, numpy as np, datetime as dt, itertools, sys
COST = 0.002          # 0.1% commission + ~0.1% FX spread, each side
RAW = {}
for f in glob.glob('/tmp/us2/*.json'):
    s = f.split('/')[-1][:-5]
    d = json.load(open(f))['chart']['result'][0]
    adj = d['indicators']['adjclose'][0]['adjclose']
    RAW[s] = {t: v for t, v in zip(d['timestamp'], adj) if v}
dates = sorted(RAW['SPY'])
D = [dt.datetime.utcfromtimestamp(t) for t in dates]
N = len(dates)
P = {}
for s, m in RAW.items():
    a = np.array([m.get(t, np.nan) for t in dates], float)
    first = np.argmax(~np.isnan(a))
    for i in range(first + 1, N):
        if np.isnan(a[i]): a[i] = a[i - 1]
    P[s] = a
ETF = ['SPY','QQQ','DIA','IWM','EFA','EEM','TLT','IEF','SHY','GLD','XLK','XLV','XLF','XLE','XLP','XLY','XLI','XLU','XLB','VNQ','RSP','MDY','AGG']
SECT = ['XLK','XLV','XLF','XLE','XLP','XLY','XLI','XLU','XLB']
STK = sorted(s for s in P if s not in ETF)
CUR24 = ['AAPL','MSFT','AMZN','GOOGL','PEP','INTC','CSCO','JPM','JNJ','XOM','PG','WMT','KO','MRK','PFE','CVX','HD','ORCL','IBM','BAC','T','DIS','MCD','UNH']
ASSET = ['SPY','QQQ','IWM','EFA','EEM','TLT','IEF','GLD','VNQ']
ME = [i for i in range(N - 1) if D[i].month != D[i + 1].month]   # month-end indices
def ok(s, i, lb=0): return i - lb >= 0 and not np.isnan(P[s][i - lb]) and not np.isnan(P[s][i])
def sma(s, i, n): return np.nanmean(P[s][max(0, i - n + 1):i + 1])
def mom(s, i, lb, skip=0): return P[s][i - skip] / P[s][i - lb] - 1

def run(sched):
    """sched: list of (index, weights) rebalance points in time order. Returns daily equity (len N), nan before first."""
    eq = np.full(N, np.nan); val = 1.0; held = {}
    for k, (i, w) in enumerate(sched):
        j = sched[k + 1][0] if k + 1 < len(sched) else N - 1
        # drifted current weights at i
        tot = sum(held.values()) if held else 0
        cur = {s: v / tot for s, v in held.items()} if tot else {}
        turn = sum(abs(w.get(s, 0) - cur.get(s, 0)) for s in set(w) | set(cur))
        val *= 1 - COST * turn
        held = {s: val * x for s, x in w.items()}
        base = {s: P[s][i] for s in w}
        for t in range(i, j + 1):
            v = sum(held[s] * P[s][t] / base[s] for s in w) if w else val
            eq[t] = v
        if w: held = {s: held[s] * P[s][j] / base[s] for s in w}
        val = eq[j]
    return eq

def metrics(eq, a, b):
    seg = eq[a:b + 1]; seg = seg[~np.isnan(seg)]
    if len(seg) < 250: return None
    yrs = len(seg) / 252
    cagr = (seg[-1] / seg[0]) ** (1 / yrs) - 1
    r = np.diff(seg) / seg[:-1]
    sh = r.mean() / (r.std() + 1e-12) * np.sqrt(252)
    dd = (1 - seg / np.maximum.accumulate(seg)).max()
    return dict(cagr=round(cagr * 100, 2), dd=round(dd * 100, 1), sharpe=round(sh, 2), mar=round(cagr / max(dd, 1e-6), 2))

def idx(y, m=1, d=1):
    t = dt.datetime(y, m, d); return next(i for i in range(N) if D[i] >= t)
TR = (idx(2006), idx(2016, 12, 30)); TE = (idx(2017), N - 1)
S0 = idx(2005, 12, 1)   # strategies start trading here (1 year of history before)

# ---------- strategy families ----------
def monthly(fn, start=S0):
    return [(i, fn(i)) for i in ME if i >= start] + [(N - 1, {})][:0]
def bh(syms):
    return monthly(lambda i: {s: 1 / len([x for x in syms if ok(x, i)]) for s in syms if ok(s, i)})
def trend_timing(asset, n, freq, out):
    if freq == 'monthly':
        return monthly(lambda i: {asset: 1.0} if P[asset][i] > sma(asset, i, n) else {out: 1.0})
    sched = []; state = None
    for i in range(S0, N):
        st = P[asset][i] > sma(asset, i, n)
        if st != state: sched.append((i, {asset: 1.0} if st else {out: 1.0})); state = st
    return sched
def dual_mom(lb, bond):
    def f(i):
        a, b = mom('SPY', i, lb), mom('EFA', i, lb)
        best = 'SPY' if a >= b else 'EFA'
        return {best: 1.0} if max(a, b) > mom('SHY', i, lb) else {bond: 1.0}
    return monthly(f)
def rotation(univ, lb, skip, K, filt, absmom=False, out='SHY', trendeach=0):
    def f(i):
        if filt and P['SPY'][i] < sma('SPY', i, 200): return {out: 1.0}
        c = [s for s in univ if ok(s, i, lb)]
        if trendeach: c = [s for s in c if P[s][i] > sma(s, i, trendeach)]
        sc = {s: mom(s, i, lb, skip) for s in c}
        if absmom: sc = {s: v for s, v in sc.items() if v > mom('SHY', i, lb)}
        pick = sorted(sc, key=sc.get, reverse=True)[:K]
        if not pick: return {out: 1.0}
        w = {s: 1 / K for s in pick}
        if len(pick) < K: w[out] = w.get(out, 0) + (K - len(pick)) / K
        return w
    return monthly(f)
def lowvol(univ, K, win, filt):
    def f(i):
        if filt and P['SPY'][i] < sma('SPY', i, 200): return {'SHY': 1.0}
        c = [s for s in univ if ok(s, i, win)]
        v = {s: np.std(np.diff(np.log(P[s][i - win:i + 1]))) for s in c}
        pick = sorted(v, key=v.get)[:K]; return {s: 1 / K for s in pick}
    return monthly(f)
def ew_trend(univ, n):
    def f(i):
        c = [s for s in univ if ok(s, i, n)]
        up = [s for s in c if P[s][i] > sma(s, i, n)]
        w = {s: 1 / len(c) for s in up}
        if len(up) < len(c): w['SHY'] = (len(c) - len(up)) / len(c)
        return w
    return monthly(f)
def rsi2_series(s):
    p = P[s]; d = np.diff(p, prepend=p[0]); up = np.where(d > 0, d, 0); dn = np.where(d < 0, -d, 0)
    a = 1 / 2; ru = np.zeros(N); rd = np.zeros(N)
    for i in range(1, N): ru[i] = ru[i - 1] * (1 - a) + up[i] * a; rd[i] = rd[i - 1] * (1 - a) + dn[i] * a
    return 100 - 100 / (1 + ru / (rd + 1e-12))
RSI = {}
def rsi2(asset, ent, ext, filt):
    if asset not in RSI: RSI[asset] = rsi2_series(asset)
    r = RSI[asset]; sched = []; inpos = False
    sched.append((S0, {'SHY': 1.0}))
    for i in range(S0, N):
        if not inpos and r[i] < ent and (not filt or P[asset][i] > sma(asset, i, 200)):
            sched.append((i, {asset: 1.0})); inpos = True
        elif inpos and (r[i] > ext or P[asset][i] > sma(asset, i, 5) and ext == 0):
            sched.append((i, {'SHY': 1.0})); inpos = False
    return sched

STRATS = {}
def add(name, fam, sched): STRATS[name] = (fam, sched)
add('BH SPY', 'buy&hold', bh(['SPY'])); add('BH QQQ', 'buy&hold', bh(['QQQ'])); add('BH RSP (equal-weight S&P)', 'buy&hold', bh(['RSP']))
add('BH equal 24 (current desk)', 'buy&hold', bh(CUR24)); add('BH equal 9 sectors', 'buy&hold', bh(SECT)); add('BH 60/40 SPY/IEF', 'buy&hold', monthly(lambda i: {'SPY': .6, 'IEF': .4}))
for a, n, fr, o in itertools.product(['SPY', 'QQQ', 'RSP'], [50, 100, 150, 200, 250], ['daily', 'monthly'], ['SHY', 'IEF']):
    add(f'Trend {a} >SMA{n} {fr} else {o}', 'trend timing', trend_timing(a, n, fr, o))
for lb, b in itertools.product([63, 126, 189, 252], ['SHY', 'IEF', 'AGG']):
    add(f'Dual momentum SPY/EFA {lb}d else {b}', 'dual momentum', dual_mom(lb, b))
for lb, sk, K, fl in itertools.product([21, 63, 126, 252], [0, 21], [1, 2, 3, 4], [0, 1]):
    if sk >= lb: continue
    add(f'Sectors top{K} mom{lb}{"-"+str(sk) if sk else ""}{" +SPY200" if fl else ""}', 'sector rotation', rotation(SECT, lb, sk, K, fl))
for lb, sk, K, fl in itertools.product([63, 126, 252], [0, 21], [3, 5, 10, 20], [0, 1]):
    add(f'Stocks(73) top{K} mom{lb}{"-"+str(sk) if sk else ""}{" +SPY200" if fl else ""}', 'stock momentum', rotation(STK, lb, sk, K, fl))
for lb, K, fl in itertools.product([126, 252], [3, 5, 10], [0, 1]):
    add(f'Desk24 top{K} mom{lb}{" +SPY200" if fl else ""}', 'stock momentum (desk 24)', rotation(CUR24, lb, 0, K, fl))
for K, w, fl in itertools.product([10, 20], [63, 252], [0, 1]):
    add(f'Low-vol stocks top{K} vol{w}{" +SPY200" if fl else ""}', 'low volatility', lowvol(STK, K, w, fl))
for K, lb in itertools.product([5, 10, 20], [126, 252]):
    add(f'Stocks top{K} mom{lb} each >SMA200', 'momentum + own trend', rotation(STK, lb, 0, K, 0, trendeach=200))
for n in [100, 200]:
    add(f'Equal 24 each >SMA{n} else SHY', 'equal + own trend', ew_trend(CUR24, n)); add(f'Equal 73 each >SMA{n} else SHY', 'equal + own trend', ew_trend(STK, n)); add(f'Equal sectors each >SMA{n} else SHY', 'equal + own trend', ew_trend(SECT, n))
for lb, sk, K, am in itertools.product([63, 126, 252], [0, 21], [1, 2, 3], [0, 1]):
    add(f'Assets top{K} mom{lb}{"-"+str(sk) if sk else ""}{" abs" if am else ""}', 'asset rotation', rotation(ASSET, lb, sk, K, 0, absmom=bool(am)))
for a, e, x, fl in itertools.product(['SPY', 'QQQ'], [5, 10, 15, 20], [0, 50, 70], [0, 1]):
    add(f'RSI2 {a} <{e} exit {"close>SMA5" if x == 0 else ">"+str(x)}{" +SMA200" if fl else ""}', 'mean reversion', rsi2(a, e, x, fl))

EQ = {k: run(v[1]) for k, v in STRATS.items()}
rows = []
for k, (fam, _) in STRATS.items():
    tr, te = metrics(EQ[k], *TR), metrics(EQ[k], *TE)
    if tr and te: rows.append((k, fam, tr, te))
# combos: 50/50 of the best of different families (daily rebalanced blend of return streams, monthly in practice)
def blend(names, ws):
    rets = []
    for n in names:
        e = EQ[n]; r = np.zeros(N); r[1:] = np.where(np.isnan(e[:-1]) | np.isnan(e[1:]), 0, e[1:] / np.where(np.isnan(e[:-1]), 1, e[:-1]) - 1); rets.append(r)
    r = sum(w * x for w, x in zip(ws, rets)); eq = np.cumprod(1 + r); eq[:S0] = np.nan; return eq
score = lambda m: m['sharpe'] + 0.5 * m['mar']
best_fam = {}
for k, fam, tr, te in rows:
    if fam != 'buy&hold' and (fam not in best_fam or score(tr) > score(best_fam[fam][1])): best_fam[fam] = (k, tr)
fams = list(best_fam)
for a, b in itertools.combinations(fams, 2):
    n = f'COMBO 50/50: [{best_fam[a][0]}] + [{best_fam[b][0]}]'; EQ[n] = blend([best_fam[a][0], best_fam[b][0]], [.5, .5])
    tr, te = metrics(EQ[n], *TR), metrics(EQ[n], *TE)
    if tr and te: rows.append((n, 'combo', tr, te))
for a, b, c in itertools.combinations(fams, 3):
    n = f'COMBO 1/3 each: [{best_fam[a][0]}] + [{best_fam[b][0]}] + [{best_fam[c][0]}]'; EQ[n] = blend([best_fam[x][0] for x in (a, b, c)], [1 / 3] * 3)
    tr, te = metrics(EQ[n], *TR), metrics(EQ[n], *TE)
    if tr and te: rows.append((n, 'combo', tr, te))
json.dump([dict(name=k, family=f, train=tr, test=te) for k, f, tr, te in rows], open(sys.argv[1] if len(sys.argv) > 1 else '/tmp/usbt_rows.json', 'w'))
print('strategies tested:', len(rows))
