# Risk-trade lab (8 Dec 2026): one family of short-term rules tested on each market, fees included.
# Rules chosen on the first half of the data, judged on the unseen second half.
import json, numpy as np, glob, datetime, sys
from numpy.lib.stride_tricks import sliding_window_view as sw
def ema(x,n):
    a=2/(n+1); o=np.empty_like(x); o[0]=x[0]
    for i in range(1,len(x)): o[i]=a*x[i]+(1-a)*o[i-1]
    return o
def load_y(f):
    a=np.array(json.load(open(f)),dtype=float); return a[:,0],a[:,1],a[:,2],a[:,3],a[:,4]
def load_bin(f):
    a=np.array(json.load(open(f)),dtype=float); return a[:,0],a[:,1],a[:,2],a[:,3],a[:,4]
def load_pse(f):
    d=json.load(open(f)); ks=sorted(d,key=lambda k:datetime.datetime.strptime(k,"%b %d, %Y"))
    t=np.array([datetime.datetime.strptime(k,"%b %d, %Y").timestamp()*1000 for k in ks]); c=np.array([d[k][0] for k in ks],float); v=np.array([d[k][1] for k in ks],float)
    return t,c,c,c,c,v
M={
 "crypto":dict(bpd=24,buy=.0011,sell=.0011,short=False,files={s:("bin",f"{s}USDT.json") for s in ["BTC","ETH","SOL"]}),
 "us":dict(bpd=7,buy=.0005,sell=.0005,short=False,files={s:("y",f"y_{s}.json") for s in ["NVDA","TSLA","AMD","AAPL","META","MSFT","AMZN","GOOGL","SPY","QQQ"]}),
 "fx":dict(bpd=24,buy=.0001,sell=.0001,short=True,files={s:("y",f"y_{s}_X.json") for s in ["EURUSD","GBPUSD","USDJPY","AUDUSD","USDCAD"]}),
 "commod":dict(bpd=23,buy=.0003,sell=.0003,short=True,files={s:("y",f"y_{s}_F.json") for s in ["GC","SI","CL","NG","HG"]}),
 "pse":dict(bpd=1,buy=.0035,sell=.0095,short=False,files={}),
}
for f in glob.glob("/tmp/pse/*.px.json"):
    s=f.split("/")[-1].split(".")[0]
    if s!="AETF": M["pse"]["files"][s]=("pse",f)
def run(t,o,h,l,c,kind,p,bpd,buy,sell,short):
    n=len(c); A=ema(np.r_[np.abs(np.diff(c))[0],np.maximum(h[1:]-l[1:],np.maximum(abs(h[1:]-c[:-1]),abs(l[1:]-c[:-1])))] if bpd>1 else np.r_[0,np.abs(np.diff(c))],24 if bpd>1 else 14)
    if bpd==1: A=A*1.25
    F=int(p.get('f',0)*bpd); TF=ema(c,F) if F else None
    if kind=='ema': a=ema(c,max(2,int(p['a']*bpd))); b=ema(c,max(3,int(p['b']*bpd)))
    if kind=='brk':
        N=max(2,int(p['N']*bpd)); hh=np.r_[np.full(N,np.inf),sw(h,N).max(1)[:-1]]; ll=np.r_[np.full(N,-np.inf),sw(l,N).min(1)[:-1]]
    if kind=='rsi':
        d=np.diff(c,prepend=c[0]); up=ema(np.maximum(d,0),2); dn=ema(np.maximum(-d,0),2)+1e-12; R=100-100/(1+up/dn); E=ema(c,max(3,int(50*bpd)))
    eq=np.ones(n); cash=1.0; pos=0; q=0; ex=0; best=0; stop=0; ent=0; trades=0; wins=0
    st=max(F,int(20*bpd),3)
    for i in range(st,n):
        px=c[i]
        if pos:
            if pos>0: best=max(best,px); stop=max(stop,best-p.get('k',99)*A[i])
            else: best=min(best,px); stop=min(stop,best+p.get('k',99)*A[i])
            out=(pos>0 and px<stop) or (pos<0 and px>stop)
            if kind=='ema': out=out or (pos>0 and a[i]<b[i]) or (pos<0 and a[i]>b[i])
            if kind=='rsi': out=out or R[i]>p['x'] or i-ent>=p['T']*max(1,bpd//1)
            if out:
                if pos>0: cash=q*px*(1-sell); wins+=px>ex
                else: cash=q*(2*ex-px)*(1-sell); wins+=px<ex
                trades+=1; pos=0
        if not pos:
            up_ok = TF is None or px>TF[i]; dn_ok = TF is not None and px<TF[i]
            gl=gs=False
            if kind=='ema': gl=a[i]>b[i] and a[i-1]<=b[i-1] and up_ok; gs=short and a[i]<b[i] and a[i-1]>=b[i-1] and (TF is None or dn_ok)
            if kind=='brk': gl=px>hh[i] and up_ok; gs=short and px<ll[i] and (TF is None or dn_ok)
            if kind=='rsi': gl=R[i]<p['e'] and px>E[i]
            if gl or gs:
                pos=1 if gl else -1; q=cash*(1-buy)/px; ex=px; best=px; ent=i
                stop=px-pos*p.get('k',99)*A[i] if kind!='rsi' else px*(1-p['sl'])
        eq[i]=cash if not pos else (q*px if pos>0 else q*(2*ex-px))
    eq[:st]=1
    return eq,trades,wins
def stats(t,eq,i0,i1):
    yrs=(t[i1]-t[i0])/(365.25*864e5); e=eq[i0:i1+1]/eq[i0]; return e[-1]**(1/yrs)-1, float((1-e/np.maximum.accumulate(e)).max())
grid=[]
for a,b in [(1,5),(2,10),(1,10),(4,20)]:
    for f in [0,33,100]:
        for k in [3,6,9]: grid.append(('ema',dict(a=a,b=b,f=f,k=k)))
for N in [2,5,10,20]:
    for f in [0,100]:
        for k in [3,6]: grid.append(('brk',dict(N=N,f=f,k=k)))
for e in [10,25]:
    for x in [60,80]:
        for T in [3,10]: grid.append(('rsi',dict(e=e,x=x,T=T,sl=0.05)))
mk=sys.argv[1]; cfg=M[mk]; data={}
for s,(typ,f) in cfg["files"].items():
    try:
        z=load_y(f) if typ=="y" else load_bin(f) if typ=="bin" else load_pse(f)[:5]
        if typ=="pse":
            v=load_pse(f)[5]
            if len(z[4])<1500 or np.median(v[-250:])<20e6: continue
        data[s]=z
    except Exception as e: print("skip",s,e)
res={}
for kind,p in grid:
    key=kind+json.dumps(p,sort_keys=True); res[key]={}
    for s,(t,o,h,l,c) in data.items():
        eq,tr,w=run(t,o,h,l,c,kind,p,cfg["bpd"],cfg["buy"],cfg["sell"],cfg["short"]); n=len(c); mid=n//2
        res[key][s]=[*stats(t,eq,0,mid),*stats(t,eq,mid,n-1),tr,w]
bh={}
for s,(t,o,h,l,c) in data.items():
    n=len(c); mid=n//2; eq=c/c[0]; bh[s]=[*stats(t,eq,0,mid),*stats(t,eq,mid,n-1)]
t0=data[next(iter(data))][0]; n0=len(t0)
json.dump({"res":res,"bh":bh,"split":[datetime.datetime.utcfromtimestamp(t0[0]/1000).strftime("%Y-%m-%d"),datetime.datetime.utcfromtimestamp(t0[n0//2]/1000).strftime("%Y-%m-%d"),datetime.datetime.utcfromtimestamp(t0[-1]/1000).strftime("%Y-%m-%d")]},open(f"m_{mk}.json","w"),default=float)
print(mk,len(data),"symbols done")
