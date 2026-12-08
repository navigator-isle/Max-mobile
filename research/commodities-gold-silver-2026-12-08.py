exec(open('cm_lab.py').read().split("res=[]; single=[]")[0])
for s in ["GC","SI"]:
    c=C[s]
    for k in [50,100,200]:
        S=np.array([np.nanmean(c[max(0,i-k+1):i+1]) for i in range(n)]); p=(c>S).astype(float); p[:k]=0
        a=stats(book({s:p}),"2001-01-01","2013-12-31"); b=stats(book({s:p}),"2014-01-01","2026-12-05")
        print(f"{NAME[s]} above {k}-day avg: {a[0]*100:+.1f}% dd{a[1]*100:.0f} | {b[0]*100:+.1f}% dd{b[1]*100:.0f}")
    a=stats(R[s],"2001-01-01","2013-12-31"); b=stats(R[s],"2014-01-01","2026-12-05"); print(f"{NAME[s]} hold: {a[0]*100:+.1f}% dd{a[1]*100:.0f} | {b[0]*100:+.1f}% dd{b[1]*100:.0f}")
# gold+silver pair switch: hold whichever is stronger over 120d if above 200d
c1,c2=C["GC"],C["SI"]; p1=np.zeros(n); p2=np.zeros(n)
for i in range(200,n):
    if i%21==0 or i==200:
        m1=c1[i]/c1[i-120]; m2=c2[i]/c2[i-120]; b=("GC" if m1>=m2 else "SI"); cc=C[b]
        ok=cc[i]>np.nanmean(cc[i-199:i+1]); p1[i]=1.0 if (b=="GC" and ok) else 0; p2[i]=1.0 if (b=="SI" and ok) else 0
    else: p1[i]=p1[i-1]; p2[i]=p2[i-1]
r=np.zeros(n); 
for s,p in [("GC",p1),("SI",p2)]:
    turn=np.abs(np.diff(np.r_[0,p])); r[1:]+=p[:-1]*R[s][1:]-turn[1:]*COST
a=stats(r,"2001-01-01","2013-12-31"); b=stats(r,"2014-01-01","2026-12-05"); print(f"gold/silver switch (stronger over 6 months, only above its 200-day avg, monthly): {a[0]*100:+.1f}% dd{a[1]*100:.0f} | {b[0]*100:+.1f}% dd{b[1]*100:.0f}")
