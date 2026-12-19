//~ 08-strings-and-menu.js: English and Korean strings, the title/pause menu and language switching.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
let car,met,oob=0,drafting=0,carKind=0;try{carKind=+localStorage.jjaemuCar%3||0}catch(e){}
const STR={
en:{title:'Jjaemu Racing',sub:'3 laps. Hold W to drive. Jump while holding A or D to drift.',start:'Start race',pause:'Pause',paused:'Paused',resume:'Resume',restart:'Restart race',tracks:'Select track',quit:'Quit to main menu',pick:'Pick a track',back:'Back',maps:['Catnip Lake','Kitty Ears','Fishy Treat','Whisker Pass Downhill','Whisker Pass Uphill'],again:'Race again',jump:'Jump',flip:'Flip orientation',
h_lap:'Lap',h_pos:'Pos',h_cur:'Current lap',h_last:'Last lap',h_best:'Best lap',h_gear:'Gear',h_thr:'Throttle',best:t=>`Best ${t}s`,ready:n=>`Get ready… ${n}`,wrong:'Wrong way! Turn around',off:'Off track!',
done:(p,t)=>`Finished ${p}${['st','nd','rd','th'][p-1]} in ${t} seconds`},
ko:{title:'째무 레이싱',sub:'3바퀴 레이스! W로 달리고, A나 D를 누른 채 점프하면 드리프트!',start:'레이스 시작',pause:'일시정지',paused:'일시정지',resume:'계속하기',restart:'다시 시작',tracks:'코스 선택',quit:'메인 메뉴로',pick:'코스를 골라 주세요',back:'뒤로',maps:['캣닢 호수','냥이 귀 고개','생선 간식 길','수염 고개 내리막','수염 고개 오르막'],again:'다시 달리기',jump:'점프',flip:'화면 방향 전환',
h_lap:'랩',h_pos:'순위',h_cur:'현재 랩',h_last:'직전 랩',h_best:'최고 랩',h_gear:'기어',h_thr:'스로틀',best:t=>`최고 ${t}초`,ready:n=>`준비… ${n}`,wrong:'역주행이에요! 방향을 돌리세요',off:'트랙을 벗어났어요!',
done:(p,t)=>`${p}위로 완주! 기록 ${t}초`}};
Object.assign(STR.en,{done_run:t=>`Run complete in ${t} seconds`,oob:n=>`Out of bounds! Back to the track in ${n}`,cars:['Classic · RWD','Chonk · AWD','Kitten · FWD'],car:'Car',sky:['Sunny','Cloudy','Rain','Drying'],draft:'Slipstream',aid:o=>`Racing line: ${o?'On':'Off'}`});
Object.assign(STR.ko,{done_run:t=>`완주! 기록 ${t}초`,oob:n=>`트랙을 너무 벗어났어요! ${n}초 후 복귀`,cars:['클래식 · 후륜','뚱냥이 · 사륜','아깽이 · 전륜'],car:'차량',sky:['맑음','흐림','비','노면 마르는 중'],draft:'슬립스트림',aid:o=>`레이싱 라인: ${o?'켜짐':'꺼짐'}`});
let lang,result=null; // result of the last race, kept so it can be re-worded when the language changes
const best=(m=map)=>{try{return+localStorage['jjaemu2Best'+(m||'')]||0}catch(e){return 0}};
function menu(){const s=STR[lang],bt=best();$('sub').textContent=result?result.run?s.done_run(result.time.toFixed(1)):s.done(result.place,result.time.toFixed(1)):s.sub;
$('best').textContent=bt?s.maps[map]+' · '+s.best(bt.toFixed(1)):'';$('go').textContent=result?s.again:s.start;$('pickh').textContent=s.pick;$('car').textContent=`${s.car}: ${s.cars[carKind]}`;$('back').textContent=s.back;
for(const k of['resume','restart','tracks','quit'])$(k).textContent=s[k];$('aid').textContent=s.aid(showLine);$('ptitle').textContent=s.paused;$('pause').setAttribute('aria-label',s.pause);
document.querySelectorAll('[data-map]').forEach((b,i)=>{const t=best(i);b.querySelector('b').textContent=s.maps[i];b.querySelector('small').textContent=t?s.best(t.toFixed(1)):''})}
document.querySelectorAll('[data-map]').forEach((b,i)=>{const pts=curve(i).getSpacedPoints(120),f=fit(pts),r=trace(pts,f,MAPS[i].run),g=b.querySelector('canvas').getContext('2d');
g.lineJoin='round';g.strokeStyle='#fff';g.lineWidth=22;g.stroke(r);g.strokeStyle='#5d5a63';g.lineWidth=12;g.stroke(r);g.fillStyle='#ff8c1a';g.beginPath();g.arc(...f(pts[0]),16,0,7);g.fill();
if(MAPS[i].run){g.fillStyle='#fff';g.beginPath();g.arc(...f(pts[120]),12,0,7);g.fill()}}); // a run also shows where it finishes
function setLang(l){lang=l;const s=STR[l];document.documentElement.lang=l;document.title=s.title;$('logo').alt=s.title;$('logo').src=`assets/images/logo-${l}.webp`;
$('jump').setAttribute('aria-label',s.jump);$('rot').title=s.flip;
document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang==l));
document.querySelectorAll('[data-s]').forEach(e=>e.textContent=s[e.dataset.s]);menu()}
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{setLang(b.dataset.lang);try{localStorage.jjaemuLang=lang}catch(e){}});
let saved;try{saved=localStorage.jjaemuLang}catch(e){}
setLang(saved=='en'||saved=='ko'?saved:navigator.language.startsWith('ko')?'ko':'en');

