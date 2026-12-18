//~ 09-player.js: the player and rival cars, drift state, sparks, keyboard and touch input, pause.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
const me=cat(0xffffff),ai=[{v:36,lat:11,acc:9,wetLoss:.28,hx:-7},{v:39,lat:12,acc:10,wetLoss:.18,hx:7},{v:43,lat:13,acc:11,wetLoss:.36,hx:0}].map((a,i)=>({...a,m:cat([0xaaccff,0xffaacc,0xbbffaa][i])}));
const touching=new Set; // car pairs in contact, so rubbing side by side meows once
const key={};let paused=0,on=0,time=0,count=0,spd=0,yaw=0,y=0,vy=0,idx=0,lap=0,gear=1,away=0,kx=0,kz=0,land=0,AC,gn;
// Drift: tap Jump while steering and land still holding that direction. Letting go cashes the charge in as a boost.
let drift=0,charge=0,boost=0,hop=0,slip=0; // drift: 1 left, -1 right
// HUD state: lap clock, best lap (saved per track), the speed readout's glide, and what the gear/countdown readouts last showed
let lapStart=0,lapMax=0,lastLap=0,bestLap=0,shown=0,hg=0,hr=0;
function savedLap(m){try{return+localStorage['jjaemu2BestLap'+m]||0}catch(e){return 0}} // a function declaration: reset() runs before the HUD block below
const tier=()=>charge>=1.6?2:charge>=.7?1:0;
function driftStep(dt,steer,off){boost=Math.max(0,boost-dt);
if(hop&&!y){hop=0;if(steer&&spd>12&&!off){drift=steer;charge=0}}
if(!drift)return;
if(off||spd<8)drift=0; // left the road or nearly stopped: no boost
else if(!key[drift>0?'a':'d']){const t=tier();if(t){boost=t*.6;car.u+=t*3}drift=0}
else charge+=dt}
// Sparks behind the rear wheels: white, then blue, then orange as the boost charges
const spark=new T.MeshBasicMaterial,spark_g=new T.BoxGeometry(.16,.16,.16),sparks=Array.from({length:14},()=>mesh(spark_g,spark,0,0,0,me));
let sparksOn=true; // true at first: the meshes start out visible and the first call has to hide them
function showSparks(){const want=!!(drift||boost);if(!want&&!sparksOn)return;sparksOn=want; // nothing to move (or hide) when there is no drift
spark.color.setHex(boost?0xff5a1f:[0xffffff,0x39b8ff,0xffa21f][tier()]);
sparks.forEach((s,i)=>{s.visible=!!(drift||boost);s.position.set((i%2?1:-1)*(1.1+Math.random()*.4),.1+Math.random()*.6,-1.8-Math.random()*1.4)})}
// e.code names the physical key, so WASD still works when a Korean keyboard is in Hangul mode (e.key would be ㅈㅁㄴㅇ)
const CODES={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',Space:' '},press=v=>e=>hold(CODES[e.code]||e.key.toLowerCase(),'kb'+e.code,v);
// A control stays down while anything (finger, mouse or keyboard) is still holding it
const held={},btns={};
function hold(k,src,v){const h=held[k]??=new Set;v?h.add(src):h.delete(src);key[k]=h.size?1:0;btns[k]?.classList.toggle('down',h.size>0)}
onblur=()=>{for(const k in held)for(const src of[...held[k]])hold(k,src,0)}; // no stuck keys after switching apps
onkeydown=e=>{if(e.code=='Escape'||e.code=='KeyP'){if(!e.repeat)setPause(!paused);return}press(1)(e)};onkeyup=press(0);
// Pause freezes the race and its sound; the title overlay doubles as the pause menu
function setPause(v){if(!on||!!v==!!paused)return;paused=v?1:0;dirty=1;if(v)onblur();
$('msg').classList.toggle('paused',!!v);$('msg').classList.remove('pick');$('msg').style.display=v?'flex':'none';document.body.classList.toggle('menu',!!v);
if(AC)v?AC.suspend():AC.resume()}
$('pause').onclick=()=>setPause(1);$('resume').onclick=()=>setPause(0);$('restart').onclick=()=>start(map);
$('tracks').onclick=()=>$('msg').classList.add('pick');
$('aid').onclick=()=>{showLine=!showLine;try{localStorage.jjaemuLine=showLine?1:0}catch(e){}$('aid').textContent=STR[lang].aid(showLine);lineFx();dirty=1};
$('quit').onclick=()=>{setPause(0);on=0;reset();menu();$('msg').style.display='flex';document.body.classList.add('menu')};
// leaving fullscreen (Esc on desktop, Back on Android) pauses too
document.onfullscreenchange=()=>{if(!document.fullscreenElement)setPause(1)};
document.querySelectorAll('button').forEach(b=>{const k=b.dataset.k;if(k)btns[k]=b;
const set=v=>e=>k?hold(k,e.pointerId,v):b.classList.toggle('down',!!v);
b.addEventListener('pointerdown',set(1));for(const t of['pointerup','pointercancel','pointerleave'])b.addEventListener(t,set(0))});
