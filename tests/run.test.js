// Point-to-point "run" tracks (MAPS[m].run): an open road with a start and a finish line, one car, no lake, no laps.
// The map used here is made up for the test: a straight lead-in, a few bends and a run-off, 4.5 m half-width.
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 e.eval(`MAPS.push({run:1,w:4.5,lead:15,tail:25,pts:[[0,-15],[0,60],[40,140],[40,220],[0,300],[-60,360],[-60,440]]})`);const R=e.eval('MAPS.length-1');
 e.eval(`buildTrack(${R})`);
 const meshes=()=>{const o=[];e.eval('world').traverse(x=>{if(x.geometry&&!x.isInstancedMesh)o.push(x)});return o},inst=()=>{const o=[];e.eval('world').traverse(x=>{if(x.isInstancedMesh)o.push(x)});return o};
 const P=e.eval('P'),N=e.eval('N'),L=e.eval('L'),S0=e.eval('S0'),FIN=e.eval('FIN');
 ok(e.eval('RUN')==1&&e.eval('LAPS')==1&&e.eval('W')==4.5,'the track is a run: RUN set, one lap, W=4.5');
 ok(e.eval('path.closed')===false,'the centreline is an open curve');
 const gap=Math.hypot(P[0].x-P[N-1].x,P[0].z-P[N-1].z);ok(gap>300,`the end of the road is nowhere near the start (${gap.toFixed(0)} m apart), so nothing joins them up`);
 ok(Math.abs(S0*L/N-15)<L/N,`the start line is the sample ${(S0*L/N).toFixed(1)} m along the road: the 15 m of lead-in the data asks for`);
 ok(Math.abs((N-1-FIN)*L/N-25)<L/N,`the finish line leaves 25 m of road after it (${((N-1-FIN)*L/N).toFixed(1)} m)`);
 // nothing may reach back across the map: every edge of every road, kerb and rail mesh is short
 let longest=0,scanned=0,skipped=0;for(const m of meshes()){const g=m.geometry,a=g.attributes.position&&g.attributes.position.array,ix=g.index&&(g.index.array||g.index);if(!a||!ix||ix.length>6e5){skipped++;continue}scanned++;
  for(let k=0;k<ix.length;k+=3)for(const[u,v]of[[0,1],[1,2],[2,0]]){const i=ix[k+u]*3,j=ix[k+v]*3;longest=Math.max(longest,Math.hypot(a[i]-a[j],a[i+1]-a[j+1],a[i+2]-a[j+2]))}}
 ok(scanned>=6&&longest>1&&longest<12,`no triangle edge in the ${scanned} road, kerb, rail and terrain meshes is long (longest ${longest.toFixed(1)} m): they stop at the ends instead of wrapping to the start`);
 ok(e.eval('LAKE')==0&&!meshes().some(m=>m.geometry.args&&m.geometry.args[1]==72),'no lake: no water disc and no sand ring');
 // the racing line on a run
 const LM=e.eval('LM');ok(LM&&LM.geometry.attributes.position.count==2*N&&LM.geometry.index.length==6*(N-1),`the racing line covers the road once: ${LM&&LM.geometry.attributes.position.count} vertices, ${LM&&LM.geometry.index.length/6} quads (a loop's covers two laps)`);
 const ln=e.eval('lineCache[map]'),WMAX=4.5-2.2;let emax=0,bad=0;for(let i=0;i<N;i++){emax=Math.max(emax,Math.abs(ln.e[i]));if(!isFinite(ln.e[i])||!(ln.v[i]>0)||!isFinite(ln.v[i]))bad++}
 ok(bad==0&&emax<=WMAX+1e-9,`every offset and speed is finite and positive, and the line keeps within ${WMAX.toFixed(1)} m of the centre (max ${emax.toFixed(2)} m)`);
 const TG=e.eval('TG'),nrm=i=>ln.n[i][0]*TG[i].z+ln.n[i][1]*-TG[i].x;
 ok(nrm(0)>.99&&nrm(N-1)>.99,`the line's sideways direction at both ends of the road is the road's own (${nrm(0).toFixed(4)}, ${nrm(N-1).toFixed(4)}), not skewed by treating the far end as the neighbour`);
 // the lit window: it follows the car and stops with the road, never past the end of the index or colour buffers
 let wok=true,why='';for(const ix of[0,1,N>>1,N-30,N-6,N-3,N-2,N-1]){const f0=e.st.uploads.floats;e.eval(`on=1;count=0;showLine=true;spd=30;idx=${ix};lineFx()`);
  const dr=LM.geometry.drawRange,col=LM.geometry.attributes.color,up=e.st.uploads.floats-f0,off=col.updateRange.offset,iq=LM.geometry.index.length; // the mock resets updateRange.count once uploaded, so the count is read from its upload tally
  if(!(dr.start>=0&&dr.count>=0&&dr.start+dr.count<=iq&&off>=0&&up>0&&off+up<=col.array.length)){wok=false;why+=` idx ${ix}: draw ${dr.start}+${dr.count}/${iq}, upload ${off}+${up}/${col.array.length};`}}
 ok(wok,'wherever the car is, from the start to the last sample, the lit window and its colour upload stay inside the buffers'+why);
 e.eval('on=0');
 const chk=inst().filter(x=>x.geometry.args&&x.geometry.args[1]==.1),cnt=chk.reduce((s,x)=>s+x.mats.length,0);
 ok(cnt==24,`start and finish grids: ${cnt} squares in the two colours`);
 const at=[];for(const x of chk)for(const t of x.mats)at.push(t.p);const near=i=>at.filter(p=>Math.hypot(p[0]-P[i].x,p[2]-P[i].z)<6).length;
 ok(near(S0)==12&&near(FIN)==12,`12 squares at the start line and 12 at the finish line (${near(S0)} / ${near(FIN)})`);
 // the car starts alone at the start line, facing along the road
 e.eval(`start(${R})`);
 ok(e.eval('ai.every(a=>!a.m.visible)'),'no rival is visible');
 ok(Math.hypot(e.eval('car.x')-P[S0].x,e.eval('car.z')-P[S0].z)<.01&&Math.abs(e.eval('car.yaw-Math.atan2(TG[S0].x,TG[S0].z)'))<1e-9,'the car stands on the start line pointing along the road there');
 ok(e.byId['r-last'].style.display=='none'&&e.byId['r-best'].style.display=='none'&&e.byId['h-pos'].parentNode.style.display=='none','the last-lap, best-lap and position readouts are hidden');
 e.key('KeyW',1);for(let i=0;i<60*8;i++)e.frame(16.7);
 const d0=e.eval('idx');ok(e.eval('on')==1&&d0>S0+40&&e.eval('lap')==0&&e.eval('away')<e.eval('W+1'),`8 s of flat-out driving down the straight: sample ${d0} (started at ${S0}), still on the road (${e.eval('away').toFixed(1)} m from the centre, the road's edge plus a metre is ${e.eval('W+1')}), still on, lap ${e.eval('lap')}`);
 // finishing: park the car 20 m before the line, rolling
 e.eval(`(()=>{const g=${FIN}-Math.round(20*N/L);car.x=P[g].x;car.z=P[g].z;car.yaw=Math.atan2(TG[g].x,TG[g].z);car.u=30;car.v=0;idx=g})()`);
 const ls0=e.st.ls.set;let f=0;for(;f<300&&e.eval('on');f++)e.frame(16.7);
 ok(!e.eval('on')&&e.eval('result')&&e.eval('result.run')===1&&e.eval('result.time')>0,`crossing the finish line ends the run after ${f} frames and shows the result`);
 ok(e.st.ls.set>ls0&&e.eval('best(map)')>0,'the run time is saved as this map\'s best');
 ok(/Run complete in/.test(e.byId.sub.textContent),`the title text says "${e.byId.sub.textContent}" (not a lap or a place)`);
 e.eval('setLang("ko")');ok(/완주/.test(e.byId.sub.textContent),`and in Korean: "${e.byId.sub.textContent}"`);e.eval('setLang("en")');
 // driving off the end of a loop map's wrap-around must not leak into a run, and a loop must come back whole afterwards
 e.eval('buildTrack(0)');e.eval('reset()');
 ok(e.eval('RUN')==0&&e.eval('LAPS')==3&&e.eval('W')==15&&e.eval('ai.every(a=>a.m.visible)')&&e.byId['r-last'].style.display==''&&e.byId['h-pos'].parentNode.style.display=='','going back to a loop: three laps, rivals back, lap readouts back');
 for(let i=0;i<8;i++)e.eval(`buildTrack(${i%2?R:i%3})`);const lk=e.leaks();
 ok(!lk.materialsNeverDisposed&&!lk.geometriesNeverDisposed&&!lk.instancedNeverDisposed,`switching between loops and the run leaks nothing (${JSON.stringify(lk)})`);
 e.eval(`buildTrack(${R})`);e.frame(16.7);const c=e.census();console.log('   census (run):',JSON.stringify(c));
 ok(c.drawCalls<=110&&c.triangles<=200000,`the run is inside the draw-call and triangle budgets (${c.drawCalls} calls, ${c.triangles.toLocaleString()} triangles)`);
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
