//~ 17-main.js: the frame loop, finishing a race, the camera, and the boot sequence.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.05);last=now;
if(paused){if(dirty){R.render(S,C);dirty=0}return} // a frozen scene doesn't need redrawing every frame
stepWeather(met,dt);
if(on){if(count>0)count-=dt;else time+=dt;
if(oob){oob=Math.max(0,oob-dt);if(!oob)respawn()}
drive(dt)}
pose(dt);
stepAI(dt,on&&count<=0);let place=1;if(!RUN)ai.forEach(a=>{if(a.d>(lap+idx/N)*L)place++});
engineSound(dt);speedFx(dt);hudUpdate(dt,place);
const tx=STR[lang];
if(on&&(RUN?idx>=FIN:lap>=LAPS)){const bt=best();on=drift=boost=oob=0;try{if(!bt||time<bt)localStorage['jjaemu2Best'+(map||'')]=time}catch(e){}result={place,time,run:RUN};menu();$('msg').style.display='flex';document.body.classList.add('menu')}
const td=TG[idx],back=spd>3&&Math.sin(yaw)*td.x+Math.cos(yaw)*td.z<-.3;
const wm=!on||oob?'':back?tx.wrong:away>W+1?tx.off:'';
if(wm!==warnShown){warnShown=wm;$('warn').textContent=wm;$('warn').style.display=wm?'block':'none'}
lineFx();skidFx();showSparks();minimap();U.value=now/1000;sky.position.copy(C.position);
const vh=yaw+Math.atan2(car.v,Math.max(car.u,4)),cx=me.position.x-Math.sin(vh)*10,cz=me.position.z-Math.cos(vh)*10;
C.position.lerp(V(cx,Math.max(H(me.position.x,me.position.z)+5+y*.5,H(cx,cz)+2.5),cz),1-Math.exp(-8*dt));C.lookAt(me.position.x,me.position.y+1.8-y*.5,me.position.z);
weatherFx(dt);R.render(S,C)}
requestAnimationFrame(loop);
// Boot. The loading screen stays up until the car's textures are in, the sounds are decoded and the shaders are compiled (so the first
// race frame and the first tap of the pause menu's racing line don't hitch), and two frames have been drawn behind it.
try{audioInit()}catch(e){} // no Web Audio: sound() tries again on the first tap, as it always did
Promise.all([texReady,audioReady]).then(()=>{window.loadStep?.(.85);try{R.compile(S,C)}catch(e){}
requestAnimationFrame(()=>requestAnimationFrame(()=>window.loadDone?window.loadDone():$('load')?.remove()))});
