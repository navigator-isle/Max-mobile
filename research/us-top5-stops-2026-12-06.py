exec(open('lab.py').read().split("STRATS = {}")[0])
import warnings; warnings.filterwarnings('ignore')
def topk_stop(univ, K, lb, stop, filt):
    """monthly: top K by lb-day momentum (equal parts); daily trailing stop from the highest close → that slice to SHY until next month"""
    eq = np.full(N, np.nan); val = 1.0; hold = {}  # s -> [value, high]
    shy = 0.0
    for k, i in enumerate([m for m in ME if m >= S0]):
        nxt = [m for m in ME if m > i]; j = nxt[0] if nxt else N - 1
        tot = sum(v[0] for v in hold.values()) + shy if (hold or shy) else val
        if filt and P['SPY'][i] < sma('SPY', i, 200): pick = []
        else:
            c = [s for s in univ if ok(s, i, lb)]; sc = {s: mom(s, i, lb) for s in c}; pick = sorted(sc, key=sc.get, reverse=True)[:K]
        old = set(hold); new = {s: [tot / K * (1 - COST * (0 if s in old else 1)), P[s][i]] for s in pick}
        turn = len(set(pick) ^ old) / max(K, 1); tot2 = tot * (1 - COST * turn / 2)
        hold = {s: [tot2 / K, P[s][i]] for s in pick}; shy = 0.0 if pick else tot2
        base = {s: P[s][i] for s in hold}; shyb = P['SHY'][i]; stopped = {}
        for t in range(i + 1, j + 1):
            v = 0.0
            for s in list(hold):
                cur = hold[s][0] * P[s][t] / base[s]
                hold_hi = max(hold[s][1], P[s][t]); hold[s][1] = hold_hi
                if stop and P[s][t] < hold_hi * (1 - stop):
                    shy += cur * (1 - COST) * shyb / P['SHY'][t]; del hold[s]; continue
                v += cur
            eq[t] = v + shy * P['SHY'][t] / shyb
        hold = {s: [hold[s][0] * P[s][j] / base[s], hold[s][1]] for s in hold}; shy = shy * P['SHY'][j] / shyb
    eq[:S0 + 1] = np.nan; eq[S0] = 1.0
    return eq
def blend(es, ws):
    rs = []
    for e in es:
        r = np.zeros(N); r[1:] = np.nan_to_num(e[1:] / e[:-1] - 1); rs.append(r)
    eq = np.cumprod(1 + sum(w * r for w, r in zip(ws, rs))); eq[:S0] = np.nan; return eq
DM = run(dual_mom(63, 'IEF')); EW = run(bh(CUR24))
res = []
for U, un in ((CUR24, 'desk24'), (STK, 'big73')):
  for K, lb, st, fl in itertools.product([3, 4, 5, 6, 8], [126, 252], [None, 0.10, 0.15, 0.20, 0.25], [0, 1]):
    e = topk_stop(U, K, lb, st, fl)
    for mix in (1.0, 0.5):
        E = e if mix == 1 else blend([e, DM], [.5, .5])
        a, b = metrics(E, *TR), metrics(E, *TE)
        if a and b: res.append((f"{'' if mix==1 else '50% DM + 50% '}{un} top{K} mom{lb} stop{int(st*100) if st else '-'}{' +SPY200' if fl else ''}", a, b, metrics(E, idx(2006), N-1)))
for n, E in (('50% DM + 50% equal 24 (current plan)', blend([EW, DM], [.5, .5])), ('equal 24 hold', EW), ('SPY', run(bh(['SPY'])))):
    res.append((n, metrics(E, *TR), metrics(E, *TE), metrics(E, idx(2006), N-1)))
import json; json.dump(res, open('us_k.json', 'w')); print(len(res))
