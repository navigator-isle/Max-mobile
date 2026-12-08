# Commodities risk-trade lab (8 Dec 2026): Yahoo continuous futures, daily 2000–2026; choose on 2001–2013, check on unseen 2014–2026. Cost 0.03%/side.
import json, numpy as np, datetime as dt
SY=["GC","SI","CL","HG","NG","PL","ZC","ZW","ZS","KC","SB","CC"]; NAME={"GC":"gold","SI":"silver","CL":"oil","HG":"copper","NG":"natural gas","PL":"platinum","ZC":"corn","ZW":"wheat","ZS":"soybeans","KC":"coffee","SB":"sugar","CC":"cocoa"}
COST=0.0003
raw={s:np.array(json.load(open(f"cm_{s}.json")),float) for s in SY}
days=sorted(set().union(*[set((a[:,0]//86400).astype(int)) for a in raw.values()])); idx={d:i for i,d in enumerate(days)}; n=len(days)
C={}
for s,a in raw.items():
    c=np.full(n,np.nan)
    for r in a: c[idx[int(r[0]//86400)]]=r[4]
    for i in range(1,n):
        if np.isnan(c[i]): c[i]=c[i-1]
    C[s]=c
date=[dt.date.fromtimestamp(d*86400).isoformat() for d in days]
def stats(r,a,b):
    m=np.array([a<=d<=b for d in date]); x=np.nan_to_num(r[m]); eq=np.cumprod(1+x); yrs=m.sum()/252
    return eq[-1]**(1/yrs)-1,(1-eq/np.maximum.accumulate(eq)).max(),(x.mean()/x.std()*np.sqrt(252) if x.std()>0 else 0)
def ret(s): c=C[s]; r=np.r_[0,c[1:]/c[:-1]-1]; r[np.isnan(r)]=0; return np.clip(r,-0.5,0.5)
R={s:ret(s) for s in SY}
def ema(x,k):
    a=2/(k+1); o=np.empty_like(x); o[0]=x[0]
    for i in range(1,len(x)): o[i]=a*x[i]+(1-a)*o[i-1] if not np.isnan(x[i]) else o[i-1]
    return o
def book(pos):   # pos: dict s-> array position decided at i (applied to i+1)
    r=np.zeros(n); k=len(pos)
    for s,p in pos.items():
        turn=np.abs(np.diff(np.r_[0,p])); r[1:]+=(p[:-1]*R[s][1:]-turn[1:]*COST)/k
    return r
res=[]; single=[]
def add(nm,r,cat): res.append((cat,nm,stats(r,"2001-01-01","2013-12-31"),stats(r,"2014-01-01","2026-12-05")))
# single-commodity trend rules (long-only and long/short) — also kept per commodity
for a_,b_ in [(10,50),(20,100),(50,200)]:
    for ls in [False,True]:
        pos={}
        for s in SY:
            A=ema(C[s],a_); B=ema(C[s],b_); p=np.where(A>B,1.0,(-1.0 if ls else 0.0)); p[:b_]=0; pos[s]=p
            r=book({s:p}); single.append((s,f"trend {a_}/{b_}{' long+short' if ls else ' long only'}",stats(r,"2001-01-01","2013-12-31"),stats(r,"2014-01-01","2026-12-05")))
        add(f"trend {a_}/{b_} days{' long+short' if ls else ' long only'}, all 12",book(pos),"trend")
# breakout (turtle)
for N,X in [(20,10),(55,20),(100,50)]:
    pos={}
    for s in SY:
        c=C[s]; p=np.zeros(n)
        for i in range(N,n):
            p[i]=p[i-1]; hi=np.nanmax(c[i-N:i]); lo=np.nanmin(c[i-N:i]); xh=np.nanmax(c[i-X:i]); xl=np.nanmin(c[i-X:i])
            if c[i]>hi: p[i]=1
            elif c[i]<lo: p[i]=-1
            elif p[i-1]>0 and c[i]<xl: p[i]=0
            elif p[i-1]<0 and c[i]>xh: p[i]=0
        pos[s]=p
        single.append((s,f"breakout {N}/{X}",stats(book({s:p}),"2001-01-01","2013-12-31"),stats(book({s:p}),"2014-01-01","2026-12-05")))
    add(f"breakout {N}d in / {X}d out, long+short, all 12",book(pos),"breakout")
# rotation: hold the K strongest (only if their own momentum > 0)
for L in [20,60,120,250]:
    for K in [1,2,3]:
        for H in [5,21]:
            r=np.zeros(n); w={}
            for i in range(L+1,n):
                r[i]=sum(w[s]*R[s][i] for s in w)
                if i%H==0:
                    mom={s:C[s][i]/C[s][i-L]-1 for s in SY if not np.isnan(C[s][i-L])}
                    top=[s for s in sorted(mom,key=lambda s:-mom[s])[:K] if mom[s]>0]
                    nw={s:1/K for s in top}; r[i]-=sum(abs(nw.get(s,0)-w.get(s,0)) for s in set(nw)|set(w))*COST; w=nw
            add(f"rotation top {K} by {L}d, re-pick every {H}d",r,"rotation")
# gold/silver dip-buying
def rsi(c,k=2):
    d=np.diff(c,prepend=c[0]); a=2/(k+1); up=np.zeros(len(c)); dn=np.zeros(len(c))
    for i in range(1,len(c)): up[i]=a*max(d[i],0)+(1-a)*up[i-1]; dn[i]=a*max(-d[i],0)+(1-a)*dn[i-1]
    return 100-100/(1+up/(dn+1e-12))
for s in ["GC","SI"]:
    for lo in [5,10,20]:
        c=C[s]; Rr=rsi(c); S200=ema(c,200); p=np.zeros(n); held=0
        for i in range(200,n):
            if p[i-1]>0: p[i]=0 if (Rr[i]>70 or held>=5) else 1; held=held+1 if p[i] else 0
            else: p[i]=1 if (Rr[i]<lo and c[i]>S200[i]) else 0; held=0
        single.append((s,f"dip RSI2<{lo} above 200d",stats(book({s:p}),"2001-01-01","2013-12-31"),stats(book({s:p}),"2014-01-01","2026-12-05")))
hold={s:(stats(R[s],"2001-01-01","2013-12-31"),stats(R[s],"2014-01-01","2026-12-05")) for s in SY}
print("HOLD each:", ", ".join(f"{NAME[s]} {hold[s][0][0]*100:+.0f}%/{hold[s][1][0]*100:+.0f}%" for s in SY))
ew=np.mean([R[s] for s in SY],axis=0); print("Hold all 12 equally:", "%+.1f%% / %+.1f%%"%(stats(ew,"2001-01-01","2013-12-31")[0]*100,stats(ew,"2014-01-01","2026-12-05")[0]*100))
res.sort(key=lambda r:-r[2][2])
print("\nPORTFOLIO RULES (ranked by 2001–13 Sharpe):")
for cat,nm,a,b in res[:10]: print(f"  {nm:50s} 2001–13 {a[0]*100:+5.1f}% dd{a[1]*100:3.0f} sh{a[2]:+.2f} | 2014–26 {b[0]*100:+5.1f}% dd{b[1]*100:3.0f} sh{b[2]:+.2f}")
single.sort(key=lambda r:-r[2][2])
print("\nSINGLE COMMODITY RULES (ranked by 2001–13 Sharpe):")
for s,nm,a,b in single[:14]: print(f"  {NAME[s]:9s} {nm:28s} 2001–13 {a[0]*100:+5.1f}% dd{a[1]*100:3.0f} sh{a[2]:+.2f} | 2014–26 {b[0]*100:+5.1f}% dd{b[1]*100:3.0f} sh{b[2]:+.2f} | hold {hold[s][1][0]*100:+.0f}%")
