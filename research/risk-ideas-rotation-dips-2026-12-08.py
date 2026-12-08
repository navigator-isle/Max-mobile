import json, numpy as np, datetime as dt
def cagr(eq,t0,t1,ts):
    i0=np.searchsorted(ts,t0); i1=np.searchsorted(ts,t1)-1; e=eq[i0:i1+1]/eq[i0]; y=(ts[i1]-ts[i0])/(365.25*864e5)
    return e[-1]**(1/y)-1, (1-e/np.maximum.accumulate(e)).max()
T=lambda s: dt.datetime.strptime(s,"%Y-%m-%d").timestamp()*1000
# ---------- (a) crypto rotation ----------
C=json.load(open("cdaily.json")); ts=np.array(sorted({r[0] for v in C.values() for r in v})); n=len(ts)
P={c:np.full(n,np.nan) for c in C}
for c,v in C.items():
    idx={t:i for i,t in enumerate(ts)}
    for t,p in v: P[c][idx[t]]=p
btc=P["BTC"]
def sma(x,k): 
    o=np.full(len(x),np.nan); cs=np.nancumsum(x); o[k-1:]=(cs[k-1:]-np.r_[0,cs[:-k]])/k; return o
FEE=.0011
print("CRYPTO ROTATION (weekly, survivors of today's top 20 — optimistic)")
res=[]
for L in [14,28,56,90]:
  for K in [1,2,3]:
    for F in [0,50,100]:
      bf=sma(btc,F) if F else None
      eq=np.ones(n); w={}; cash=1.0; val=1.0
      for i in range(120,n):
        # mark to market
        if w: val=sum(w[c]*P[c][i]/P[c][i-1] if not np.isnan(P[c][i]) else w[c] for c in w)+cash; w={c:w[c]*P[c][i]/P[c][i-1] for c in w}
        else: val=cash
        if i%7==0:
            ok= F==0 or btc[i]>bf[i]
            cand=[c for c in C if not np.isnan(P[c][i]) and not np.isnan(P[c][i-L])]
            top=sorted(cand,key=lambda c:-(P[c][i]/P[c][i-L]))[:K] if ok else []
            tgt={c:val/K for c in top}
            turn=sum(abs(tgt.get(c,0)-w.get(c,0)) for c in set(tgt)|set(w))
            val-=turn*FEE; w={c:val/K for c in top} if top else {}; cash=0 if top else val
        eq[i]=val
      a=cagr(eq,T("2019-06-01"),T("2023-01-01"),ts); b=cagr(eq,T("2023-01-01"),T("2026-12-08"),ts)
      res.append((a[0],a[1],b[0],b[1],L,K,F))
res.sort(key=lambda r:-r[0])
for r in res[:6]: print(f"  look {r[4]}d top{r[5]} BTC>{r[6]}d: 2019–22 {r[0]*100:+.0f}% dd{r[1]*100:.0f} | 2023–26 {r[2]*100:+.0f}% dd{r[3]*100:.0f}")
bh=btc/btc[120]; print("  BTC hold:", f"{cagr(np.nan_to_num(bh,nan=1),T('2019-06-01'),T('2023-01-01'),ts)[0]*100:+.0f}% / {cagr(np.nan_to_num(bh,nan=1),T('2023-01-01'),T('2026-12-08'),ts)[0]*100:+.0f}%")
# ---------- (b) SPY/QQQ RSI2 dip buying (daily) ----------
def rsi(c,k=2):
    d=np.diff(c,prepend=c[0]); a=2/(k+1); up=np.zeros(len(c)); dn=np.zeros(len(c))
    for i in range(1,len(c)): up[i]=a*max(d[i],0)+(1-a)*up[i-1]; dn[i]=a*max(-d[i],0)+(1-a)*dn[i-1]
    return 100-100/(1+up/(dn+1e-12))
print("\nUS INDEX DIP-BUYING (daily RSI-2, only above the 200-day average)")
for s in ["SPY","QQQ"]:
    d=np.array(json.load(open(f"d_{s}.json"))); t=d[:,0]*1000; o=d[:,1]; c=d[:,3]; R=rsi(c); S200=sma(c,200); S5=sma(c,5)
    for e,exitk in [(10,"5d"),(5,"5d"),(10,"rsi70"),(25,"5d")]:
        eq=np.ones(len(c)); inpos=False; q=0; cash=1.0; days=0; n_=0
        for i in range(200,len(c)):
            if inpos:
                if (exitk=="5d" and c[i]>S5[i]) or (exitk=="rsi70" and R[i]>70): cash=q*c[i]*(1-.0005); inpos=False
            elif R[i]<e and c[i]>S200[i]: q=cash*(1-.0005)/c[i]; inpos=True; n_+=1
            eq[i]=q*c[i] if inpos else cash; days+=inpos
        eq[:200]=1; a=cagr(eq,T("1995-01-01"),T("2011-01-01"),t) if s=="SPY" else cagr(eq,T("2000-01-01"),T("2011-01-01"),t); b=cagr(eq,T("2011-01-01"),T("2026-12-05"),t)
        print(f"  {s} RSI2<{e} exit {exitk}: early {a[0]*100:+.1f}% dd{a[1]*100:.0f} | 2011–26 {b[0]*100:+.1f}% dd{b[1]*100:.0f} | in market {days*100//(len(c)-200)}% | trades {n_}")
    bh=c/c[200]; print(f"  {s} hold: 2011–26 {cagr(bh,T('2011-01-01'),T('2026-12-05'),t)[0]*100:+.1f}%")
    # overnight: buy close sell next open
    on=np.r_[1,np.cumprod(o[1:]/c[:-1]*(1-.001))]; print(f"  {s} overnight only (buy close, sell open, 0.1% cost a day): 2011–26 {cagr(on,T('2011-01-01'),T('2026-12-05'),t)[0]*100:+.1f}%; before costs {cagr(np.r_[1,np.cumprod(o[1:]/c[:-1])],T('2011-01-01'),T('2026-12-05'),t)[0]*100:+.1f}%")
