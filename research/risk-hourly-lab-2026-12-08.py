import json, numpy as np, itertools
FEE=0.0011
D={s:np.array(json.load(open(s+"USDT.json"))) for s in ["BTC","ETH","SOL"]}
def ema(x,n):
    a=2/(n+1); o=np.empty_like(x); o[0]=x[0]
    for i in range(1,len(x)): o[i]=a*x[i]+(1-a)*o[i-1]
    return o
def atr(h,l,c,n=24):
    tr=np.maximum(h[1:]-l[1:],np.maximum(abs(h[1:]-c[:-1]),abs(l[1:]-c[:-1]))); tr=np.r_[tr[0],tr]
    return ema(tr,n)
def rsi(c,n):
    d=np.diff(c,prepend=c[0]); up=ema(np.maximum(d,0),n); dn=ema(np.maximum(-d,0),n)+1e-12; return 100-100/(1+up/dn)
def run(a,kind,p):
    t,o,h,l,c=a.T; n=len(c); A=atr(h,l,c); E200=ema(c,p.get('f',200)) if p.get('f') else None
    eq=np.ones(n); cash=1.0; qty=0; stop=0; hi=0; ent=0; tr=0; wins=0
    if kind=='brk':
        N=p['N']; from numpy.lib.stride_tricks import sliding_window_view as sw; hh=np.r_[np.full(N,np.inf),sw(h,N).max(1)[:-1]]
    if kind=='ema': F=ema(c,p['a']); S=ema(c,p['b'])
    if kind=='rsi': R=rsi(c,2); E=ema(c,200)
    for i in range(201,n):
        px=c[i]
        if qty:
            if kind=='brk' or kind=='ema' and p.get('k'):
                hi=max(hi,px); stop=max(stop,hi-p['k']*A[i])
            ex=False
            if kind=='brk' and px<stop: ex=True
            if kind=='ema' and (F[i]<S[i] or (p.get('k') and px<stop)): ex=True
            if kind=='rsi' and (R[i]>p['x'] or i-ent>=p['T'] or px<stop): ex=True
            if ex:
                cash=qty*px*(1-FEE); tr+=1; wins+=px>entp; qty=0
        else:
            go=False
            filt= E200 is None or px>E200[i]
            if kind=='brk' and px>hh[i] and filt: go=True
            if kind=='ema' and F[i]>S[i] and F[i-1]<=S[i-1] and filt: go=True
            if kind=='rsi' and R[i]<p['e'] and px>E[i]: go=True
            if go:
                qty=cash*(1-FEE)/px; cash=0; hi=px; entp=px; ent=i; stop=px-(p.get('k') or 1e9)*A[i] if kind!='rsi' else px*(1-p['sl'])
        eq[i]=cash+qty*px
    eq[:201]=1
    return eq,tr,wins
def stats(eq,i0,i1):
    e=eq[i0:i1]/eq[i0]; yrs=(i1-i0)/8760; r=e[-1]**(1/yrs)-1; dd=(1-e/np.maximum.accumulate(e)).max(); return r,dd
grid=[]
for N in [24,48,96,168,336]:
    for k in [2,3,4,6]:
        for f in [None,200,800]: grid.append(('brk',dict(N=N,k=k,f=f)))
for a,b in [(12,48),(24,96),(50,200),(48,240)]:
    for k in [None,4,8]:
        for f in [None,800]: grid.append(('ema',dict(a=a,b=b,k=k,f=f)))
for e in [5,10,20]:
    for x in [50,70]:
        for T in [12,48]:
            for sl in [0.03,0.08]: grid.append(('rsi',dict(e=e,x=x,T=T,sl=sl)))
n=len(D['BTC']); mid=n//2
res=[]
for kind,p in grid:
    row=[]; trs=0
    for s in D:
        eq,tr,w=run(D[s],kind,p); trs+=tr
        row.append((stats(eq,201,mid),stats(eq,mid,n-1)))
    tr_=np.mean([r[0][0] for r in row]); te=np.mean([r[1][0] for r in row]); dtr=np.mean([r[0][1] for r in row]); dte=np.mean([r[1][1] for r in row])
    res.append((kind,p,tr_,dtr,te,dte,trs))
bh=[]
for s in D:
    c=D[s][:,4]; eq=c/c[0]; bh.append((stats(eq,201,mid),stats(eq,mid,n-1)))
print("buy&hold avg: train %.1f%% dd%.0f | test %.1f%% dd%.0f"%(np.mean([b[0][0] for b in bh])*100,np.mean([b[0][1] for b in bh])*100,np.mean([b[1][0] for b in bh])*100,np.mean([b[1][1] for b in bh])*100))
for s,b in zip(D,bh): print(s,"bh train %.0f%% test %.0f%%"%(b[0][0]*100,b[1][0]*100))
res.sort(key=lambda r:-r[2])
print("TOP by TRAIN (then see test):")
for r in res[:15]: print(r[0],r[1],"train %.1f%% dd%.0f | test %.1f%% dd%.0f | trades %d"%(r[2]*100,r[3]*100,r[4]*100,r[5]*100,r[6]))
json.dump([[r[0],r[1],r[2],r[3],r[4],r[5],r[6]] for r in res],open('res.json','w'))
