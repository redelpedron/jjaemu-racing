// A run whose control points carry heights is a mountain road: the ground is a hillside with the road as a level bench cut into it.
// The map is made up for the test: a descent with two hairpins of radius 22 (legs 44 m apart, the tightest the bench geometry allows).
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const road=(rev)=>{const pts=[];let y=90;const add=(x,z,dy)=>{y+=dy;pts.push([+x.toFixed(2),+z.toFixed(2),+y.toFixed(2)])};
 add(0,-15,0);for(let z=0;z<=120;z+=20)add(0,z,-20*.07);
 for(let a=20;a<=180;a+=20){const r=a*Math.PI/180;add(22-22*Math.cos(r),120+22*Math.sin(r),-(22*20*Math.PI/180)*.09)}
 for(let z=100;z>=-60;z-=20)add(44,z,-20*.07);
 for(let a=20;a<=180;a+=20){const r=a*Math.PI/180;add(66-22*Math.cos(r),-60-22*Math.sin(r),-(22*20*Math.PI/180)*.09)}
 for(let z=-40;z<=80;z+=20)add(88,z,-20*.07);return rev?pts.reverse():pts};
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 e.eval(`MAPS.push({run:1,w:4.5,lead:15,tail:25,pts:${JSON.stringify(road(false))}},{run:1,w:4.5,lead:15,tail:25,pts:${JSON.stringify(road(true))}})`);const D=e.eval('MAPS.length-2'),U=D+1;
 e.eval(`buildTrack(${D})`);
 const N=e.eval('N'),S0=e.eval('S0'),FIN=e.eval('FIN'),W=e.eval('W'),P=e.eval('P.map(p=>[p.x,p.y,p.z])'),TG=e.eval('TG.map(t=>[t.x,t.z])'),H=(x,z)=>e.eval(`H(${x},${z})`);
 ok(e.eval('MT')!==null&&e.eval('LAKE')==0,'a run with heights has a hillside, and no lake');
 // 1. the road follows the control points' heights, level across, over the stretch that is driven
 let c=0,x=0,xl=0;for(let i=S0;i<=FIN;i++){const [px,py,pz]=P[i],[tx,tz]=TG[i];c=Math.max(c,Math.abs(H(px,pz)-py));
  for(const l of[-6.7,-6.2,-5.7,-4.5,4.5,5.7,6.2,6.7]){const d=Math.abs(H(px+tz*l,pz-tx*l)-py)/* sideways is (tz,-tx), the normal the game uses */;if(d>x){x=d;xl=l}}}
 ok(c<.05,`the ground at the centreline is the road's height to within ${(c*100).toFixed(1)} cm over the driven stretch`);
 ok(x<.08,`and level across asphalt, kerbs and rails: worst ${(x*100).toFixed(1)} cm (at ${xl} m from the centre)`);
 // 2. the drawn terrain (5 m triangles) stays under the ribbons: find the triangle under each point and interpolate
 const geos=[];e.eval('world').traverse(o=>{if(o.geometry&&!o.isInstancedMesh&&o.geometry.attributes.position)geos.push(o)});geos.sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count);
 const T=geos[0].geometry,pa=T.attributes.position.array,ix=T.index.array||T.index,CS=5,hash=new Map(),key=(a,b)=>a*100003+b;
 for(let t=0;t<ix.length;t+=3){const v=[0,1,2].map(k=>ix[t+k]*3),xs=v.map(i=>pa[i]),zs=v.map(i=>pa[i+2]);
  for(let a=Math.floor(Math.min(...xs)/CS);a<=Math.floor(Math.max(...xs)/CS);a++)for(let b=Math.floor(Math.min(...zs)/CS);b<=Math.floor(Math.max(...zs)/CS);b++){const k=key(a,b);(hash.get(k)||hash.set(k,[]).get(k)).push(t)}}
 const meshY=(x,z)=>{for(const t of hash.get(key(Math.floor(x/CS),Math.floor(z/CS)))||[]){const i=[0,1,2].map(k=>ix[t+k]*3),[ax,az,bx,bz,cx,cz]=[pa[i[0]],pa[i[0]+2],pa[i[1]],pa[i[1]+2],pa[i[2]],pa[i[2]+2]];
  const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz),l1=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,l2=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,l3=1-l1-l2;if(l1>=-1e-9&&l2>=-1e-9&&l3>=-1e-9)return l1*pa[i[0]+1]+l2*pa[i[1]+1]+l3*pa[i[2]+1]}return NaN};
 let kerbTop=-9,railTop=-9,nan=0; // the highest the drawn terrain stands above the true ground: under the asphalt and kerbs (ribbons 7-10 cm above the ground), and out at the rails (their underside is 40 cm above it)
 for(let i=0;i<N;i++){const [px,,pz]=P[i],[tx,tz]=TG[i];for(const s of[-1,1])for(const l of[0,3,4.5,5.2,5.7,6.2,6.7]){const qx=px+tz*l*s,qz=pz-tx*l*s,m=meshY(qx,qz);if(isNaN(m)){nan++;continue}const d=m-H(qx,qz);if(l<=5.7)kerbTop=Math.max(kerbTop,d);else railTop=Math.max(railTop,d)}}
 ok(nan==0&&kerbTop<=-.05,`the drawn terrain stays at least ${(-kerbTop*100).toFixed(0)} cm under the true ground beneath the asphalt and kerbs (needs 5+), so nothing pokes through the ribbons`);
 ok(railTop<=.25,`and out at the rails its highest point is ${(railTop*100).toFixed(0)} cm relative to the true ground (limit +25: the rail's underside is 40 cm up)`);
 // 3. no cliffs: the ground never changes faster than a steep embankment anywhere
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;let steep=0,tot=0;const mid=e.eval('mid');
 for(let k=0;k<6000;k++){const x0=mid[0]+(rnd()-.5)*320,z0=mid[1]+(rnd()-.5)*320,a=rnd()*6.283,dx=Math.cos(a)*.5,dz=Math.sin(a)*.5;steep=Math.max(steep,Math.abs(H(x0+dx,z0+dz)-H(x0,z0))/.5);tot++}
 ok(steep<1.8,`no cliffs in ${tot} random probes: the steepest ground is ${(steep*100).toFixed(0)}% (the embankments between hairpin legs)`);
 // 4. the mountain ring and the start/finish squares stand on the hillside, not on sea level
 const inst=[];e.eval('world').traverse(o=>{if(o.isInstancedMesh)inst.push(o)});const RB=e.eval('RB');
 const ring=inst.flatMap(o=>o.mats.map(m=>m.p)).filter(([x,,z])=>Math.abs(Math.hypot(x-mid[0],z-mid[1])-(RB+72))<1); // the mountain ring is the instances at radius RB+72 from the middle of the map
 const rel=ring.map(([x,y,z])=>y-H(x,z));
 ok(ring.length>=20&&Math.min(...rel)>-.5&&Math.max(...rel)<130,`${ring.length} mountains and caps stand on the slope, from ${Math.min(...rel).toFixed(1)} to ${Math.max(...rel).toFixed(1)} m above the ground under them (a ring left at sea level would be buried ~${Math.abs(e.eval('MT.a')).toFixed(0)} m down)`);
 const sq=inst.filter(o=>o.geometry.args&&o.geometry.args[1]==.1).flatMap(o=>o.mats.map(m=>m.p));
 ok(sq.length==24&&sq.every(([x,y,z])=>Math.abs(y-(H(x,z)+.12))<1e-6),`all ${sq.length} start/finish squares sit .12 m above the road's height`);
 // 5. gravity: the same stretch of road coasted downhill and uphill
 const coast=async m=>{e.eval(`buildTrack(${m})`);e.eval(`start(${m})`);e.key('KeyW',0);e.eval('count=0;car.u=20;on=1');for(let i=0;i<180;i++)e.frame(16.7);return e.eval('car.u')};
 const down=await coast(D),up=await coast(U);
 ok(down>up+2.5,`rolling 3 s from 20 m/s with no throttle: ${down.toFixed(1)} m/s downhill, ${up.toFixed(1)} m/s uphill`);
 // 6. the reversed road is the same road run the other way
 e.eval(`buildTrack(${U})`);const Pu=e.eval('P.map(p=>[p.x,p.y,p.z])'),span=e.eval('(()=>{let lo=1e9,hi=-1e9;for(const p of P){lo=Math.min(lo,p.y);hi=Math.max(hi,p.y)}return[lo,hi,P[0].y,P[N-1].y]})()');
 ok(span[2]<span[3]&&e.eval('MT')!==null,`the reversed map climbs: it starts at ${span[2].toFixed(1)} m and finishes at ${span[3].toFixed(1)} m`);
 // 7. loops are back to hills and a lake, and the build is not leaking
 e.eval('buildTrack(0)');ok(e.eval('MT')===null&&e.eval('LAKE')>0&&H(0,0)===e.eval('H(0,0)'),'a loop after a mountain road has no hillside, and its lake is back');
 for(let i=0;i<6;i++)e.eval(`buildTrack(${[D,0,U,1,D,2][i]})`);const lk=e.leaks();ok(!lk.materialsNeverDisposed&&!lk.geometriesNeverDisposed&&!lk.instancedNeverDisposed,'switching between mountain roads and loops leaks nothing');
 e.eval(`buildTrack(${D})`);e.frame(16.7);const cs=e.census();ok(cs.drawCalls<=110&&cs.triangles<=200000,`inside the draw-call and triangle budgets (${cs.drawCalls} calls, ${cs.triangles.toLocaleString()} triangles)`);
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
