# US stocks short-term lab (8 Dec 2026): ~80 large US companies, daily 2004–2026 (Yahoo, split/dividend-adjusted), fees 0.05%/side.
# Choose on 2005–2014, check on unseen 2015–2026. Survivor bias: these are companies still big today.
import json, os, numpy as np, datetime as dt
ETF={"AGG","DIA","EEM","EFA","GLD","IEF","IWM","MDY","QQQ","RSP","SHY","SPY","TLT","VNQ","XLB","XLE","XLF","XLI","XLK","XLP","XLU","XLV","XLY"}
F=0.0005
raw={}
for f in os.listdir("/tmp/us2"):
    s=f[:-5]; r=json.load(open("/tmp/us2/"+f))["chart"]["result"][0]; q=r["indicators"]["quote"][0]; adj=r["indicators"]["adjclose"][0]["adjclose"]
    raw[s]=(r["timestamp"],q["open"],q["close"],adj,q["volume"])
days=sorted(set(raw["SPY"][0])); idx={t:i for i,t in enumerate(days)}; n=len(days)
syms=[s for s in raw if s not in ETF]
A=np.full((len(syms),n),np.nan); V=np.zeros((len(syms),n))
for j,s in enumerate(syms):
    t,o,c,a,v=raw[s]
    for k in range(len(t)):
        if t[k] in idx and a[k]: A[j,idx[t[k]]]=a[k]; V[j,idx[t[k]]]=(v[k] or 0)*(c[k] or 0)
spy=np.full(n,np.nan)
t,o,c,a,v=raw["SPY"]
for k in range(len(t)): spy[idx[t[k]]]=a[k]
date=[dt.date.fromtimestamp(x).isoformat() for x in days]
def sma(x,k): o=np.full(len(x),np.nan); cs=np.nancumsum(x); o[k-1:]=(cs[k-1:]-np.r_[0,cs[:-k]])/k; return o
S200=sma(spy,200); S100=sma(spy,100)
V20=np.array([sma(V[j],20) for j in range(len(syms))])
def st(eq,a,b):
    m=np.array([a<=d<=b for d in date]); e=eq[m]/eq[m][0]; y=m.sum()/252; return e[-1]**(1/y)-1,(1-e/np.maximum.accumulate(e)).max()
def sim(entry,exitf,K=5,filt=None,start=210):
    eq=np.ones(n); cash=1.0; hold={}; tr=0; w=0
    for i in range(start,n):
        for j in list(hold):
            q,ei,cost=hold[j]
            if exitf(j,i,ei):
                got=q*A[j,i]*(1-F); cash+=got; tr+=1; w+=got>cost; del hold[j]
        val=cash+sum(q*A[j,i] for j,(q,ei,c) in hold.items())
        if filt is None or filt(i):
            for j in entry(i):
                if len(hold)>=K: break
                if j in hold: continue
                amt=min(cash,val/K)
                if amt<val/K*0.5: break
                cash-=amt; hold[j]=(amt*(1-F)/A[j,i],i,amt)
        eq[i]=cash+sum(q*A[j,i] for j,(q,ei,c) in hold.items())
    eq[:start]=1; return eq,tr,w
res=[]
def add(nm,eq,tr,w): res.append((nm,st(eq,"2005-01-01","2014-12-31"),st(eq,"2015-01-01","2026-12-05"),tr,w))
fil={"none":None,"SPY>200d":lambda i: spy[i]>S200[i],"SPY>100d":lambda i: spy[i]>S100[i]}
R1=np.full_like(A,np.nan); R1[:,1:]=A[:,1:]/A[:,:-1]-1
# 1) burst: up X% on k× 20-day avg value, hold H
for X in [0.03,0.05,0.08]:
  for k in [2,3]:
    for H in [5,10,20]:
      for fn in ["none","SPY>200d"]:
        ent=lambda i,X=X,k=k: [j for j in np.argsort(-np.nan_to_num(R1[:,i])) if R1[j,i]>=X and V[j,i]>=k*V20[j,i-1]]
        eq,tr,w=sim(ent,lambda j,i,ei,H=H: i-ei>=H,filt=fil[fn]); add(f"burst +{X*100:.0f}% on {k}× value, hold {H}d, {fn}",eq,tr,w)
# 2) RSI2 dip-buying on stocks above their 200d (Connors)
def rsi2(x):
    d=np.diff(x,prepend=x[0]); a=2/3; up=np.zeros(len(x)); dn=np.zeros(len(x))
    for i in range(1,len(x)):
        if np.isnan(d[i]): up[i]=up[i-1]; dn[i]=dn[i-1]; continue
        up[i]=a*max(d[i],0)+(1-a)*up[i-1]; dn[i]=a*max(-d[i],0)+(1-a)*dn[i-1]
    return 100-100/(1+up/(dn+1e-12))
RS=np.array([rsi2(A[j]) for j in range(len(syms))]); S200s=np.array([sma(A[j],200) for j in range(len(syms))]); S5=np.array([sma(A[j],5) for j in range(len(syms))])
for lo in [5,10]:
    for ex in ["5d","rsi70","3days"]:
        for fn in ["none","SPY>200d"]:
            ent=lambda i,lo=lo: [j for j in np.argsort(np.nan_to_num(RS[:,i],nan=100)) if RS[j,i]<lo and A[j,i]>S200s[j,i]]
            exf={"5d":lambda j,i,ei: A[j,i]>S5[j,i],"rsi70":lambda j,i,ei: RS[j,i]>70,"3days":lambda j,i,ei: i-ei>=3}[ex]
            eq,tr,w=sim(ent,exf,filt=fil[fn]); add(f"dip RSI2<{lo} above 200d, exit {ex}, {fn}",eq,tr,w)
# 3) weekly rotation top K by L-day momentum (rebalance every 5 days)
for L in [20,60,126,252]:
    for K in [3,5]:
        for fn in ["none","SPY>200d","SPY>100d"]:
            eq=np.ones(n); cash=1.0; hold={}; tr=0
            for i in range(260,n):
                if (i-260)%5==0:
                    val=cash+sum(q*A[j,i] for j,q in hold.items())
                    ok=fil[fn] is None or fil[fn](i)
                    m=np.nan_to_num(A[:,i]/A[:,i-L],nan=-9); top=list(np.argsort(-m)[:K]) if ok else []
                    for j in list(hold):
                        if j not in top: cash+=hold[j]*A[j,i]*(1-F); del hold[j]; tr+=1
                    val=cash+sum(q*A[j,i] for j,q in hold.items())
                    for j in top:
                        if j not in hold: amt=min(cash,val/K); cash-=amt; hold[j]=amt*(1-F)/A[j,i]
                eq[i]=cash+sum(q*A[j,i] for j,q in hold.items())
            eq[:260]=1; add(f"rotation top {K} by {L}d, weekly, {fn}",eq,tr,0)
# 4) weekly reversal: buy the K worst 5-day losers
for K in [3,5]:
    for fn in ["none","SPY>200d"]:
        ent=lambda i: [j for j in np.argsort(np.nan_to_num(A[:,i]/A[:,i-5],nan=9))]
        eq,tr,w=sim(lambda i: ent(i) if i%5==0 else [],lambda j,i,ei: i-ei>=5,K=K,filt=fil[fn]); add(f"weekly reversal: {K} worst 5-day losers, hold 5d, {fn}",eq,tr,w)
eqs=spy/spy[210]; eqs[:210]=1; print("SPY hold: 2005–14 %+.1f%% | 2015–26 %+.1f%%"%(st(eqs,"2005-01-01","2014-12-31")[0]*100,st(eqs,"2015-01-01","2026-12-05")[0]*100))
ew=np.nanmean(np.nan_to_num(R1,nan=0),axis=0); eqe=np.cumprod(1+ew); print("equal-weight all %d stocks: 2005–14 %+.1f%% | 2015–26 %+.1f%%"%(len(syms),st(eqe,"2005-01-01","2014-12-31")[0]*100,st(eqe,"2015-01-01","2026-12-05")[0]*100))
res.sort(key=lambda r:-r[1][0])
for r in res[:14]: print(f"{r[0]:58s} 2005–14 {r[1][0]*100:+5.1f}% dd{r[1][1]*100:3.0f} | 2015–26 {r[2][0]*100:+5.1f}% dd{r[2][1]*100:3.0f} | trades {r[3]}" + (f" won {r[4]*100//max(r[3],1)}%" if r[4] else ""))
json.dump([[r[0],r[1],r[2],r[3],r[4]] for r in res],open("us_short.json","w"),default=float)
