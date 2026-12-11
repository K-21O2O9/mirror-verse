#!/usr/bin/env python3
import datetime as dt, json, random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'daily-challenge.json'
W,H,PW,PH=1450,350,24,28; G,J,S=2200.0,-680.0,260.0
NAMES=['Neon Switchback','Echo Circuit','Prism Paradox','Gravity Postcards','Twin-Tide Trial','Afterimage Alley','Comet Crossings','Pulse Garden','Glasswave Run','The Split Signal','Aurora Relay','Fractal Footrace','Mirage Express','The Luminous Detour','Orbit of Echoes']
def overlap(a,b): return a[0]<b[0]+b[2] and a[0]+a[2]>b[0] and a[1]<b[1]+b[3] and a[1]+a[3]>b[1]
def validate(a,b):
 gates=sorted((min(x[0],y[0])-54,max(x[0]+x[2],y[0]+y[2])+PW+4) for x,y in zip(a,b))
 if any(gates[i+1][0]-gates[i][1]<52 for i in range(len(gates)-1)): return False
 x,y,vy,ground,k=40.0,H-PH,0.0,True,0; step=1/240
 for _ in range(5000):
  if k<len(gates) and x>=gates[k][0] and ground: vy=J; ground=False; k+=1
  x+=S*step; vy+=G*step; y+=vy*step
  if y+PH>=H: y=H-PH; vy=0; ground=True
  for hazards in (a,b):
   for sx,sy,sw,sh in hazards:
    if overlap((x,y,PW,PH),(sx+3,sy+4,sw-6,sh-4)): return False
  if x>=W-65: return k==len(gates)
 return False
def make(day):
 r=random.Random(day.isoformat()); a=[]; b=[]
 for c in [250,520,790,1060,1280]:
  wa,wb=r.randint(34,42),r.randint(34,42); off=r.choice([-12,-8,8,12]); a.append([c-wa//2,H-22,wa,22]); b.append([c+off-wb//2,H-22,wb,22])
 if not validate(a,b): raise RuntimeError('Shared-input beatability simulation failed')
 la=[[x,205,r.randint(80,120),14] for x in r.sample([360,640,900,1160],2)]; lb=[[x,205,r.randint(80,120),14] for x in r.sample([320,600,880,1140],2)]
 name=r.choice(NAMES)+r.choice(['',' : Twin Worlds',' : After Dark',' : Remix'])
 def world(haz,ledges): return {'spawn':{'x':40,'y':320},'platforms':[[0,H,W,50]]+ledges,'spikes':[{'x':x,'y':y,'w':w,'h':h} for x,y,w,h in haz],'exit':{'x':W-50,'y':H-60,'w':34,'h':60}}
 return {'id':'DAILY-'+day.isoformat(),'name':name,'targetTime':15,'worldW':W,'worldH':400,'isDaily':True,'dailyDate':day.isoformat(),'p1':world(a,la),'p2':world(b,lb)}
def main():
 day=dt.datetime.now(dt.timezone.utc).date(); level=make(day); OUT.write_text(json.dumps({'date':day.isoformat(),'generatorVersion':1,'level':level},indent=2)+'\n',encoding='utf-8'); print('Generated and physics-validated',level['id'],level['name'])
if __name__=='__main__': main()
