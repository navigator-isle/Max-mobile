# Forex risk-trade lab (8 Dec 2026). Daily 2004–2026 (train 2004–2014, unseen 2015–2026) and hourly 2024–2026 (first year / second year).
import json, numpy as np, datetime as dt
PAIRS=["EURUSD","GBPUSD","USDJPY","AUDUSD","USDCAD","USDCHF","NZDUSD"]; COST=0.0002
def load(s,pref="fxd_"):
    a=np.array(json.load(open(f"{pref}{s}.json")),float); return a
# align daily closes
D={s:load(s) for s in PAIRS+["EURJPY","GBPJPY","USDPHP"]}
days=sorted(set.intersection(*[set((a[:,0]//86400).astype(int)) for a in [D[s] for s in PAIRS]]))
idx={d:i for i,d in enumerate(days)}; n=len(days)
C={}; H={}; L={}
for s,a in D.items():
    c=np.full(n,np.nan); h=c.copy(); l=c.copy()
    for r in a:
        k=int(r[0]//86400)
        if k in idx: c[idx[k]]=r[4]; h[idx[k]]=r[2]; l[idx[k]]=r[3]
    for x in (c,h,l):
        for i in range(1,n):
            if np.isnan(x[i]): x[i]=x[i-1]
    C[s],H[s],L[s]=c,h,l
date=lambda i: dt.date.fromtimestamp(days[i]*86400).isoformat()
def stats(r,a,b):
    m=[i for i in range(n) if a<=date(i)<=b]; x=r[m]; x=x[~np.isnan(x)]
    eq=np.cumprod(1+x); yrs=len(x)/260; cagr=eq[-1]**(1/yrs)-1; vol=x.std()*np.sqrt(260); dd=(1-eq/np.maximum.accumulate(eq)).max()
    sh=x.mean()/x.std()*np.sqrt(260) if x.std()>0 else 0
    return cagr,dd,sh
def port(sigs,syms,cost=COST):   # sigs: dict s->position array in {-1..1} (decided at close i, earns return i+1)
    r=np.zeros(n)
    for s in syms:
        ret=np.r_[0,C[s][1:]/C[s][:-1]-1]; p=sigs[s]; turn=np.abs(np.diff(np.r_[0,p]))
        r[1:]+= (p[:-1]*ret[1:] - turn[1:]*cost)/len(syms)
    return r
res=[]
def add(name,r): res.append((name,stats(r,"2004-06-01","2014-12-31"),stats(r,"2015-01-01","2026-12-05")))
# 1) time-series trend
for Lb in [20,60,120,250]:
    for wk in [1,5]:
        sig={}
        for s in PAIRS:
            c=C[s]; p=np.zeros(n)
            for i in range(Lb,n):
                p[i]=np.sign(c[i]/c[i-Lb]-1) if i%wk==0 else p[i-1]
            sig[s]=p
        add(f"trend {Lb}d, rebalance every {wk}d",port(sig,PAIRS))
# 2) Donchian breakout (turtle)
for N,X in [(20,10),(55,20),(100,50)]:
    sig={}
    for s in PAIRS:
        c=C[s]; p=np.zeros(n)
        for i in range(N,n):
            hi=c[i-N:i].max(); lo=c[i-N:i].min(); xh=c[i-X:i].max(); xl=c[i-X:i].min(); p[i]=p[i-1]
            if c[i]>hi: p[i]=1
            elif c[i]<lo: p[i]=-1
            elif p[i-1]>0 and c[i]<xl: p[i]=0
            elif p[i-1]<0 and c[i]>xh: p[i]=0
        sig[s]=p
    add(f"breakout {N}d in / {X}d out",port(sig,PAIRS))
# 3) currency rotation vs USD
cur={"EUR":C["EURUSD"],"GBP":C["GBPUSD"],"AUD":C["AUDUSD"],"NZD":C["NZDUSD"],"JPY":1/C["USDJPY"],"CAD":1/C["USDCAD"],"CHF":1/C["USDCHF"]}
for Lb in [20,60,120,250]:
    for K in [1,2]:
        r=np.zeros(n); w={k:0.0 for k in cur}
        for i in range(Lb+1,n):
            for k in cur: r[i]+=w[k]*(cur[k][i]/cur[k][i-1]-1)
            if i%5==0:
                mom=sorted(cur,key=lambda k:-(cur[k][i]/cur[k][i-Lb]))
                nw={k:0.0 for k in cur}
                for k in mom[:K]: nw[k]=0.5/K
                for k in mom[-K:]: nw[k]=-0.5/K
                r[i]-=sum(abs(nw[k]-w[k]) for k in cur)*COST; w=nw
        add(f"rotation: long top {K}, short bottom {K} by {Lb}d",r)
# 4) daily mean reversion RSI2
def rsi(c,k=2):
    d=np.diff(c,prepend=c[0]); a=2/(k+1); up=np.zeros(len(c)); dn=np.zeros(len(c))
    for i in range(1,len(c)): up[i]=a*max(d[i],0)+(1-a)*up[i-1]; dn[i]=a*max(-d[i],0)+(1-a)*dn[i-1]
    return 100-100/(1+up/(dn+1e-12))
for lo,T in [(10,3),(5,5),(20,3)]:
    sig={}
    for s in PAIRS:
        R=rsi(C[s]); p=np.zeros(n); held=0
        for i in range(2,n):
            if p[i-1]!=0 and held<T: p[i]=p[i-1]; held+=1
            else:
                held=0; p[i]=1 if R[i]<lo else -1 if R[i]>100-lo else 0
        sig[s]=p
    add(f"dip/spike reversal RSI2<{lo}, hold {T}d",port(sig,PAIRS))
res.sort(key=lambda r:-r[1][2])
print("DAILY, 7 major pairs, unlevered (a 10× leverage multiplies returns and falls by about 10)")
for nm,a,b in res[:12]: print(f"  {nm:45s} 2004–14 {a[0]*100:+5.1f}% sharpe {a[2]:+.2f} dd{a[1]*100:3.0f} | 2015–26 {b[0]*100:+5.1f}% sharpe {b[2]:+.2f} dd{b[1]*100:3.0f}")
