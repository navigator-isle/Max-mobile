exec(open('pse_risk.py').read().split("def rotation")[0])
def burst(thr,vx_min,H,K=5,stop=None,F=0,top=50,down=False):
    eq=np.ones(n); hold={}; cash=1.0; tr=0; w=0; fs=sma(etf,F) if F else None
    for i in range(130,n):
        for s in list(hold):
            q,ent,hi,cost=hold[s]; p=px[s,i]; hold[s]=(q,ent,max(hi,p),cost)
            if i-ent>=H or (stop and p<hold[s][2]*(1-stop)):
                got=q*p*(1-SELL); cash+=got; tr+=1; w+=got>cost; del hold[s]
        val=cash+sum(q*px[s,i] for s,(q,e,h,c) in hold.items())
        if not F or etf[i]>fs[i]:
            liq=np.argsort(-val60[:,i])[:top]
            sig=[j for j in liq if j not in hold and ((px[j,i]/px[j,i-1]-1>thr) if not down else (px[j,i]/px[j,i-1]-1<-thr)) and vl[j,i]>vx_min*val60[j,i]/60]
            for j in sorted(sig,key=lambda j:-vl[j,i]/(val60[j,i]+1)):
                if len(hold)>=K: break
                amt=min(cash,val/K)
                if amt<val/K*0.5: break
                cash-=amt; hold[j]=(amt*(1-BUY)/px[j,i],i,px[j,i],amt)
        eq[i]=cash+sum(q*px[s,i] for s,(q,e,h,c) in hold.items())
    eq[:130]=1; return eq,tr,w
rows=[]
for down in [False,True]:
  for thr in [0.05,0.08,0.12]:
    for vx in [2,3]:
      for H in [5,10,20]:
        for stop in [None,0.1]:
          for F in [0,100]:
            eq,tr,w=burst(thr,vx,H,stop=stop,F=F,down=down)
            rows.append(("drop" if down else "jump",thr,vx,H,stop,F,st(eq,"2015-08-01","2020-12-31"),st(eq,"2021-01-01","2026-12-05"),tr,w))
rows.sort(key=lambda r:-r[6][0])
for r in rows[:12]: print(f"{r[0]} ≥{r[1]*100:.0f}% vol×{r[2]} hold {r[3]}d stop {r[4]} PSEi>{r[5]}d | 2015–20 {r[6][0]*100:+.1f}% dd{r[6][1]*100:.0f} | 2021–26 {r[7][0]*100:+.1f}% dd{r[7][1]*100:.0f} | trades {r[8]} won {r[9]*100//max(r[8],1)}%")
