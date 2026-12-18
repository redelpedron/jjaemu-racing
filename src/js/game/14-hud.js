//~ 14-hud.js: the HUD: lap clock, readouts, tyre boxes, countdown, warnings.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
const tireEls=[...$('tires').children],tireKey=[];
const LAPS=3,DASH='--:--.--',cache={},pad=(n,w=2)=>String(n).padStart(w,'0');
const put=(id,v)=>{if(cache[id]!==v){cache[id]=v;$(id).textContent=v}};
// mm:ss.cc, truncated like a timing screen (rounding could show 00:60.00)
const clock=t=>{const c=Math.floor(Math.max(0,t)*100);return`${pad(c/6000|0)}:${pad(c/100%60|0)}.${pad(c%100)}`};
const rpmText=r=>String(Math.round(r/10)*10).replace(/\B(?=(\d{3})+$)/g,',');
const pop=(id,frames,ms,ease='cubic-bezier(.2,1.6,.4,1)')=>{if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$(id).animate?.(frames,{duration:ms,easing:ease})};
const flash=id=>pop(id,[{background:'#ff8c1acc'},{background:'#ff8c1a00'}],900,'ease-out');
$('rmax').textContent=rpmText(REV_MAX);
// Lap clock. lapMax stops backing over the line and crossing it again from counting as a new lap.
function lapDone(){lastLap=time-lapStart;lapStart=time;lapMax=lap;flash('r-last');
if(!bestLap||lastLap<bestLap){bestLap=lastLap;flash('r-best');try{localStorage['jjaemu2BestLap'+map]=lastLap}catch(e){}}}
function hudUpdate(dt,place){
shown+=(spd-shown)*Math.min(1,12*dt); // the readout glides, so a bump doesn't snap the number
put('v',Math.round(shown*3.6));
if(gear!==hg){if(hg&&count<=0)pop('g',[{transform:'scale(1.5)'},{transform:'none'}],320);hg=gear}put('g',gear);
put('rpm',rpmText(revs));$('rv').style.transform=`scaleX(${clamp01(revs/REV_MAX)})`;$('rv').parentNode.classList.toggle('red',revs>RED);
car.tires.forEach((t,i)=>{const txt=`${Math.round(t.t)}° ${Math.round(100-t.w*100)}%`,hue=Math.round(Math.max(0,Math.min(220,(110-t.t)*4))),bw=Math.round(2*(1+Math.min(5,t.load/1200)))/2,k=`${txt}|${hue}|${bw}`;
if(tireKey[i]===k)return;tireKey[i]=k; // the DOM is only touched when a box changed (its border width used to be re-laid-out every frame)
const e=tireEls[i];e.textContent=txt;e.style.background=`hsl(${hue},70%,32%)`;e.style.borderWidth=`${bw}px`});
put('wx',`${STR[lang].sky[met.phase==0&&met.wet>.1?3:met.phase]} · ${Math.round(met.wet*100)}%${drafting>.1?' · '+STR[lang].draft:''}`);
$('th').style.transform=`scaleX(${pedal})`;
put('h-lap',`${pad(Math.max(1,Math.min(LAPS,lap+1)))}/${pad(LAPS)}`);put('h-pos',`P${pad(place)}/${pad(ai.length+1)}`);
put('h-cur',clock(time-lapStart));put('h-last',lastLap?clock(lastLap):DASH);put('h-best',bestLap?clock(bestLap):DASH);
const rd=on?Math.ceil(oob||Math.max(0,count)):0; // race-start countdown
if(rd!==hr){hr=rd;const e=$('ready');e.textContent=rd?STR[lang][oob?'oob':'ready'](rd):'';e.style.display=rd?'block':'none';if(rd)pop('ready',[{transform:'scale(1.4)',opacity:.3},{transform:'none',opacity:1}],380)}}
let last=performance.now(),warnShown=null;
