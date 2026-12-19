//~ 14-hud.js: the HUD: lap clock, readouts, tyre boxes, countdown, warnings.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
// <tires>
// One tyre box: the tread gauge is the grip left (tread blocks that disappear from the top as it wears, green to amber to red), its ring is the temperature colour (blue cold,
// green at the sweet spot, red hot) and the gauge widens with the load; the numbers are the temperature and the grip. The DOM is only touched when something changed.
// The numbers change often (a degree, a percent); the styles behind them (a blurred glow, a masked and clipped gauge) are costly to repaint, so they are
// keyed separately on coarser steps: hues in 12-degree steps (about 3 °C), the tread in 5% steps, the load in half steps. Text-only changes don't touch them.
const tireEls=[...$('tires').children].map(box=>({gauge:box.querySelector('.tg'),fill:box.querySelector('.tf'),temp:box.querySelector('b'),grip:box.querySelector('small')})),tireKey=[],tireLook=[];
function setTire(i,t){const grip=Math.max(0,1-t.w),pct=Math.round(grip*100),deg=Math.round(t.t),e=tireEls[i],k=`${deg}|${pct}`;
if(tireKey[i]!==k){tireKey[i]=k;e.temp.textContent=`${deg}°`;e.grip.textContent=`${pct}%`}
const th=Math.round(Math.max(0,Math.min(220,(110-t.t)*4))/12)*12,gh=Math.round(Math.max(0,Math.min(130,(grip-.15)*160))/12)*12,cut=Math.round((100-pct)/5)*5,
ld=Math.round(Math.min(5,t.load/1200)*2)/2,l=`${th}|${gh}|${cut}|${ld}`;if(tireLook[i]===l)return;tireLook[i]=l;
e.temp.style.color=`hsl(${th},85%,68%)`;e.fill.style.clipPath=`inset(${cut}% 0 0 0)`;e.fill.style.background=`hsl(${gh},75%,52%)`;
e.gauge.style.boxShadow=`0 0 0 1.5px hsl(${th},80%,58%),0 0 8px hsl(${th},80%,55%,.55)`;e.gauge.style.transform=`scaleX(${(.8+ld*.08).toFixed(2)})`}
// </tires>
const DASH='--:--.--',cache={},pad=(n,w=2)=>String(n).padStart(w,'0');
const put=(id,v)=>{if(cache[id]!==v){cache[id]=v;$(id).textContent=v}};
// mm:ss.cc, truncated like a timing screen (rounding could show 00:60.00)
const clock=t=>{const c=Math.floor(Math.max(0,t)*100);return`${pad(c/6000|0)}:${pad(c/100%60|0)}.${pad(c%100)}`};
const rpmText=r=>String(Math.round(r/10)*10).replace(/\B(?=(\d{3})+$)/g,',');
const pop=(id,frames,ms,ease='cubic-bezier(.2,1.6,.4,1)')=>{if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$(id).animate?.(frames,{duration:ms,easing:ease})};
const flash=id=>pop(id,[{background:'#ffa142b0'},{background:'#ffa14200'}],900,'ease-out');
$('rmax').textContent=rpmText(REV_MAX);
// Lap clock. lapMax stops backing over the line and crossing it again from counting as a new lap.
function lapDone(){lastLap=time-lapStart;lapStart=time;lapMax=lap;flash('r-last');
if(!bestLap||lastLap<bestLap){bestLap=lastLap;flash('r-best');try{localStorage['jjaemu2BestLap'+map]=lastLap}catch(e){}}}
function hudUpdate(dt,place){
shown+=(spd-shown)*Math.min(1,12*dt); // the readout glides, so a bump doesn't snap the number
put('v',Math.round(shown*3.6));
if(gear!==hg){if(hg&&count<=0)pop('g',[{transform:'scale(1.5)'},{transform:'none'}],320);hg=gear}put('g',gear);
put('rpm',rpmText(revs));$('rv').style.transform=`scaleX(${clamp01(revs/REV_MAX)})`;$('rv').parentNode.classList.toggle('red',revs>RED);
car.tires.forEach((t,i)=>setTire(i,t));
put('wx',`${STR[lang].sky[met.phase==0&&met.wet>.1?3:met.phase]} · ${Math.round(met.wet*100)}%${drafting>.1?' · '+STR[lang].draft:''}`);
$('th').style.transform=`scaleX(${pedal})`;
put('h-lap',`${pad(Math.max(1,Math.min(LAPS,lap+1)))}/${pad(LAPS)}`);put('h-pos',`P${pad(place)}/${pad(ai.length+1)}`);
put('h-cur',clock(time-lapStart));put('h-last',lastLap?clock(lastLap):DASH);put('h-best',bestLap?clock(bestLap):DASH);
const rd=on?Math.ceil(oob||Math.max(0,count)):0; // race-start countdown
if(rd!==hr){hr=rd;const e=$('ready');e.textContent=rd?STR[lang][oob?'oob':'ready'](rd):'';e.style.display=rd?'block':'none';if(rd)pop('ready',[{transform:'scale(1.4)',opacity:.3},{transform:'none',opacity:1}],380)}}
let last=performance.now(),warnShown=null;
