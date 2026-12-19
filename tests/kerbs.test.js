// Kerbs: full-length red and white on the loops; on the narrow mountain runs only on the tight bends, narrower and in softer colours.
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 const kerb=m=>e.eval(`buildTrack(${m});(world||S).children.find(o=>o.geometry&&o.material.vertexColors&&o.material.side===2&&o.geometry.attributes.color&&o.geometry.index&&o.geometry.attributes.position.count%4===0&&o.geometry.index.length/6*4===o.geometry.attributes.position.count)`);
 const loop=kerb(0),run=kerb(3),N=1000,quads=k=>k.geometry.index.length/6,red=k=>Math.max(...[0,12,24,36].map(i=>k.geometry.attributes.color.array[i]));
 ok(quads(loop)==2*N,`loops: kerbs all the way round both edges (${quads(loop)} stretches)`);
 ok(quads(run)>.15*2*N&&quads(run)<.45*2*N,`Whisker Pass: kerbs only on the tight bends (${quads(run)} of ${2*N} stretches)`);
 ok(red(run)<red(loop)-.1,`...in softer colours (brightest channel ${red(run).toFixed(2)} against ${red(loop).toFixed(2)})`);
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
