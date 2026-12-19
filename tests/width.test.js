// The road's half-width W is per track: the road, kerbs, rails and the racing line's reach all follow it, and the three loops keep 15.
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 for(const m of[0,1,2]){e.eval(`buildTrack(${m})`);ok(e.eval('W')==15&&Math.abs(e.eval('RL')-16.7)<1e-9&&Math.abs(e.eval('RI')-16.25)<1e-9,`track ${m} keeps W=15, rails at 16.7 m (inner face 16.25)`)}
 // a narrow road on an existing layout: only the width changes
 e.eval('MAPS[1].w=5;delete lineCache[1];buildTrack(1)');
 ok(e.eval('W')==5&&Math.abs(e.eval('RL')-6.7)<1e-9&&Math.abs(e.eval('RI')-6.25)<1e-9,'a map with w:5 gets W=5 and rails at 6.7 m (inner face 6.25)');
 const lat=e.eval(`(()=>{const rg=meshes=>0;let hi=0,lo=1e9;const g=[];world.traverse(o=>{if(o.material===roadMat)g.push(o.geometry)});const a=g[0].attributes.position.array;
  for(let k=0;k<a.length;k+=3*37){let d=1e9;for(let i=0;i<N;i+=1){const q=P[i],dd=Math.hypot(a[k]-q.x,a[k+2]-q.z);if(dd<d)d=dd}hi=Math.max(hi,d)}return hi})()`);
 ok(lat>4.2&&lat<5.2,`the asphalt reaches ${lat.toFixed(2)} m from the centreline (W=5), not 15`);
 const ln=e.eval('(()=>{const l=lineCache[1];let m=0;for(const v of l.e)m=Math.max(m,Math.abs(v));return m})()');
 ok(ln<=2.8+1e-9,`the racing line stays within W-2.2 = 2.8 m of the centre (max ${ln.toFixed(2)} m), so a narrow road keeps the car on full grip`);
 ok(e.eval('LINE.WM')==11.5,'the shared LINE defaults are untouched (the 15 m roads still use 11.5)');
 e.eval('delete MAPS[1].w;delete lineCache[1];buildTrack(1)');ok(e.eval('W')==15&&e.eval('RL')==e.eval('15+1.7'),'dropping the override puts the 15 m road back');
 const lk=e.leaks();ok(!lk.materialsNeverDisposed&&!lk.geometriesNeverDisposed&&!lk.instancedNeverDisposed,'rebuilding with another width leaks nothing');
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
