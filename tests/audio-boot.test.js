// The audio set-up (decoded while the loading screen is up, handed over through window.PRE) and the boot sequence, run from the game's real source.
const {readGame}=require('./harness'),g=readGame();
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const tag=a=>Object.prototype.toString.call(a);
// ---------- audio: the shipped code from fetchBuf to bumpMeow, with a mock Web Audio
const a0=g.indexOf('// the loading screen has normally fetched'),a1=g.indexOf('function meow(){');
const audioSrc=g.slice(a0,a1);
ok(/const ENGINE|ENGINE=\{on_high/.test(g)&&['on_high','on_low','off_high','off_low','limiter','tranny_on','tranny_off'].every(k=>g.includes(k+':[')),'audio: the engine key list used by the test matches the game');
function audioEnv({pre,fetchLog=[],decodeFails=false,noAudio=false}){
 let made=0;const ctxs=[];
 class AC_{constructor(){if(noAudio)throw new Error('no web audio');made++;ctxs.push(this);this.state='suspended';this.currentTime=0;this.destination={}}
  createGain(){return{gain:{value:0},connect(n){return n}}}createBufferSource(){return{buffer:null,loop:false,playbackRate:{value:1},connect(n){return n},start(...a){this.started=a}}}
  decodeAudioData(buf,okc,err){if(tag(buf)!='[object ArrayBuffer]'||buf.byteLength==0)throw new TypeError('detached');setTimeout(()=>decodeFails?err(new Error('bad')):okc({len:buf.byteLength}),1)}
  resume(){this.state='running';this.resumed=(this.resumed||0)+1;return Promise.resolve()}suspend(){this.state='suspended'}}
 const win={PRE:pre,AudioContext:AC_},me={position:{x:0,z:0}},fetch=async u=>{fetchLog.push(u);return{ok:true,arrayBuffer:async()=>new ArrayBuffer(50)}};
 const api=new Function('window','fetch','me','document',`let AC,gn,meowBuf;const eng={},ENGINE={on_high:1,on_low:1,off_high:1,off_low:1,limiter:1,tranny_on:1,tranny_off:1},paused=0,on=0;
 ${audioSrc.replace(/let meowBuf,meowAt=-1,meowVol=0;/,'let meowAt=-1,meowVol=0;')}
 return{audioInit,sound,bumpMeow,get AC(){return AC},eng,get meowBuf(){return meowBuf},get audioReady(){return audioReady},engineFiles,meowFile}`)(win,fetch,me,{addEventListener(){}});
 return{api,win,me,made:()=>made,ctxs,fetchLog}}
(async()=>{
 const mkpre=()=>{const p={};for(const k of['on_high','on_low','off_high','off_low','limiter','tranny_on','tranny_off'])p[`assets/audio/engine-${k}.flac`]=Promise.resolve(new ArrayBuffer(1000));p['assets/audio/sound_garage-cat-meow-8-fx-306184.mp3']=Promise.resolve(new ArrayBuffer(300));return p};
 // 1. PRE handoff, decoded up front while the context is still suspended
 let pre=mkpre(),e=audioEnv({pre});
 ok(e.made()==0,'audio: nothing is created just by loading the script');
 e.api.audioInit();await e.api.audioReady;
 ok(e.made()==1&&e.api.AC.state=='suspended','audio: audioInit makes one AudioContext and leaves it suspended (no gesture yet)');
 ok(Object.keys(e.api.eng).length==7&&Object.values(e.api.eng).every(x=>x.s.started),'audio: all 7 engine loops decoded and started before the first tap');
 ok(e.api.meowBuf&&e.api.meowBuf.len==300,'audio: meow decoded before the first tap');
 ok(e.fetchLog.length==0,'audio: no network request when the loading screen already fetched everything');
 const orig=await pre['assets/audio/engine-on_high.flac'];ok(orig.byteLength==1000,'audio: the shared PRE buffer was copied, not consumed by decoding');
 e.api.sound();e.api.sound();ok(e.api.AC.state=='running'&&e.made()==1&&e.api.AC.resumed==2,'audio: the first tap resumes the existing context; later calls never rebuild it');
 // 2. no loader / failed entries fall back to fetching
 e=audioEnv({pre:undefined});e.api.audioInit();await e.api.audioReady;ok(e.fetchLog.length==8&&Object.keys(e.api.eng).length==7&&e.api.meowBuf,'audio: without window.PRE it fetches all 8 files itself and still works');
 pre=mkpre();pre['assets/audio/engine-limiter.flac']=Promise.resolve(null);e=audioEnv({pre});e.api.audioInit();await e.api.audioReady;
 ok(e.fetchLog.length==1&&e.fetchLog[0].endsWith('engine-limiter.flac')&&Object.keys(e.api.eng).length==7,'audio: a null (failed) preload is retried once with a normal fetch');
 // 3. decode errors never hang the loading screen
 e=audioEnv({pre:mkpre(),decodeFails:true});e.api.audioInit();await Promise.race([e.api.audioReady,new Promise((_,r)=>setTimeout(()=>r(new Error('hang')),500))]).then(()=>ok(true,'audio: undecodable files still let the boot finish'),()=>ok(false,'audio: undecodable files hang the boot'));
 // 4. no Web Audio: audioInit throws, sound() on the first tap throws exactly as before (boot code wraps the early call in try/catch)
 e=audioEnv({pre:mkpre(),noAudio:true});let threw=false;try{e.api.audioInit()}catch(x){threw=true}ok(threw&&e.api.AC===undefined,'audio: with no Web Audio the early call throws (and is caught by the boot code) leaving AC unset');
 // 5. meow volume factor
 e=audioEnv({pre:mkpre()});e.api.audioInit();await e.api.audioReady;const AC=e.api.AC;let gains=[];const cg=AC.createGain.bind(AC);AC.createGain=()=>{const n=cg();gains.push(n);return n};
 e.me.position.x=5;e.me.position.z=5;AC.currentTime=10;e.api.bumpMeow(5,5);AC.currentTime=20;e.api.bumpMeow(5,5,.5);AC.currentTime=30;e.api.bumpMeow(5+35,5,1);
 ok(gains.map(n=>n.gain.value).join()==[2,1,1].join(),`audio: bumpMeow gain = 2 x distance fade x factor (got ${gains.map(n=>n.gain.value)})`);
 // ---------- boot sequence: the shipped snippet at the end of src/js/game/17-main.js
 const b0=g.indexOf('try{audioInit()}catch(e){}'),bootSrc=g.slice(b0,g.indexOf('\n',g.indexOf('window.loadDone?window.loadDone()',b0))+1);
 function bootEnv({loader=true,compileThrows=false,audioThrows=false}){const log=[],raf=[];let rt,ra;const texReady=new Promise(r=>rt=r),aReady=new Promise(r=>ra=r);
  const win=loader?{loadStep:f=>log.push('step '+f),loadDone:()=>log.push('done')}:{};
  new Function('window','$','R','S','C','requestAnimationFrame','texReady','audioReady','audioInit',bootSrc)(win,id=>({remove:()=>log.push('removed '+id)}),{compile:()=>{log.push('compile');if(compileThrows)throw new Error('x')}},{},{},f=>raf.push(f),texReady,aReady,()=>{log.push('audioInit');if(audioThrows)throw new Error('no audio')});
  return{log,raf,rt,ra}}
 const tick=()=>new Promise(r=>setImmediate(r));
 let b=bootEnv({});await tick();ok(b.log.join()=='audioInit'&&b.raf.length==0,'boot: waits for both the textures and the sounds');
 b.rt();await tick();ok(!b.log.includes('compile'),'boot: still waiting while only one of the two is ready');
 b.ra();await tick();ok(b.log.join()=='audioInit,step 0.85,compile'&&b.raf.length==1,'boot: both ready -> compile shaders once, then wait for a frame');
 b.raf.shift()();ok(!b.log.includes('done')&&b.raf.length==1,'boot: not done after one frame');b.raf.shift()();ok(b.log.at(-1)=='done','boot: loadDone after the second frame');
 b=bootEnv({compileThrows:true});b.rt();b.ra();await tick();b.raf.shift()();b.raf.shift()();ok(b.log.at(-1)=='done','boot: a shader compile error does not stop the game starting');
 b=bootEnv({audioThrows:true});b.rt();b.ra();await tick();b.raf.shift()();b.raf.shift()();ok(b.log.at(-1)=='done','boot: no Web Audio does not stop the game starting');
 b=bootEnv({loader:false});b.rt();b.ra();await tick();b.raf.shift()();b.raf.shift()();ok(b.log.at(-1)=='removed load','boot: if loader.js is missing, the game removes the splash itself');
})();
