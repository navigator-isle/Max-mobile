# Hourly forex: London-open breakout of the Asian range, and hourly mean reversion (Bollinger fade). Cost 0.01%/side (majors' spread).
import json, numpy as np, datetime as dt
PAIRS=["EURUSD","GBPUSD","USDJPY","AUDUSD","USDCAD"]; COST=0.0001
def load(s): a=np.array(json.load(open(f"y_{s}_X.json")),float); return a
def stat(x,yrs):
    eq=np.cumprod(1+np.array(x)) if len(x) else np.array([1.0]); return (eq[-1]**(1/yrs)-1, (1-eq/np.maximum.accumulate(eq)).max(), (np.mean(np.array(x)>0) if len(x) else 0))
out=[]
for variant in ["london","fade"]:
  for P1 in ([(7,16),(7,12),(8,20)] if variant=="london" else [(24,2.0),(24,2.5),(48,2.5)]):
    tr={"a":[],"b":[]}
    for s in PAIRS:
        a=load(s); t=a[:,0]/1000; o,h,l,c=a[:,1],a[:,2],a[:,3],a[:,4]; mid=t[0]+(t[-1]-t[0])/2
        hrs=np.array([dt.datetime.utcfromtimestamp(x).hour for x in t]); dd_=np.array([int(x//86400) for x in t])
        if variant=="london":
            start,end=P1; i=0
            days=np.unique(dd_)
            for d in days:
                m=np.where(dd_==d)[0]; asia=m[hrs[m]<start]; sess=m[(hrs[m]>=start)&(hrs[m]<end)]
                if len(asia)<4 or len(sess)<3: continue
                hi,lo=h[asia].max(),l[asia].min(); pos=0
                for j in sess:
                    if pos==0:
                        if c[j]>hi: pos=1; ep=c[j]
                        elif c[j]<lo: pos=-1; ep=c[j]
                    else:
                        if (pos==1 and c[j]<lo) or (pos==-1 and c[j]>hi): break
                if pos: x=c[j]; r=pos*(x/ep-1)-2*COST; tr["a" if t[j]<mid else "b"].append(r)
        else:
            N,k=P1; pos=0
            for j in range(N,len(c)):
                w=c[j-N:j]; m_=w.mean(); sd=w.std()
                if pos==0:
                    if c[j]>m_+k*sd: pos=-1; ep=c[j]; ej=j
                    elif c[j]<m_-k*sd: pos=1; ep=c[j]; ej=j
                else:
                    if (pos==1 and (c[j]>=m_ or c[j]<ep*(1-0.01))) or (pos==-1 and (c[j]<=m_ or c[j]>ep*1.01)) or j-ej>48:
                        r=pos*(c[j]/ep-1)-2*COST; tr["a" if t[j]<mid else "b"].append(r); pos=0
    yrs=(load("EURUSD")[-1,0]-load("EURUSD")[0,0])/1000/86400/365.25/2
    A=stat(np.array(tr["a"])/len(PAIRS),yrs); B=stat(np.array(tr["b"])/len(PAIRS),yrs)
    print(f"{variant} {P1}: year 1 {A[0]*100:+.1f}% dd{A[1]*100:.1f} won {A[2]*100:.0f}% (n={len(tr['a'])}) | year 2 {B[0]*100:+.1f}% dd{B[1]*100:.1f} won {B[2]*100:.0f}% (n={len(tr['b'])})")
