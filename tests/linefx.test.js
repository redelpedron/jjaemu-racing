// The racing line's colours and its partial GPU upload.
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 e.byId.go.onclick();e.all.filter(x=>x.dataset.map==='0')[0].onclick();for(let i=0;i<5;i++)e.frame(16.7);
 const N=1000,LK=e.eval('LK'),a=()=>e.eval('LM.geometry.attributes.color'),cls=(g0)=>{const arr=a().array;let r=0,g=0,m=0,bad=0;for(let k=0;k<=LK;k++){const o=(g0+k)*6;const R=arr[o],G=arr[o+1],B=arr[o+2];if(arr[o+3]!==R||arr[o+4]!==G||arr[o+5]!==B)bad++;if(R>.8&&G<.2)r++;else if(R<.2&&G>.6)g++;else m++}return{green:g,amber:m,red:r,bad}};
 const run=(spd,idx,wet=0)=>{e.eval(`on=1;count=0;showLine=true;spd=${spd};idx=${idx};met.wet=${wet}`);const f0=e.st.uploads.floats,p0=e.st.uploads.partial,fu0=e.st.uploads.full;e.eval('lineFx()');return{g0:(idx+N-4)%N,upl:{floats:e.st.uploads.floats-f0,partial:e.st.uploads.partial-p0,full:e.st.uploads.full-fu0},range:{...a().updateRange}}};
 let r=run(0,0);ok(cls(r.g0).green==LK+1,'standing still: the whole window is green');
 r=run(56,0);let c=cls(r.g0);ok(c.red+c.amber>0&&c.bad==0,`flat out at the start: ${c.green} green / ${c.amber} amber / ${c.red} red (vertex pairs match)`);
 ok(r.upl.partial==2&&r.upl.full==0&&r.upl.floats==2*(LK+1)*6,`only the window is uploaded, for both layers (body and highlights): ${r.upl.floats} floats (the whole lap's colours are ${a().array.length} each)`);
 {const b=e.eval('LG.geometry.attributes.color.array'),arr=a().array,o=(r.g0+5)*6;ok([0,1,2].every(m=>Math.abs(b[o+m]-Math.min(1,arr[o+m]+.28))<1e-6),'the highlights are the body colour made lighter by .28 per channel (a lighter shade of the same hue, not white)')}
 // after an upload the range is reset (three does that) - the next frame must set it again, which lineFx does every call
 r=run(56,990);c=cls(r.g0);ok(r.g0==986&&c.bad==0,`window wraps past the start line (starts at pair ${r.g0}, ends at ${r.g0+LK} of ${2*N})`);ok(r.g0+LK<2*N,'...and stays inside the doubled lap');
 const wet=run(40,300,1),dry=run(40,300,0);ok(cls(dry.g0).red<=cls(wet.g0).red&&cls(wet.g0).red+cls(wet.g0).amber>=cls(dry.g0).red+cls(dry.g0).amber,'a wet road shows the same speed as more demanding');
 e.eval('showLine=false;lineFx()');ok(e.eval('LM.visible')===false,'switched off: hidden');
 e.eval('showLine=true;on=0;lineFx()');ok(e.eval('LM.visible')===false,'not racing: hidden');
})();
