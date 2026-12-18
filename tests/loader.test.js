// The loading screen (src/js/loader.js) against a mocked page: progress, timing, failures, languages, and the hand-off of the sounds to the game.
const vm=require('vm'),fs=require('fs'),path=require('path'),src=fs.readFileSync(path.join(__dirname,'..','src','js','loader.js'),'utf8');
function boot({lang='en-US',saved,failUrl}={}){
 const els={};for(const id of['load','llogo','lbar','lmsg','lretry']){els[id]={id,style:{},classList:{l:new Set,add(c){this.l.add(c)}},textContent:'',hidden:false,src:'',alt:'',onclick:null,removed:false,remove(){this.removed=true}}}
 els.lbar.firstElementChild={style:{}};els.lretry.hidden=true;
 let t=0;const raf=[],timers=[],images=[],ev={},fetched=[];
 const ctx={document:{getElementById:id=>els[id]},navigator:{language:lang},performance:{now:()=>t},location:{reload(){}},
  localStorage:{get jjaemuLang(){return saved}},requestAnimationFrame:f=>raf.push(f),setTimeout:(f,ms)=>timers.push({f,at:t+ms}),addEventListener:(e,f)=>{ev[e]=f},
  Image:class{decode(){return Promise.resolve()}set src(v){this._s=v;images.push(v)}},
  fetch:async u=>{fetched.push(u);if(u===failUrl)throw new Error('offline');let i=0;return{ok:true,body:{getReader:()=>({read:async()=>i++<4?{done:false,value:new Uint8Array(25000)}:{done:true}})}}}};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 const bar=()=>+/scaleX\(([\d.e-]+)\)/.exec(els.lbar.firstElementChild.style.transform||'scaleX(0)')[1];
 const step=async ms=>{t+=ms;raf.splice(0).forEach(f=>f());for(const x of timers.splice(0)){if(x.at<=t)x.f();else timers.push(x)}await new Promise(r=>setImmediate(r))};
 return{ctx,els,images,fetched,ev,bar,step,now:()=>t,rafLen:()=>raf.length}}
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
 // A. normal load: assets finish first, the game reports in stages
 let s=boot(),last=0,mono=true,over=false;
 for(let i=0;i<40;i++){await s.step(16);const b=s.bar();if(b<last)mono=false;if(b>.97)over=true;last=b}
 ok(Object.keys(s.ctx.PRE).length==8,'A: 8 sounds handed to the game in window.PRE');
 const bufs=await Promise.all(Object.values(s.ctx.PRE));ok(bufs.every(b=>Object.prototype.toString.call(b)=='[object ArrayBuffer]'&&b.byteLength==100000),'A: every PRE entry resolves to a complete ArrayBuffer');
 ok(Object.keys(s.ctx.PRE).includes('assets/audio/engine-on_high.flac')&&Object.keys(s.ctx.PRE).includes('assets/audio/sound_garage-cat-meow-8-fx-306184.mp3'),'A: PRE keys match the URLs the game asks for');
 ok(s.images.length==14&&s.images[0]=='assets/images/logo-en.webp'&&s.images.includes('assets/images/btn-jump-en.webp')&&s.images.includes('assets/textures/car-side.jpg'),'A: 14 images (logo, button art, the three car textures), English logo and jump art');
 ok(s.bar()>.5&&s.bar()<.6,`A: with assets in but the game silent, the bar waits near 55% (${s.bar().toFixed(2)})`);
 s.ctx.loadStep(.1);s.ctx.loadStep(.4);for(let i=0;i<30;i++){await s.step(16);const b=s.bar();if(b<last)mono=false;if(b>.97)over=true;last=b}
 const mid=s.bar();s.ctx.loadStep(.85);s.ctx.loadStep(.4); // a lower step must not move it back
 for(let i=0;i<30;i++){await s.step(16);const b=s.bar();if(b<last)mono=false;if(b>.97)over=true;last=b}
 ok(mono,'A: the bar never went backwards');ok(!over,'A: it never passed 97% before loadDone');ok(!s.els.load.classList.l.has('done'),'A: splash still up before loadDone');
 s.ctx.loadDone();for(let i=0;i<150&&!s.els.load.classList.l.has('done');i++)await s.step(16);
 ok(s.bar()==1&&s.els.lmsg.textContent.endsWith('100%'),'A: bar and text reach 100% after loadDone');ok(s.els.load.classList.l.has('done')&&s.now()>=700,`A: fades out, not before the 700 ms minimum (at ${s.now()} ms)`);
 await s.step(700);ok(s.els.load.removed,'A: splash removed after the fade');await s.step(2000);ok(s.images.includes('assets/images/logo-ko.webp')&&s.images.includes('assets/images/btn-jump-ko.webp'),'A: other language art prefetched afterwards');
 ok(s.rafLen()==0,'A: animation loop stopped');
 // B. everything cached and instant: the splash still holds its minimum time
 s=boot();s.ctx.loadStep(1);s.ctx.loadDone();await s.step(16);await s.step(16);await s.step(16);
 ok(!s.els.load.classList.l.has('done'),'B: nothing hides it at ~50 ms');for(let i=0;i<60&&!s.els.load.classList.l.has('done');i++)await s.step(16);ok(s.now()>=700,`B: hides only after 700 ms (at ${s.now()} ms)`);
 // C. one sound fails: no hang, PRE holds null for it
 s=boot({failUrl:'assets/audio/engine-limiter.flac'});for(let i=0;i<20;i++)await s.step(16);
 ok(await s.ctx.PRE['assets/audio/engine-limiter.flac']===null,'C: a failed sound resolves to null');s.ctx.loadDone();for(let i=0;i<100&&!s.els.load.classList.l.has('done');i++)await s.step(16);ok(s.els.load.classList.l.has('done'),'C: the splash still finishes');
 // D. failures: blocked CDN, then a script error
 s=boot();await s.step(16);s.ctx.loadFail();ok(s.els.lretry.hidden===false&&/Couldn't load/.test(s.els.lmsg.textContent)&&s.els.lbar.style.display=='none','D: failure screen shows the message and a retry button');
 await s.step(16);ok(s.rafLen()==0,'D: loop stops on failure');
 s=boot();await s.step(16);s.ev.error();ok(s.els.lretry.hidden===false,'D: an uncaught script error before the game is ready shows the failure screen');
 s=boot();s.ctx.loadStep(1);s.ctx.loadDone();for(let i=0;i<100&&!s.els.load.classList.l.has('done');i++)await s.step(16);s.ev.error();ok(s.els.lretry.hidden===true,'D: a later, harmless error does not');
 // E. Korean
 s=boot({lang:'ko-KR'});ok(s.els.llogo.src=='assets/images/logo-ko.webp'&&s.els.lmsg.textContent=='불러오는 중…'&&s.images.includes('assets/images/btn-jump-ko.webp'),'E: Korean browser gets the Korean logo, text and jump art');
 s=boot({lang:'ko-KR',saved:'en'});ok(s.els.llogo.src=='assets/images/logo-en.webp','E: a saved language choice wins over the browser language');
})();
