// Budgets for the things this project's performance work achieved, as counts (not timings, which vary by machine). Raising a limit should be a decision, not an accident.
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 e.byId.go.onclick();e.all.filter(x=>x.dataset.map==='0')[0].onclick();e.key('KeyW',1);for(let i=0;i<300;i++)e.frame(16.7);
 const c=e.census();console.log('   census:',JSON.stringify(c));
 ok(c.drawCalls<=110,`draw calls per frame: ${c.drawCalls} (budget 110; it was 703 before trees, mountains and the start grid were instanced)`);
 ok(c.triangles<=200000,`triangles per frame: ${c.triangles.toLocaleString()} (budget 200,000)`);
 ok(c.uniqueGeometries<=60&&c.uniqueMaterials<=60,`geometry / material objects: ${c.uniqueGeometries} / ${c.uniqueMaterials} (budget 60 each)`);
 for(const m of[1,2,0]){const t0=e.st.tangentAt,s0=e.st.spline;e.eval(`buildTrack(${m})`);const d=e.st.tangentAt-t0;ok(d<=1100,`track ${m} build: ${d} spline tangent calls (budget 1,100: one per road sample, not one per tree and blade of grass)`)}
 const lk=e.leaks();ok(!lk.materialsNeverDisposed&&!lk.geometriesNeverDisposed&&!lk.instancedNeverDisposed,'three track switches leak no materials, geometries or instanced buffers');
 e.eval('buildTrack(0);reset();on=1;count=0');e.key('KeyW',1);for(let i=0;i<100;i++)e.frame(16.7);
 const s0=JSON.parse(JSON.stringify({u:e.st.uploads,d:e.st.dom,ls:e.st.ls.get,t:e.st.tangentAt+e.st.pointAt,rs:e.st.canvasResize}));for(let i=0;i<120;i++)e.frame(16.7);
 const f=120,u=(e.st.uploads.floats-s0.u.floats)/f,tx=(e.st.dom.text-s0.d.text)/f,lsr=(e.st.ls.get-s0.ls)/f,sp=(e.st.tangentAt+e.st.pointAt-s0.t)/f;
 ok(u<=2500,`GPU buffer upload while racing: ${u.toFixed(0)} floats per frame (budget 2,500; the whole racing line was 12,000 and re-sent every frame, and a second highlight layer doubled the window)`);
 ok(tx<=6,`DOM text writes per frame: ${tx.toFixed(1)} (budget 6)`);ok(lsr==0,`localStorage reads per frame: ${lsr} (read only when a race finishes)`);
 ok(sp<=14,`spline calls per frame: ${sp.toFixed(1)} (budget 14; the rivals' 12 are the remaining ones)`);
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
