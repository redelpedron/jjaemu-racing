//~ 12-overlays.js: the speed-streak overlay and the minimap.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
const mm=$('map').getContext('2d');
// Speed rush: from 90% of top speed, wind streaks and a soft edge blur fade in
const wc=$('wind'),wx=wc.getContext('2d'),streaks=Array.from({length:40},()=>({a:Math.random()*6.283,r:Math.random()}));
let fx=0;
function speedFx(dt){const min=TOP[5]*.9,goal=on&&spd>=min?.6+.4*clamp01((spd-min)/(TOP[5]-min)):0;
fx=count>0?0:fx+(goal-fx)*Math.min(1,6*dt);
const show=fx>.02;wc.style.visibility=$('blur').style.visibility=show?'visible':'hidden';if(!show)return;
$('blur').style.opacity=fx;
const w=innerWidth,h=innerHeight,m=Math.hypot(w,h)/2;if(wc.width!=w||wc.height!=h){wc.width=w;wc.height=h}else wx.clearRect(0,0,w,h); // resizing the canvas reallocates it, so only do that when the window changed
wx.strokeStyle='#fff';wx.lineCap='round';
for(const s of streaks){s.r+=dt*(1.4+fx);if(s.r>1){s.r%=1;s.a=Math.random()*6.283}
const c=Math.cos(s.a),n=Math.sin(s.a),r0=m*(.3+.7*s.r),r1=r0+m*.2*fx;
wx.globalAlpha=fx*.7*Math.sin(s.r*Math.PI);wx.lineWidth=1+2.5*s.r;
wx.beginPath();wx.moveTo(w/2+c*r0,h/2+n*r0);wx.lineTo(w/2+c*r1,h/2+n*r1);wx.stroke()}}
function minimap(){mm.clearRect(0,0,240,240);mm.drawImage(roadImg,0,0);mm.strokeStyle='#222';mm.lineWidth=3;
const dot=(p,c,r)=>{mm.beginPath();mm.arc(...mp(p).map(v=>Math.max(8,Math.min(232,v))),r,0,7);mm.fillStyle=c;mm.fill();mm.stroke()};
dot(P[RUN?S0:0],'#fff',4);if(RUN)dot(P[FIN],'#ffd166',4);else ai.forEach((a,i)=>dot(a.m.position,['#6aa8ff','#ff6fae','#6fdc5a'][i],8));dot(me.position,'#ff8c1a',11)}
