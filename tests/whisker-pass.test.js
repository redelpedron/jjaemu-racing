// Whisker Pass, the two mountain-road maps (downhill and uphill): the menu, the road's real dimensions, the ground under it, the budgets,
// and a bot that drives each one from start to finish on the real game loop with the keys a player has.
const {create,terrainProbe}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 // ---- the menu
 const cards=e.all.filter(x=>x.dataset&&x.dataset.map!==undefined);
 ok(cards.length==5&&cards.every(c=>c.querySelector('canvas')),'the track picker has five cards, each with a preview');
 ok(e.eval('STR.en.maps')[3]=='Whisker Pass Downhill'&&e.eval('STR.en.maps')[4]=='Whisker Pass Uphill'&&e.eval('STR.ko.maps')[3]=='수염 고개 내리막'&&e.eval('STR.ko.maps')[4]=='수염 고개 오르막'&&e.eval('STR.en.maps.length')==5&&e.eval('STR.ko.maps.length')==5,'both modes are named in English and Korean');
 ok(e.eval('MAPS[3].run')==1&&e.eval('MAPS[4].run')==1&&e.eval('MAPS[0].run')===undefined,'maps 3 and 4 are runs; the three loops are not');
 e.byId.go.onclick();cards[3].onclick();ok(e.eval('map')==3&&e.eval('RUN')==1&&e.eval('on')==1&&e.eval('localStorage.jjaemuMap')=='3','picking the Downhill card starts the run on map 3 and remembers the choice');
 e.eval('menu()');
 const dims={};
 for(const m of[3,4]){e.eval(`buildTrack(${m})`);const name=m==3?'downhill':'uphill';
  const d=e.eval(`(()=>{const ds=L/N;let g=0,mr=1e9,mn=1e9;
   for(let i=S0+1;i<=FIN;i++)g=Math.max(g,Math.abs((P[i].y-P[i-1].y)/Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z)));
   for(let i=S0+5;i<=FIN-5;i+=1){const a=P[i-5],b=P[i],c=P[i+5],A=Math.hypot(b.x-a.x,b.z-a.z),B=Math.hypot(c.x-b.x,c.z-b.z),C=Math.hypot(c.x-a.x,c.z-a.z),ar=Math.abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x));if(ar>1e-6)mr=Math.min(mr,A*B*C/(2*ar))}
   for(let i=0;i<N;i+=2)for(let j=i+1;j<N;j+=2)if((j-i)*ds>90)mn=Math.min(mn,Math.hypot(P[i].x-P[j].x,P[i].z-P[j].z));
   // hairpins: unbroken stretches of bend tighter than 30 m that turn the road through at least 150 degrees
   let hp=0,run=0,sign=0;const ang=i=>Math.atan2(TG[i].x,TG[i].z);
   for(let i=1;i<N;i++){let da=ang(i)-ang(i-1);da=Math.atan2(Math.sin(da),Math.cos(da));const R=Math.abs(da)>1e-9?ds/Math.abs(da):1e9;
    if(R<30&&(sign==0||Math.sign(da)==sign)){sign=Math.sign(da);run+=Math.abs(da)}else{if(run>=150*Math.PI/180)hp++;run=R<30?Math.abs(da):0;sign=R<30?Math.sign(da):0}}
   if(run>=150*Math.PI/180)hp++;
   return{L:L,W,drop:P[S0].y-P[FIN].y,y0:P[0].y,yN:P[N-1].y,maxGrade:g,minRadius:mr,clear:mn,hairpins:hp,avg:(P[S0].y-P[FIN].y)/L}})()`);
  dims[m]=d;
  ok(d.W==4.5&&d.L>2400&&d.L<2900,`${name}: a ${2*d.W} m road, ${(d.L/1000).toFixed(2)} km long (the car is 2.3 m wide; the loops' 30 m roads are 13 car-widths)`);
  ok(m==3?d.drop>150&&d.drop<220:d.drop<-150&&d.drop>-220,`${name}: ${m==3?'falls':'climbs'} ${Math.abs(d.drop).toFixed(0)} m between the lines, ${(Math.abs(d.avg)*100).toFixed(1)}% on average`);
  ok(d.maxGrade<.11,`${name}: no gradient steeper than ${(d.maxGrade*100).toFixed(1)}% (limit 11%)`);
  ok(d.minRadius>=20,`${name}: no bend tighter than ${d.minRadius.toFixed(1)} m radius (the hairpins are 24 m)`);
  ok(d.hairpins==5,`${name}: ${d.hairpins} consecutive hairpins`);
  ok(d.clear>=44,`${name}: stretches of road side by side are at least ${d.clear.toFixed(1)} m apart (the benches need 45 m centre to centre)`);
  // the ground
  const{meshY}=terrainProbe(e),H=(x,z)=>e.eval(`H(${x},${z})`),P=e.eval('P.map(p=>[p.x,p.y,p.z])'),TG=e.eval('TG.map(t=>[t.x,t.z])'),N=e.eval('N'),S0=e.eval('S0'),FIN=e.eval('FIN');
  let c=0,x=0,kerb=-9,rail=-9,nan=0;
  for(let i=S0;i<=FIN;i++){const[px,py,pz]=P[i],[tx,tz]=TG[i];c=Math.max(c,Math.abs(H(px,pz)-py));
   for(const s of[-1,1])for(const l of[0,3,4.5,5.2,5.7,6.2,6.7]){const qx=px+tz*l*s,qz=pz-tx*l*s,h=H(qx,qz);x=Math.max(x,Math.abs(h-py));const mY=meshY(qx,qz);if(isNaN(mY)){nan++;continue}if(l<=5.7)kerb=Math.max(kerb,mY-h);else rail=Math.max(rail,mY-h)}}
  ok(c<.08&&x<.12,`${name}: the ground is the road's height to within ${(c*100).toFixed(1)} cm at the centre and ${(x*100).toFixed(1)} cm anywhere across asphalt, kerbs and rails`);
  ok(nan==0&&kerb<=-.05&&rail<=.25,`${name}: the drawn terrain stays ${(-kerb*100).toFixed(0)} cm under the kerbs and ${(rail*100).toFixed(0)} cm relative to the ground at the rails (limits: 5 cm under, 25 cm over)`);
  e.eval(`start(${m})`);e.frame(16.7);const cs=e.census();
  ok(cs.drawCalls<=110&&cs.triangles<=200000,`${name}: inside the budgets: ${cs.drawCalls} draw calls, ${cs.triangles.toLocaleString()} triangles`);
  ok(e.eval('LAKE')==0&&e.eval('ai.every(a=>!a.m.visible)')&&e.eval('LM')!==null,`${name}: no lake, no rivals on the road, and a racing line`);
  ok(/\/01$/.test(e.byId['h-lap'].textContent),`${name}: the lap counter reads ${e.byId['h-lap'].textContent}`);
 }
 // the uphill road is the downhill road backwards
 e.eval('buildTrack(3)');const Pd=e.eval('P.map(p=>[p.x,p.y,p.z])');e.eval('buildTrack(4)');const Pu=e.eval('P.map(p=>[p.x,p.y,p.z])');
 let dh=0,dv=0;for(let i=1;i<Pu.length;i++){const a=Pu[i],b=Pd[Pu.length-i];dh=Math.max(dh,Math.hypot(a[0]-b[0],a[2]-b[2]));dv=Math.max(dv,Math.abs(a[1]-b[1]))}
 ok(dh<.3&&dv<.1,`the uphill map is the downhill road run backwards (largest difference ${dh.toFixed(2)} m across, ${dv.toFixed(2)} m in height)`);
 ok(dims[3].y0-dims[3].yN>150&&dims[4].yN-dims[4].y0>150,'the downhill map starts at the top and the uphill map starts at the bottom');
 // ---- a bot drives each road from the start line to the finish line: digital steering and throttle, aiming along the racing line, at 92% of its safe speed
 e.eval(`globalThis.__bot=()=>{const ln=lineCache[map],ds=L/N,i=idx,ti=Math.min(N-1,i+Math.round((9+.45*spd)/ds)),n=ln.n[ti],o=ln.e[ti],tx=P[ti].x+n[0]*o,tz=P[ti].z+n[1]*o;
  let a=Math.atan2(tx-car.x,tz-car.z)-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));key.a=a>.02;key.d=a<-.02;
  const vt=ln.v[Math.min(N-1,i+Math.round(6/ds))]*.92;key.w=spd<vt;key.s=spd>vt+3}`);
 const times={};
 for(const m of[3,4]){const name=m==3?'downhill':'uphill';e.eval(`menu();start(${m})`);ok(e.eval('on')==1&&e.eval('time')==0&&Math.hypot(e.eval('car.x')-e.eval('P[S0].x'),e.eval('car.z')-e.eval('P[S0].z'))<.01,`${name}: starting puts the car on the start line with the clock at zero`);
  let f=0,off=0,far=0,oob=0;for(;f<60*240&&e.eval('on');f++){e.eval('__bot()');e.frame(16.7);const a=e.eval('away');far=Math.max(far,a);if(a>5.5)off++;if(e.eval('oob'))oob++}
  const r=e.eval('result');times[m]=r&&r.time;
  ok(!!r&&r.run===1&&r.time>60&&r.time<200,`${name}: the bot reaches the finish line in ${r?r.time.toFixed(1):'never'} s`);
  ok(off<=f*.01&&far<4.5+.5&&oob==0,`${name}: it stays on the asphalt (${off} off-road frames of ${f}; the furthest its centre strayed was ${far.toFixed(2)} m of the 4.5 m half-width; ${oob} out-of-bounds)`);
  ok(e.eval(`best(${m})`)>0&&/Run complete in/.test(e.byId.sub.textContent),`${name}: the time is saved as this map's best, and the title says "${e.byId.sub.textContent}"`);
  e.key('KeyW',0);e.key('KeyS',0);}
 ok(e.eval('best(3)')>0&&e.eval('best(4)')>0&&e.eval('best(0)')==0,'each direction keeps its own best time, and the loops are untouched');
 e.eval('buildTrack(0)');e.eval('reset()');ok(e.eval('RUN')==0&&e.eval('W')==15&&e.eval('LAKE')>0&&e.eval('MT')===null&&e.eval('LAPS')==3,'back on a loop: 15 m road, lake, three laps');
 for(let i=0;i<6;i++)e.eval(`buildTrack(${[3,0,4,1,3,2][i]})`);const lk=e.leaks();
 ok(!lk.materialsNeverDisposed&&!lk.geometriesNeverDisposed&&!lk.instancedNeverDisposed,'switching between Whisker Pass and the loops leaks nothing');
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
