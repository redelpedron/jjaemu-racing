//~ 10-audio.js: engine sound, the recorded meow, and the AudioContext set-up.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
// Engine sound: Ferrari 458 loops mixed by revs and throttle, adapted from markeasting/engine-audio (MIT, licenses/engine-audio.txt)
const VOLUME=.35, // overall engine loudness
ENGINE={on_high:[7700,2.5],on_low:[5300,1.5],off_high:[7900,1.6],off_low:[6900,1.4],limiter:[0,1.8],tranny_on:[0,.4],tranny_off:[0,.2]}, // [recorded rpm, volume]
GEARS=[3.4,2.36,1.85,1.47,1.24],eng={};
// the loading screen has normally fetched every sound already (window.PRE); each user gets its own copy, as decoding consumes the buffer
const fetchBuf=u=>Promise.resolve(window.PRE?.[u]).then(b=>b||fetch(u).then(r=>r.ok?r.arrayBuffer():null)).then(b=>b&&b.slice(0)).catch(()=>null);
const engineFiles=Object.keys(ENGINE).map(k=>[k,fetchBuf(`assets/audio/engine-${k}.flac`)]);
function loadEngine(){return Promise.all(engineFiles.map(([k,file])=>file.then(d=>d&&new Promise(done=>{try{AC.decodeAudioData(d,b=>{const s=AC.createBufferSource(),g=AC.createGain();
s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(gn);s.start();eng[k]={s,g};done()},done)}catch(e){done()}}))))}
const clamp01=v=>Math.max(0,Math.min(1,v));
const RED=8184,REV_MAX=9000; // the limiter sound starts at RED (the HUD redline too); REV_MAX is the tach's full scale (a drift boost reaches 8800)
let revs=1000,pedal=0;
function engineSound(dt){if(!AC)return;gn.gain.value=on?VOLUME:0;
const n=clamp01((spd-TOP[gear-1]*.6)/(TOP[gear]-TOP[gear-1]*.6)),ease=Math.min(1,10*dt);
// rev freely on the start line; a drift boost pushes into the rev limiter
revs+=((on&&count>0?(key.w?6500:1000):boost?8800:1000+n*7200)-revs)*ease;pedal+=((key.w?1:0)-pedal)*ease;
const high=Math.sin(clamp01((revs-3000)/3500)*Math.PI/2),low=Math.sqrt(1-high*high),gas=Math.sin(pedal*Math.PI/2),lift=Math.cos(pedal*Math.PI/2);
const set=(k,level,cents=0)=>{const e=eng[k];if(!e)return;e.g.gain.value=level*ENGINE[k][1];e.s.playbackRate.value=2**(cents/1200)};
const pitch=k=>(revs-ENGINE[k][0])*.2,whine=count>0?0:1,ratio=GEARS[gear-1];
set('on_high',gas*high,pitch('on_high'));set('on_low',gas*low,pitch('on_low'));
set('off_high',lift*high,pitch('off_high'));set('off_low',lift*low,pitch('off_low'));
set('limiter',clamp01((revs-RED)/716));
set('tranny_on',gas*whine,revs*ratio*.05-100);set('tranny_off',lift*whine,revs*ratio*.035-800)}
document.addEventListener('visibilitychange',()=>{dirty=1;AC&&(document.hidden||paused?AC.suspend():AC.resume())}); // silent in the background
// The AudioContext is made, and the engine and meow decoded, while the loading screen is up (it starts suspended); the first tap only has to resume it.
let audioReady=Promise.resolve();
function audioInit(){AC=new(window.AudioContext||window.webkitAudioContext);gn=AC.createGain();gn.gain.value=0;gn.connect(AC.destination);
audioReady=Promise.all([loadEngine(),meowFile.then(d=>d&&new Promise(done=>{try{AC.decodeAudioData(d,b=>{meowBuf=b;done()},done)}catch(e){done()}}))])}
function sound(){if(!AC)audioInit();return AC.resume()}
// Recorded meow for car-to-car bumps: full volume next to you, fading out 70 m away
const meowFile=fetchBuf('assets/audio/sound_garage-cat-meow-8-fx-306184.mp3');
let meowBuf,meowAt=-1,meowVol=0;
function bumpMeow(x,z,k=1){if(!meowBuf)return;const t=AC.currentTime,vol=1-Math.hypot(x-me.position.x,z-me.position.z)/70;
if(vol<=0||(t-meowAt<.3&&vol<=meowVol))return; // don't stack meows, but never let a far one mute a nearer one
meowAt=t;meowVol=vol;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=meowBuf;g.gain.value=2*vol*k;s.connect(g).connect(AC.destination);s.start(0,.15)} // skip the file's leading silence
function meow(){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='triangle';o.frequency.setValueAtTime(500,t);o.frequency.linearRampToValueAtTime(900,t+.12);o.frequency.linearRampToValueAtTime(420,t+.45);g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g).connect(AC.destination);o.start();o.stop(t+.5)}
