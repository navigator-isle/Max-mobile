# PSE risk-trade lab (8 Dec 2026): short/medium-term rules on PSE Edge daily prices 2015–2026, fees: buy 0.35%, sell 0.95% (incl. tax).
import json, glob, datetime as dt, numpy as np
BUY, SELL = .0035, .0095
P={}; V={}
for f in glob.glob("/tmp/pse/*.px.json"):
    s=f.split("/")[-1].split(".")[0]; d=json.load(open(f))
    P[s]={dt.datetime.strptime(k,"%b %d, %Y").strftime("%Y-%m-%d"):v[0] for k,v in d.items()}; V[s]={dt.datetime.strptime(k,"%b %d, %Y").strftime("%Y-%m-%d"):v[1] for k,v in d.items()}
days=sorted(set(P["AETF"]) | set(P["BDO"])); days=[d for d in days if d>="2015-01-05"]; n=len(days)
syms=[s for s in P if s!="AETF"]
px=np.full((len(syms),n),np.nan); vl=np.zeros((len(syms),n))
for j,s in enumerate(syms):
    for i,d in enumerate(days):
        if d in P[s]: px[j,i]=P[s][d]; vl[j,i]=V[s][d]*1.0
# forward-fill prices (no trade days)
for j in range(len(syms)):
    last=np.nan
    for i in range(n):
        if np.isnan(px[j,i]): px[j,i]=last
        else: last=px[j,i]
# PSE Edge prices are NOT adjusted for splits/stock dividends; PSE's daily limit is −30%/+50%, so a bigger one-day move is a split → adjust history
adj=0
for j in range(len(syms)):
    for i in range(1,n):
        r=px[j,i]/px[j,i-1]
        if r<0.69 or r>1.51: px[j,:i]*=r; adj+=1
print("split adjustments:",adj)
etf=np.array([P["AETF"].get(d,np.nan) for d in days]); 
for i in range(1,n):
    if np.isnan(etf[i]): etf[i]=etf[i-1]
def sma(x,k): o=np.full(len(x),np.nan); c=np.nancumsum(x); o[k-1:]=(c[k-1:]-np.r_[0,c[:-k]])/k; return o
val60=np.array([[np.nansum(vl[j,max(0,i-60):i]) for i in range(n)] for j in range(len(syms))])
def yrs(i0,i1): return (dt.date.fromisoformat(days[i1])-dt.date.fromisoformat(days[i0])).days/365.25
def st(eq,a,b):
    i0=next(i for i,d in enumerate(days) if d>=a); i1=max(i for i,d in enumerate(days) if d<=b); e=eq[i0:i1+1]/eq[i0]
    return e[-1]**(1/yrs(i0,i1))-1, (1-e/np.maximum.accumulate(e)).max()
def rotation(L,K,H,F,top=30,stop=None,rev=False):
    eq=np.ones(n); hold={}; cash=1.0; fs=sma(etf,F) if F else None; trades=0
    for i in range(130,n):
        for s in list(hold):
            q,ep,hi=hold[s]; p=px[s,i]; hold[s]=(q,ep,max(hi,p))
            if stop and p<hi*(1-stop): cash+=q*p*(1-SELL); del hold[s]; trades+=1
        val=cash+sum(q*px[s,i] for s,(q,ep,hi) in hold.items())
        if (i-130)%H==0:
            ok= not F or etf[i]>fs[i]
            liq=[j for j in np.argsort(-val60[:,i])[:top] if val60[j,i]>0 and not np.isnan(px[j,i-L]) and px[j,i-L]>0]
            pick=sorted(liq,key=lambda j:(1 if rev else -1)*(px[j,i]/px[j,i-L]))[:K] if ok else []
            for s in list(hold):
                if s not in pick: q,ep,hi=hold[s]; cash+=q*px[s,i]*(1-SELL); del hold[s]; trades+=1
            each=val/K
            for s in pick:
                if s not in hold and cash>each*0.5: amt=min(cash,each); cash-=amt; hold[s]=(amt*(1-BUY)/px[s,i],px[s,i],px[s,i])
        eq[i]=cash+sum(q*px[s,i] for s,(q,ep,hi) in hold.items())
    eq[:130]=1; return eq,trades
def breakout(N,stop,F,top=30,K=5,volx=1.5):
    eq=np.ones(n); hold={}; cash=1.0; fs=sma(etf,F) if F else None; trades=0
    for i in range(260,n):
        for s in list(hold):
            q,ep,hi=hold[s]; p=px[s,i]; hold[s]=(q,ep,max(hi,p))
            if p<hold[s][2]*(1-stop): cash+=q*p*(1-SELL); del hold[s]; trades+=1
        val=cash+sum(q*px[s,i] for s,(q,ep,hi) in hold.items())
        if (not F or etf[i]>fs[i]) and len(hold)<K:
            liq=np.argsort(-val60[:,i])[:top]
            for j in liq:
                if j in hold or len(hold)>=K: continue
                if px[j,i]>np.nanmax(px[j,i-N:i]) and vl[j,i]>volx*val60[j,i]/60:
                    amt=min(cash,val/K)
                    if amt>val/K*0.5: cash-=amt; hold[j]=(amt*(1-BUY)/px[j,i],px[j,i],px[j,i])
        eq[i]=cash+sum(q*px[s,i] for s,(q,ep,hi) in hold.items())
    eq[:260]=1; return eq,trades
res=[]
for L in [20,60,120]:
    for K in [1,3,5]:
        for H in [5,20,60]:
            for F in [0,100,200]:
                for stop in [None,0.15]:
                  for rev in [False,True]:
                    eq,t=rotation(L,K,H,F,stop=stop,rev=rev); res.append(("rev" if rev else "rot",dict(L=L,K=K,H=H,F=F,stop=stop),st(eq,"2015-08-01","2020-12-31"),st(eq,"2021-01-01","2026-12-05"),t))
for N in [60,120,250]:
    for stop in [0.1,0.15,0.25]:
        for F in [0,200]:
            eq,t=breakout(N,stop,F); res.append(("brk",dict(N=N,stop=stop,F=F),st(eq,"2015-08-01","2020-12-31"),st(eq,"2021-01-01","2026-12-05"),t))
e=etf/etf[0]; print("PSEi ETF hold:", "2015–20 %+.1f%%  2021–26 %+.1f%%"%(st(e,"2015-08-01","2020-12-31")[0]*100, st(e,"2021-01-01","2026-12-05")[0]*100))
res.sort(key=lambda r:-r[2][0])
for r in res[:12]+[x for x in res if x[0]=='brk'][:4]+[x for x in res if x[0]=='rev'][:4]: print(r[0],r[1],"| 2015–20 %+.1f%% dd%.0f | 2021–26 %+.1f%% dd%.0f | trades %d"%(r[2][0]*100,r[2][1]*100,r[3][0]*100,r[3][1]*100,r[4]))
json.dump([[r[0],r[1],r[2],r[3],r[4]] for r in res],open("pse_risk.json","w"),default=float)
