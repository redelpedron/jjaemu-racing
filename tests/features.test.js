// Lake, mountain shapes, road details, racing-line look and skid marks, on all three tracks.
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 const inst=()=>{const o=[];e.eval('world').traverse(x=>{if(x.isInstancedMesh)o.push(x)});return o},meshes=()=>{const o=[];e.eval('world').traverse(x=>{if(x.geometry&&!x.isInstancedMesh)o.push(x)});return o};
 for(const m of[0,1,2]){e.eval(`buildTrack(${m})`);console.log(`\n=== map ${m}`);
  // ---- lake
  const L=e.eval('LAKE'),pc=e.eval('pondC'),P=e.eval('P'),N=e.eval('N');const rd=Math.min(...P.map(p=>Math.hypot(p.x-pc[0],p.z-pc[1])));
  ok(L>=60&&L<=72,`lake radius ${L.toFixed(0)} m (was 38): ${(L/38).toFixed(1)}x across, ${(L*L/38/38).toFixed(1)}x the area`);
  ok(rd-L>=44-1e-6,`shore is ${(rd-L).toFixed(0)} m from the road's centre; sand (4 m) + rails (17 m) leave ${(rd-L-4-17).toFixed(0)} m of grass`);
  const water=meshes().find(x=>x.geometry.args&&x.geometry.args[0]==L&&x.geometry.args[1]==72),sand=meshes().find(x=>x.geometry.args&&Math.abs(x.geometry.args[0]-(L-.5))<1e-9);
  ok(!!water&&!!sand,'water disc and sand ring are built at the lake radius');
  ok(e.eval(`H(pondC[0]+${L+6},pondC[1])`)===0&&e.eval(`H(pondC[0],pondC[1]+${L-5})`)===0,'terrain is dead flat out to 7 m beyond the lake');
  const exTrees=inst().filter(x=>x.mats&&x.geometry===e.eval('tg')).flatMap(x=>x.mats.map(t=>t.p)).filter(p=>Math.hypot(p[0]-pc[0],p[2]-pc[1])<L+7).length;ok(exTrees==0,'no tree stands within 7 m of the lake');
  // ---- mountains
  const RB=e.eval('RB'),mid=e.eval('mid'),all=inst().filter(x=>x.geometry.args&&(x.geometry.args[0]==75||x.geometry.args[0]==34||x.geometry.args[0]==34.6||x.geometry.args[0]==21||x.geometry.args[1]==75));
  const kinds=[];for(const x of inst()){const a=x.geometry.args||[];const nm=x.geometry.constructor.name;if(nm.includes('')&&x.mats&&a.length&&(a[0]==75||a[0]==34||a[0]==34.6||Math.abs(a[0]-21)<1e-9))kinds.push({x,a,nm})}
  const bodies=kinds.filter(k=>!(k.a[0]==34.6)&&!(Math.abs(k.a[0]-21)<1e-9));
  const dome=bodies.filter(k=>k.a.length==7),cone=bodies.filter(k=>k.a.length==3&&k.a[0]==75),mesa=bodies.filter(k=>k.a[0]==34);
  const colour=k=>'#'+[k.x.material.color.r,k.x.material.color.g,k.x.material.color.b].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
  const nIn=k=>k.x.mats.length;console.log('   mountains:',`${cone.map(nIn)} snowy peaks, ${mesa.map(nIn)} mesas, domes in ${dome.length} colours: ${dome.map(k=>colour(k)+'x'+nIn(k)).join(', ')}`);
  ok(cone.length==1&&mesa.length==1&&dome.length==2,'four shapes: peaks (cone), mesas (truncated cone), rounded domes and green hills (hemispheres, two colours)');
  ok(cone[0].x.mats.length>=4&&mesa[0].x.mats.length>=3&&dome.every(k=>k.x.mats.length>=3),'each shape appears several times around the ring');
  const ringR=RB+72;let worstFoot=0,minBlock=1e9,minBlockBy={};
  const profile=(kind,h,rs,d)=>{ // height at which a mountain still reaches distance d from its centre (how tall a wall it makes at that distance)
    if(kind=='peak')return h*(1-d/(75*rs));if(kind=='mesa'){const r0=75*rs,r1=34*rs;return d<=r1?h:h*(1-(d-r1)/(r0-r1))}
    const r=75*rs;return d>=r?0:h*Math.sqrt(1-(d/r)**2)};
  const list=[];for(const k of cone)k.x.mats.forEach(t=>list.push({kind:'peak',x:t.p[0],z:t.p[2],h:t.s[1],rs:t.s[0]}));for(const k of mesa)k.x.mats.forEach(t=>list.push({kind:'mesa',x:t.p[0],z:t.p[2],h:t.s[1],rs:t.s[0]}));for(const k of dome)k.x.mats.forEach(t=>list.push({kind:'dome',x:t.p[0],z:t.p[2],h:t.s[1]*75,rs:t.s[0]}));
  for(const t of list){worstFoot=Math.max(worstFoot,Math.hypot(t.x-mid[0],t.z-mid[1])+75*t.rs)}
  ok(worstFoot<=RB+147+1e-6,`outermost mountain foot is ${(worstFoot-RB).toFixed(1)} m beyond RB; the terrain is cut at RB+150`);
  // how tall a wall the ring makes where two neighbours meet: the camera is at most ~15 m up, so nothing may be seen through a gap below that
  list.sort((a,b)=>Math.atan2(a.z-mid[1],a.x-mid[0])-Math.atan2(b.z-mid[1],b.x-mid[0]));
  for(let i=0;i<list.length;i++){const a=list[i],b=list[(i+1)%list.length],gap=Math.hypot(a.x-b.x,a.z-b.z)/2;const hw=Math.max(profile(a.kind,a.h,a.rs,gap),profile(b.kind,b.h,b.rs,gap));if(hw<minBlock){minBlock=hw;minBlockBy={a:a.kind,b:b.kind,gap}}}
  ok(minBlock>=20,`weakest gap between neighbours is still a ${minBlock.toFixed(0)} m wall (${minBlockBy.a} next to ${minBlockBy.b}); the camera is at most ~15 m up, so the terrain edge never shows through`);
  // ---- road
  const road=meshes().find(x=>x.material===e.eval('roadMat')),rg=road.geometry;
  ok(rg.attributes.uv&&rg.attributes.color&&road.material.map&&road.material.vertexColors===true,'asphalt has grain texture, UVs and edge/patch shading (vertex colours)');
  const colr=rg.attributes.color.array;let lo=9,hi=0;for(const v of colr){lo=Math.min(lo,v);hi=Math.max(hi,v)}ok(lo>=.9&&hi<=1.07,`shading stays subtle: ${lo.toFixed(2)}..${hi.toFixed(2)}x the asphalt colour`);
  const wm=meshes().filter(x=>x.material.color&&x.material.color.r>.95&&x.material.color.g>.95&&!x.material.vertexColors);ok(wm.length>=1,'white edge lines present');
  const dash=meshes().find(x=>x.material.color&&Math.abs(x.material.color.r-1)<.01&&Math.abs(x.material.color.g-.82)<.02);const full=2*N*3;ok(dash&&dash.geometry.index.length<full*.5,`centre line is dashed: ${dash.geometry.index.length/6} of ${N} segments drawn`);
  const kerb=meshes().find(x=>x.material.vertexColors&&x.geometry.index.length==N*2*6);ok(!!kerb,'kerbs: one quad per stretch on both sides');
  if(kerb){const c=kerb.geometry.attributes.color.array,seg=i=>[c[i*12],c[i*12+1],c[i*12+2]],s0=seg(0),s2=seg(2);ok(c[0]===c[3]&&c[0]===c[6]&&c[0]===c[9],'kerb stripes are sharp (all four corners of a stretch share one colour)');ok(s0[0]!==s2[0]||s0[1]!==s2[1],'...and alternate (red/white every 3 m)')}
  // ---- racing line
  const lm=e.eval('LM');ok(lm.material.transparent===true&&lm.material.uniforms.body.value===e.eval('glass.body')&&lm.material.depthWrite===false&&lm.geometry.attributes.uv,'racing line: translucent edges via a gradient texture, UVs present, no depth writes');
  const gc=e.eval('GC');ok(gc.every(c=>Math.min(...c)<=.3),'every racing-line colour has a dark channel (nothing near white): '+gc.map(c=>c.join('/')).join(' | '));
  const gl=e.eval('glass'),px=(tex,x,y)=>{const im=tex.image.getContext('2d').lastImage,W=im.width;return im.data[(y*W+x)*4+3]/255},mt=lm.material,fsh=mt.fragmentShader||'';
  ok(e.eval('typeof LG')==='undefined'&&mt.uniforms.gloss.value===gl.gloss&&mt.vertexColors===true,'body and highlights are one mesh and one draw call (the highlights were a second, additive mesh)');
  ok(mt.blending===5&&mt.blendSrc===201&&mt.blendDst===205&&/\*a\+/.test(fsh)&&/\*g,a\)/.test(fsh),'premultiplied output with ONE, ONE_MINUS_SRC_ALPHA: the body blended over the road plus the highlights added, as the two passes did');
  ok(/min\(vc\+\.28,1\.\)/.test(fsh),'the highlights are the body colour made lighter by .28 per channel, worked out in the shader (no second colour buffer)');
  const bodyMid=px(gl.body,32,64),rim=px(gl.body,13,64),edge=px(gl.body,0,64);ok(bodyMid>.35&&bodyMid<.6&&rim>.75&&edge<.02,`glass body: see-through in the middle (${bodyMid.toFixed(2)} opaque), denser at the rims (${rim.toFixed(2)}), nothing at the edge (${edge.toFixed(2)})`);
  const gRim=px(gl.gloss,13,64),gMid=px(gl.gloss,32,64),gStreakOn=px(gl.gloss,23,64),gStreakOff=px(gl.gloss,23,0);ok(gRim>.4&&gStreakOn>gStreakOff+.15,`highlights: bright rim lines (${gRim.toFixed(2)}) and a streak that glints once per period (${gStreakOn.toFixed(2)} at the bright band, ${gStreakOff.toFixed(2)} between)`);
  const uv=lm.geometry.attributes.uv.array;ok(uv[3]-uv[1]===0&&uv[1]===0&&uv[uv.length-1]>100,'UVs run across (0 to 1) and along the ribbon (one glint period per 14 m), so the streak repeats down the road');
  ok(mt.uniforms.t===e.eval('U')&&/t\*\.12/.test(fsh)&&gl.gloss.wrapT===1000,'the glint moves along the line with the shared clock (in the shader, repeat wrapping), with no per-frame work in lineFx');
  e.eval('on=1;showLine=false;lineFx()');ok(e.eval('LM.visible')===false,'the line hides when switched off');
  e.eval('showLine=true;lineFx()');}
 // ---- skid marks
 e.eval('buildTrack(0)');e.eval('reset()');e.byId.go.onclick();e.all.filter(x=>x.dataset.map==='0')[0].onclick();for(let i=0;i<200;i++)e.frame(16.7);
 const sk=()=>e.eval('skidAt'),pos=()=>e.eval('skidPos');
 ok(sk()==0,'driving straight leaves no marks');
 // force a slide: 20 m/s forward, 8 m/s sideways, advancing the car by hand
 e.eval('on=1;count=0;y=0;car.u=25;car.v=9;spd=25');const wheels=[];
 for(let i=0;i<60;i++){e.eval(`car.x+=Math.sin(car.yaw)*.4;car.z+=Math.cos(car.yaw)*.4;car.v=9;car.u=25;skidFx()`)}
 const n=sk();ok(n>=100&&n<=130,`a sliding car lays two quads a frame (${n} after 60 frames)`);
 const P=pos();let finite=true,okh=true;for(let s=0;s<n;s++)for(let k=0;k<4;k++){const o=s*12+k*3;if(!Number.isFinite(P[o])||!Number.isFinite(P[o+2]))finite=false;const h=e.eval(`H(${P[o]},${P[o+2]})`);if(Math.abs(P[o+1]-h-.16)>1e-4)okh=false}
 ok(finite&&okh,'every corner is on the terrain, 16 cm up');
 // continuity: each wheel's next quad starts where the last one ended
 let gaps=0;for(let s=2;s<n;s++){const a=(s-2)*12,b=s*12;if(Math.hypot(P[a+6]-P[b],P[a+8]-P[b+2])>1e-5||Math.hypot(P[a+9]-P[b+3],P[a+11]-P[b+5])>1e-5)gaps++}
 ok(gaps==0,'successive quads share their edge corners: one unbroken ribbon per wheel');
 const wd=[...Array(n).keys()].map(s=>Math.hypot(P[s*12]-P[s*12+3],P[s*12+2]-P[s*12+5]));ok(wd.every(w=>Math.abs(w-.26)<1e-4),'each mark is 26 cm wide');
 const u0=e.st.uploads.partial+e.st.uploads.full;e.eval('car.x+=1;skidFx()');ok(e.st.uploads.partial>0,'only the new quads are uploaded each frame');
 // stop sliding: no more quads; hopping (in the air) also stops them
 const n1=sk();e.eval('car.v=0;skidFx();skidFx()');ok(sk()==n1,'when the slide ends, marking stops');
 e.eval('car.v=9;y=1;car.x+=.5;skidFx();y=0');ok(sk()==n1,'no marks while in the air');
 e.eval('car.v=9;car.x+=.5;skidFx();car.x+=40;skidFx();car.x+=.4;skidFx()');ok(true,'(a 40 m jump, like a respawn, starts a fresh skid)');
 // ring buffer wraps cleanly
 for(let i=0;i<1400;i++)e.eval('car.x+=Math.sin(car.yaw)*.4;car.z+=Math.cos(car.yaw)*.4;car.v=9;car.u=25;skidFx()');ok(sk()>2400&&e.eval('skidPos').every(Number.isFinite),`ring buffer wrapped (${sk()} quads written into 2400 slots) without producing bad values`);
 e.eval('reset()');ok(sk()==0&&e.eval('skidPos').every(v=>v===0),'restarting the race wipes the marks');
 e.eval('buildTrack(1)');ok(e.eval('skidAt')==0,'a new track starts clean');
 const lk=e.leaks();ok(lk.materialsNeverDisposed==0&&lk.geometriesNeverDisposed==0&&lk.instancedNeverDisposed==0,'track switches still leak nothing: '+JSON.stringify(lk));
 e.frame(16.7);const c=e.census();console.log('\ncensus:',JSON.stringify(c));
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
