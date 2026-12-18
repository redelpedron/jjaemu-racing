// Loading screen. This runs before three.js and the game files are even downloaded, so the splash is up from the first paint. It fetches every
// image and sound while showing a progress bar, and hands the sound files to the game through window.PRE so nothing is downloaded twice.
// The game reports its milestones through loadStep(0..1) and calls loadDone() once the first frame has been drawn behind the splash.
(()=>{
const $=id=>document.getElementById(id),MIN=700; // the splash stays at least this long (ms since navigation start), so a cached load doesn't just flash
let lang=(navigator.language||'').startsWith('ko')?'ko':'en';
try{const s=localStorage.jjaemuLang;if(s=='en'||s=='ko')lang=s}catch(e){} // the same choice the game makes
const other=lang=='ko'?'en':'ko',
TXT={en:{title:'Jjaemu Racing',load:'Loading…',fail:"Couldn't load the game. Check your connection and try again.",retry:'Try again'},
ko:{title:'째무 레이싱',load:'불러오는 중…',fail:'게임을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',retry:'다시 시도'}}[lang];
$('llogo').alt=TXT.title;$('llogo').src=`assets/images/logo-${lang}.webp`;$('lmsg').textContent=TXT.load;$('lretry').textContent=TXT.retry;$('lretry').onclick=()=>location.reload();

// [file, approximate bytes]. The sizes only weight the progress bar, so they don't have to be exact.
const IMG=[[`logo-${lang}`,224e3],[`btn-jump-${lang}`,40e3],['btn-rotate',34e3],['btn-a-base',11e3],['btn-a-cap',8e3],['btn-d-base',11e3],['btn-d-cap',8e3],
['btn-w-base',8e3],['btn-w-cap',8e3],['btn-s-base',8e3],['btn-s-cap',7e3]].map(([n,b])=>[`assets/images/${n}.webp`,b]).concat(
[['assets/textures/car-side.jpg',20.4e3],['assets/textures/car-face.jpg',9.9e3],['assets/textures/car-fur.jpg',6.9e3]]), // images, then the car's textures (the game loads those itself, from the cache)
SND=[['engine-on_high.flac',507e3],['engine-on_low.flac',245e3],['engine-off_high.flac',515e3],['engine-off_low.flac',125e3],['engine-limiter.flac',44e3],
['engine-tranny_on.flac',298e3],['engine-tranny_off.flac',168e3],['sound_garage-cat-meow-8-fx-306184.mp3',28e3]];
const total=[...IMG,...SND].reduce((s,f)=>s+f[1],0),got={},keep=[];let sum=0;
const credit=(u,n)=>{sum+=n-(got[u]||0);got[u]=n};
window.PRE={}; // sound files as ArrayBuffers (or null if one failed), keyed by URL; the game picks them up from here

// Images: loaded and decoded now, and held in `keep` so the browser doesn't drop the decoded copy before the game needs it
const image=([u,b])=>{const im=new Image,done=()=>credit(u,b);keep.push(im);im.src=u;
return(im.decode?im.decode():new Promise((ok,no)=>{im.onload=ok;im.onerror=no})).then(done,done)};
// Sounds: streamed so the bar moves while the big engine loops come in
async function sound([n,b]){const u=`assets/audio/${n}`;
const buf=async()=>{const r=await fetch(u);if(!r.ok)return null;if(!r.body||!r.body.getReader)return r.arrayBuffer();
const rd=r.body.getReader(),parts=[];let len=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);len+=value.length;credit(u,Math.min(len,b))}
const all=new Uint8Array(len);let o=0;for(const p of parts){all.set(p,o);o+=p.length}return all.buffer};
return PRE[u]=buf().catch(()=>null).then(d=>{credit(u,b);return d})}
const assets=Promise.all([...IMG.map(image),...SND.map(sound)]);

// Progress: bytes fetched count for 55%, the game's own milestones for the rest. The bar eases toward the goal and never goes backwards.
const bar=$('lbar').firstElementChild,msg=$('lmsg');
let st=0,shown=0,gameDone=false,assetsDone=false,over=false,text='';
assets.then(()=>{assetsDone=true});
function frame(){if(over)return;requestAnimationFrame(frame);
const ready=gameDone&&assetsDone,goal=ready?1:Math.min(.97,.55*Math.min(1,sum/total)+.45*st);
shown=Math.max(shown,shown+(goal-shown)*.1);if(ready&&shown>.99)shown=1;
bar.style.transform=`scaleX(${shown})`;const t=`${TXT.load} ${Math.round(shown*100)}%`;if(t!=text)msg.textContent=text=t;
if(shown==1&&performance.now()>=MIN){over=true;const el=$('load');el.classList.add('done');setTimeout(()=>el.remove(),600);
setTimeout(()=>{for(const u of[`logo-${other}`,`btn-jump-${other}`])new Image().src=`assets/images/${u}.webp`},1500)}} // the other language, for when it's switched
requestAnimationFrame(frame);

window.loadStep=f=>{st=Math.max(st,f)};
window.loadDone=()=>{gameDone=true;st=1};
// Offline, blocked CDN, no WebGL: say so with a way to retry, instead of a bar that never finishes
window.loadFail=()=>{if(over)return;over=true;$('lbar').style.display='none';msg.textContent=TXT.fail;$('lretry').hidden=false};
addEventListener('error',()=>{if(!gameDone)window.loadFail()});
})();
