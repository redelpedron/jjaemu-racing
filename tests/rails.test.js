// Rail collisions, using the game's own rail() and the real physics: containment, how hard hits scrape off speed, the meow, and wall-hugging laps.
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 e.eval(`globalThis.__env={air:false,slope:0,side:0,vert:0,wet:0,temp:34,wind:0,draft:0,surf:()=>({mu:1,drag:0,bump:0})};
 // how far the car's body still reaches past the rail's face after rail() has run (should be ~0), measured the way rail() measures it
 globalThis.__over=g=>{const[fx,fz]=railFoot(g),dx=car.x-fx,dz=car.z-fz,d=Math.hypot(dx,dz),rx=dx/d,rz=dz/d,sn=Math.sin(car.yaw),cs=Math.cos(car.yaw);return d+1.15*Math.abs(rx*cs-rz*sn)+2.2*Math.abs(rx*sn+rz*cs)-RI};
 // the straightest stretch of any track (smallest heading change over the next 150 m): impacts measured there are really at the stated angle
 globalThis.__straight=()=>{let best=null;for(let m=0;m<3;m++){buildTrack(m);for(let i=0;i<N;i++){const a=Math.atan2(TG[i].x,TG[i].z);let w=0;for(let k=10;k<=110;k+=10){const j=(i+k)%N;let d=Math.abs(Math.atan2(TG[j].x,TG[j].z)-a);if(d>Math.PI)d=2*Math.PI-d;w=Math.max(w,d)}if(!best||w<best.w)best={m,i,w}}}return best};
 // 3 s at full throttle starting 12 m off the centre of that stretch, pointing at the rail at ang radians relative to the road
 globalThis.__hit=ang=>{const S=__straight(),i0=S.i;buildTrack(S.m);car=newCar(0);car.tires.forEach(t=>t.t=85);car.x=P[i0].x+12*TG[i0].z;car.z=P[i0].z-12*TG[i0].x;car.yaw=Math.atan2(TG[i0].x,TG[i0].z)+ang;car.u=50;drift=charge=0;railMeowAt=-1e4;
  const meows=[],keep=bumpMeow;bumpMeow=(x,z,k)=>meows.push(+k.toFixed(2));let worst=-9,minU=99,nan=false;
  for(let s=0;s<240*3;s++){const g=nearest();stepCar(car,{throttle:1,brake:0,steer:0,drift:0,boost:0},__env,1/240);rail(g,1/240);worst=Math.max(worst,__over(g));minU=Math.min(minU,car.u);
   if(![car.x,car.z,car.u,car.v,car.yaw,car.r].every(Number.isFinite))nan=true}
  bumpMeow=keep;return{worst,minU,end:car.u,meows,nan,driftKept:drift!==0}}`);
 const sl=e.eval('__straight()');console.log(`   impacts are measured on track ${sl.m}, from sample ${sl.i}: the road turns at most ${(sl.w*57.3).toFixed(1)} degrees over the next 150 m`);ok(sl.w<.05,'a straight enough stretch exists to measure impact angles on');
 const r={};for(const a of[.05,.15,.35,.7,1.2])r[a]=e.eval(`__hit(${a})`);
 ok(Object.values(r).every(x=>!x.nan&&x.worst<.06),`the rail contains the car at every angle (worst overlap ${Math.max(...Object.values(r).map(x=>x.worst)).toFixed(3)} m, no NaN)`);
 const mins=[.05,.15,.35,.7,1.2].map(a=>r[a].minU);ok(mins.every((m,i)=>i==0||m<mins[i-1]),`harder hits cost more speed: lowest speeds ${mins.map(m=>m.toFixed(0)).join(' > ')} m/s for hits of 3, 9, 20, 40 and 69 degrees`);
 ok(r[.05].minU>48,'a 3 degree scrape at 180 km/h barely slows the car');ok(r[.35].minU>25&&r[.35].minU<45,`a 20 degree hit dips to ${r[.35].minU.toFixed(0)} m/s but is not a dead stop (the nose now swings along the rail)`);
 ok(r[1.2].end>3,'a nearly head-on hit stops the car, which then drives away again');
 ok(r[.05].meows.length==0,'a glancing scrape is silent');ok(r[.15].meows.length>=1&&r[.35].meows.length>=1&&r[.35].meows[0]>=.9,`hard hits meow, louder the harder (volume factors ${r[.15].meows[0]} then ${r[.35].meows[0]})`);
 // wall-hugging laps: aim 16.5 m off the centreline, flat out, on both sides of tracks 0 and 1
 e.eval(`globalThis.__hug=(m,side)=>{buildTrack(m);car=newCar(0);car.tires.forEach(t=>t.t=85);car.x=P[0].x;car.z=P[0].z;car.yaw=Math.atan2(TG[0].x,TG[0].z);car.u=10;
  let g=0,prev=0,prog=0,T=0,worst=-9,nan=false,ds=L/N;
  for(let s=0;s<240*150;s++){let bd=1e9,base=g;for(let k=-30;k<=30;k++){const i=(base+k+N)%N,d=(P[i].x-car.x)**2+(P[i].z-car.z)**2;if(d<bd){bd=d;g=i}}
   prog+=((g-prev+N+N/2)%N)-N/2;prev=g;if(prog>=N-10)return{done:true,T,worst,nan};
   const ti=(g+Math.round((8+.3*car.u)/ds))%N,tx=P[ti].x+TG[ti].z*16.5*side,tz=P[ti].z-TG[ti].x*16.5*side,dx=tx-car.x,dz=tz-car.z,sy=Math.sin(car.yaw),cy=Math.cos(car.yaw),
    al=Math.atan2(dx*cy-dz*sy,dx*sy+dz*cy),dl=Math.atan(2*2.8*Math.sin(al)/Math.hypot(dx,dz)),mx=Math.min(.5,2.8*20/Math.max(1,car.u*car.u)+.1);
   stepCar(car,{throttle:car.u<56?1:0,brake:0,steer:Math.max(-1,Math.min(1,dl/mx)),drift:0,boost:0},__env,1/240);rail(g,1/240);T+=1/240;worst=Math.max(worst,__over(g));
   if(![car.x,car.z,car.u,car.v,car.yaw,car.r].every(Number.isFinite)){nan=true;break}}
  return{done:false,T,worst,nan}}`);
 for(const m of[0,1])for(const side of[1,-1]){const h=e.eval(`__hug(${m},${side})`);ok(h.done&&!h.nan&&h.worst<.06,`track ${m}, hugging the ${side>0?'left':'right'} rail flat out: ${h.done?'lap in '+h.T.toFixed(0)+' s':'DID NOT FINISH'}, worst overlap ${h.worst.toFixed(3)} m`)}
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
// Narrow roads (the 9 m mountain runs): the rail is measured from the centreline itself, not from the nearest road sample ~2.7 m away,
// so driving alongside a rail is not a string of impacts, and a hit there costs what the same hit costs on a wide loop.
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 e.eval(`globalThis.__env={air:false,slope:0,side:0,vert:0,wet:0,temp:34,wind:0,draft:0,surf:()=>({mu:1,drag:0,bump:0})}`);
 // parked against the rail, pointing along the road, at every sample of the run: rail() should find nothing to push against
 const ph=e.eval(`buildTrack(3);let n=0,m=0;for(let i=S0+2;i<FIN-2;i+=3)for(const sd of[1,-1]){const t=TG[i],o=(RI-1.15-.05)*sd;car=newCar(0);car.x=(P[i].x+P[i+1].x)/2+o*t.z;car.z=(P[i].z+P[i+1].z)/2-o*t.x;
  car.yaw=Math.atan2(t.x+TG[i+1].x,t.z+TG[i+1].z);car.u=30;rail(nearest(),1/240);m++;if(car.u<29.9||Math.abs(car.v)>.1)n++}[n,m]`);
 ok(ph[0]<=ph[1]*.02,`mountain road: a car alongside the rail, pointing along the road, is left alone (${ph[0]} phantom hits in ${ph[1]} spots)`);
 e.eval(`globalThis.__hit2=(m,ang,u0)=>{buildTrack(m);let best=null;for(let i=50;i<N-150;i++){const a=Math.atan2(TG[i].x,TG[i].z);let w=0;for(let k=5;k<=60;k+=5){let d=Math.abs(Math.atan2(TG[i+k].x,TG[i+k].z)-a);if(d>Math.PI)d=2*Math.PI-d;w=Math.max(w,d)}if(!best||w<best.w)best={i,w}}
  const i0=best.i,off=W-2;car=newCar(0);car.tires.forEach(t=>t.t=85);car.x=P[i0].x+off*TG[i0].z;car.z=P[i0].z-off*TG[i0].x;car.yaw=Math.atan2(TG[i0].x,TG[i0].z)+ang;car.u=u0;drift=charge=0;railMeowAt=-1e4;
  let hit=-1,minU=99;for(let s=0;s<240*3;s++){const g=nearest();stepCar(car,{throttle:1,brake:0,steer:0,drift:0,boost:0},__env,1/240);const u=car.u;rail(g,1/240);if(hit<0&&car.u<u-.01)hit=s;if(hit>=0){minU=Math.min(minU,car.u);if(s-hit>240)break}}return minU}`);
 for(const[a,u]of[[.1,30],[.35,50]]){const narrow=e.eval(`__hit2(3,${a},${u})`),wide=e.eval(`__hit2(0,${a},${u})`);
  ok(narrow>wide*.85,`a ${(a*57.3).toFixed(0)} degree hit at ${u*3.6|0} km/h costs about the same on the mountain road (down to ${narrow.toFixed(0)} m/s) as on a loop (${wide.toFixed(0)} m/s)`)}
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
