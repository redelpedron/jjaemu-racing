//~ 11-session.js: starting, restarting and resetting a race; screen orientation.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
function reset(){car=newCar(carKind);met=newWeather();oob=drafting=0;me.position.set(0,0,0);spd=yaw=y=vy=time=idx=lap=away=0;count=3;result=null;touching.clear();drift=charge=boost=hop=0;clearSkids();lapStart=lapMax=lastLap=shown=0;bestLap=savedLap(map);ai.forEach((a,i)=>{a.d=8+i*6;a.x=a.hx;a.lv=0;a.s=0;a.m.visible=!RUN});
if(RUN){const p=P[S0],t=TG[S0];car.x=p.x;car.z=p.z;car.yaw=yaw=Math.atan2(t.x,t.z);idx=S0} // a run starts at its own start line, with the car alone on the road
for(const id of['r-last','r-best'])$(id).style.display=RUN?'none':'';$('h-pos').parentNode.style.display=RUN?'none':''} // no rivals, no lap times
oncontextmenu=e=>e.preventDefault(); // long-pressing a drive button must not open the browser menu
// Portrait is the default. The lock only works in fullscreen on supporting phones (e.g. Android Chrome); there the flip button
// toggles portrait/landscape. Elsewhere (iOS, desktop) the button stays hidden and the phone's own rotation applies.
const lockO=()=>screen.orientation?.lock?.(land?'landscape':'portrait');
$('rot').onclick=()=>{land^=1;lockO()?.catch(()=>{})};
$('go').onclick=()=>$('msg').classList.add('pick');
$('back').onclick=()=>$('msg').classList.remove('pick');
const start=m=>{
setPause(0);
if(m!==map)buildTrack(m);try{localStorage.jjaemuMap=m}catch(e){}
$('msg').classList.remove('pick');
// the browser only allows these from a tap; unsupported phones just stay as they are
document.documentElement.requestFullscreen?.().then(()=>lockO()??Promise.reject()).then(()=>$('rot').style.display='block').catch(()=>{});
sound();reset();on=1;$('msg').style.display='none';document.body.classList.remove('menu')};
document.querySelectorAll('[data-map]').forEach((b,i)=>b.onclick=()=>start(i));
const carLabel=()=>$('car').textContent=`${STR[lang].car}: ${STR[lang].cars[carKind]}`;
$('car').onclick=()=>{carKind=(carKind+1)%3;try{localStorage.jjaemuCar=carKind}catch(e){}carLabel()};
const TOP=[0,14,24,34,45,56];reset();
