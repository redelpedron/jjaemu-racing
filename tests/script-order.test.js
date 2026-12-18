// The game is 17 classic scripts that share one scope. This loads them one by one, as a browser does, so a function used at top level before the
// file that defines it has run (which a single concatenated script would hide) fails here, then plays a few seconds.
const {create,SCRIPTS}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{let e;try{e=create({separate:true})}catch(x){ok(false,'the scripts load in index.html order: '+x.message);process.exit(1)}
 ok(true,`all ${SCRIPTS.length} scripts load in index.html order without a ReferenceError`);
 for(let i=0;i<6;i++){await e.tick();e.frame(16)}ok(e.eval('typeof buildTrack')=='function'&&e.eval('typeof loop')=='function','boot completes and the frame loop runs');
 e.byId.go.onclick();e.all.filter(x=>x.dataset.map==='1')[0].onclick();e.key('KeyW',1);let threw=null;try{for(let i=0;i<400;i++)e.frame(16.7)}catch(x){threw=x}
 ok(!threw,'a race on track 1 runs 400 frames'+(threw?': '+threw.message:''));ok(e.eval('spd')>10&&e.eval('time')>0,`the car is driving (${e.eval('spd').toFixed(0)} m/s after ${e.eval('time').toFixed(1)} s)`);
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
