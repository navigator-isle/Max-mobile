exec(open('lab.py').read().split("STRATS = {}")[0])
import numpy as np
E = {}
E['SPY (S&P 500)'] = run(bh(['SPY']))
E['A Current desk: equal 24, hold'] = run(bh(CUR24))
E['B Equal 24, each above its 200-day avg else bonds'] = run(ew_trend(CUR24, 200))
E['C Dual momentum SPY/EFA 3-month else IEF'] = run(dual_mom(63, 'IEF'))
E['D Trend SPY > 150-day avg (monthly) else IEF'] = run(trend_timing('SPY', 150, 'monthly', 'IEF'))
def blend(es, ws):
    rs = []
    for e in es:
        r = np.zeros(N); r[1:] = np.nan_to_num(e[1:] / e[:-1] - 1); rs.append(r)
    eq = np.cumprod(1 + sum(w * r for w, r in zip(ws, rs))); eq[:S0] = np.nan; return eq
E['E 50% A + 50% B'] = blend([E['A Current desk: equal 24, hold'], E['B Equal 24, each above its 200-day avg else bonds']], [.5, .5])
E['F 50% B + 50% C'] = blend([E['B Equal 24, each above its 200-day avg else bonds'], E['C Dual momentum SPY/EFA 3-month else IEF']], [.5, .5])
E['G 50% A + 50% C'] = blend([E['A Current desk: equal 24, hold'], E['C Dual momentum SPY/EFA 3-month else IEF']], [.5, .5])
E['H 1/3 A + 1/3 B + 1/3 C'] = blend([E['A Current desk: equal 24, hold'], E['B Equal 24, each above its 200-day avg else bonds'], E['C Dual momentum SPY/EFA 3-month else IEF']], [1/3]*3)
E['I 50% A + 50% D'] = blend([E['A Current desk: equal 24, hold'], E['D Trend SPY > 150-day avg (monthly) else IEF']], [.5, .5])
yrs = list(range(2006, 2027))
print(f"{'strategy':52s} {'all CAGR':>8s} {'maxDD':>6s} {'Sharpe':>6s} " + " ".join(f"{y%100:>5d}" for y in yrs))
for k, e in E.items():
    m = metrics(e, idx(2006), N - 1)
    yr = []
    for y in yrs:
        a = idx(y) - 1; b = (idx(y + 1) - 1) if y < 2026 else N - 1
        yr.append((e[b] / e[a] - 1) * 100)
    print(f"{k[:52]:52s} {m['cagr']:7.2f}% {m['dd']:5.1f}% {m['sharpe']:6.2f} " + " ".join(f"{v:5.0f}" for v in yr))
