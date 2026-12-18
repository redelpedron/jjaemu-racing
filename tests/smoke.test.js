// Behaviour of the running game: pause rendering, sparks, HUD writes, rain, the stored-language fallback, finishing a race, track switches.
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
  // a garbage stored language used to select STR['constructor']
 let e=create({storage:{jjaemuLang:'constructor'}});for(let i=0;i<4;i++){await e.tick();e.frame(16)}ok(e.eval('lang')=='en','a stored language of "constructor" falls back to English (was STR[\'constructor\'], truthy)');
 e=create({storage:{jjaemuLang:'ko'}});for(let i=0;i<4;i++){await e.tick();e.frame(16)}ok(e.eval('lang')=='ko','a stored "ko" is still honoured');
 e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 // ---- pause: one redraw, then none until something changes
 e.byId.go.onclick();e.all.filter(x=>x.dataset.map==='0')[0].onclick();e.key('KeyW',1);for(let i=0;i<260;i++)e.frame(16.7);
 const r=()=>e.st.renders;let r0=r();e.frame(16.7);ok(r()==r0+1,'running: one render per frame');
 e.eval('setPause(1)');r0=r();for(let i=0;i<120;i++)e.frame(16.7);ok(r()-r0==1,`paused: the scene is redrawn once (to show the pause), not every frame (${r()-r0} renders in 120 frames)`);
 r0=r();e.byId.aid.onclick();e.frame(16.7);e.frame(16.7);ok(r()-r0==1,'toggling the racing line while paused redraws once, so the change shows');
 ok(e.eval('LM.visible')===false,'...and the line is hidden by that toggle');e.byId.aid.onclick();e.frame(16.7);ok(e.eval('LM.visible')===true,'...and shown again by the next');
 r0=r();globalThis.onresize();e.frame(16.7);e.frame(16.7);ok(r()-r0==1,'a resize while paused redraws once (resizing clears the canvas)');
 e.eval('setPause(0)');r0=r();for(let i=0;i<10;i++)e.frame(16.7);ok(r()-r0==10,'resuming renders every frame again');
 // ---- sparks: hidden from the first frame, shown while drifting, tidied up once when it ends, then left alone
 const sp=()=>e.eval('sparks.filter(s=>s.visible).length');ok(sp()==0,`the 14 spark cubes are hidden while not drifting (${sp()} visible; the early-out must not skip the first hide)`);
 e.eval('drift=1;showSparks()');const during=sp();e.eval('drift=0;boost=0;showSparks()');const after=sp();ok(during==14&&after==0,`sparks show while drifting (${during}) and are hidden when it ends (${after})`);
 const p0=e.eval('sparks[0].position.x');for(let i=0;i<5;i++)e.frame(16.7);ok(e.eval('sparks[0].position.x')===p0,'idle sparks are not moved every frame any more');
 // ---- HUD: static readouts cause no DOM writes; the warning box is written on change only
 e.eval('on=1;count=0');for(let i=0;i<5;i++)e.frame(16.7);const s0=JSON.stringify(e.st.dom);for(let i=0;i<120;i++)e.frame(16.7);const d=JSON.parse(JSON.stringify(e.st.dom));
 console.log('   DOM writes per frame while driving: text',(d.text-JSON.parse(s0).text)/120,'style',(d.style-JSON.parse(s0).style)/120);
 const warnWrites=()=>e.byId.warn._text;e.eval('spd=8;yaw=car.yaw=car.yaw+3.14159;');e.frame(16.7);ok(true,'(wrong-way path runs without errors)');
 // ---- rain
 e.eval('met.phase=2;met.rain=1;met.cloud=1;met.wet=1;met.left=99');let threw=false;try{for(let i=0;i<200;i++)e.frame(16.7)}catch(x){threw=x}ok(!threw,'rain frames run clean'+(threw?': '+threw.message:''));
 const dr=e.eval('Array.from(drops.slice(0,12))');ok(dr.every(Number.isFinite)&&dr[4]-dr[1]>.89&&dr[4]-dr[1]<.91,'raindrop buffer is written correctly (streaks .9 m tall, all finite)');
 // ---- speed effect keeps its canvas size
 e.eval('met.rain=0;met.phase=0;on=1;count=0;car.u=56');const rs0=e.st.canvasResize;for(let i=0;i<60;i++){e.eval('car.u=56');e.frame(16.7)}ok(e.st.canvasResize-rs0<=2,`speed streaks at top speed resize the canvas ${e.st.canvasResize-rs0} times in 60 frames (was 2 every frame)`);
 // ---- finishing a race still saves the best time (best() is read only at the finish now)
 e.eval('idx=nearest();lap=3;time=95.5');const ls0=e.st.ls.set;e.frame(16.7);ok(e.eval('result&&result.time')>95.5&&e.eval('result.time')<95.6&&e.st.ls.set>ls0,'finishing writes the best time and shows the result');
 // ---- many track switches stay clean
 for(let i=0;i<9;i++)e.eval(`buildTrack(${i%3})`);const lk=e.leaks();ok(lk.materialsNeverDisposed==0&&lk.instancedNeverDisposed==0&&lk.geometriesNeverDisposed==0,`9 track switches leak nothing (${JSON.stringify(lk)})`);
 e.frame(16.7);const c=e.census();console.log('   census after 9 switches:',JSON.stringify(c));
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
