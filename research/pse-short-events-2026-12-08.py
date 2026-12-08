exec(open('pse_risk.py').read().split("def rotation")[0])
RT=BUY+SELL
# event study: big moves in liquid stocks (top 50 by 60-day value), forward returns net of fees
def ev(cond,label):
    out={1:[],3:[],5:[],10:[]}
    for i in range(130,n-11):
        liq=set(np.argsort(-val60[:,i])[:50])
        for j in liq:
            r=px[j,i]/px[j,i-1]-1; vx=vl[j,i]/(val60[j,i]/60+1)
            if cond(r,vx):
                for h in out: out[h].append(px[j,i+h]/px[j,i]-1-RT)
    print(label, " | ".join(f"{h}d: {np.mean(v)*100:+.2f}% (win {np.mean(np.array(v)>0)*100:.0f}%, n={len(v)})" for h,v in out.items()))
ev(lambda r,v: r>0.08 and v>3,"after a +8% day on 3× value:")
ev(lambda r,v: r>0.15,"after a +15% day:")
ev(lambda r,v: r<-0.08 and v>3,"after a −8% day on 3× value:")
ev(lambda r,v: r<-0.15,"after a −15% day:")
# turn of month on the PSEi ETF: buy last 2 trading days, sell after 3rd day
mon=[d[:7] for d in days]; g=[]
for i in range(2,n-4):
    if mon[i]!=mon[i+1]: g.append(etf[i+3]/etf[i-1]-1)
print(f"turn of month (PSEi ETF, 4 days): {np.mean(g)*100:+.2f}% before fees, {np.mean(g)*100-RT*100:+.2f}% after (n={len(g)})")
