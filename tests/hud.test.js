// The HUD: soft panels (CSS intent) and the tyre gauges (real setTire() from src/js/game/14-hud.js on the page's real markup).
const fs=require('fs'),path=require('path');const {create,ROOT}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const css=fs.readFileSync(path.join(ROOT,'src/css/style.css'),'utf8');
const rule=sel=>{const m=css.match(new RegExp('(?:^|\\n)'+sel.replace(/[.#,[\]()]/g,'\\$&')+'\\{([^}]*)\\}'));return m?m[1]:''};
(async()=>{
 const panels=rule('#hud,#spd'),hud=rule('#hud'),spd=rule('#spd');
 ok(/border-radius:1[4-9]px/.test(panels)&&!/clip-path/.test(panels+hud+spd),'lap and speed panels are rounded, with none of the old cut corners');
 ok(!/border-(left|right):3px solid/.test(hud+spd)&&/#hud::before,#spd::before/.test(css),'the hard orange edge line became a soft accent mark');
 ok(/linear-gradient/.test(panels)&&/box-shadow/.test(panels),'translucent gradient background and soft shadow');
 const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 const boxes=e.byId.tires.children;ok(boxes.length==4&&boxes.every(b=>b.querySelector('.tg')&&b.querySelector('.tf')&&b.querySelector('b')&&b.querySelector('small')),'four tyre boxes, each with a tread gauge, a temperature and a grip line');
 const tyres=[{t:53,w:0,load:1500},{t:88,w:.12,load:2400},{t:102,w:.46,load:3600},{t:71,w:.78,load:5000}];
 e.eval(`globalThis.__tyres=${JSON.stringify(tyres)};__tyres.forEach((t,i)=>setTire(i,t))`);
 const txt=i=>[boxes[i].querySelector('b')._text,boxes[i].querySelector('small')._text],clip=i=>boxes[i].querySelector('.tf').style.clipPath,hue=i=>+/hsl\((\d+)/.exec(boxes[i].querySelector('.tf').style.background)[1];
 ok(txt(0).join(' ')=='53° 100%'&&txt(2).join(' ')=='102° 54%','shows temperature and grip as numbers ('+[0,1,2,3].map(i=>txt(i).join(' ')).join(', ')+')');
 const cl=[0,1,2,3].map(i=>+/inset\(([\d.]+)%/.exec(clip(i))[1]);ok(cl[0]==0&&cl[0]<cl[1]&&cl[1]<cl[2]&&cl[2]<cl[3],`more wear removes more tread from the top of the gauge (clipped ${cl.join('% < ')}%)`);
 ok(hue(0)>=125&&hue(0)>hue(1)-1&&hue(1)>hue(2)&&hue(2)>hue(3)&&hue(3)<25,`the gauge goes from green to red as grip falls (hues ${[0,1,2,3].map(hue).join(', ')})`);
 const ring=i=>+/hsl\((\d+)/.exec(boxes[i].querySelector('.tg').style.boxShadow)[1];ok(ring(0)>200&&ring(1)>80&&ring(1)<130&&ring(2)<40,`the ring is blue when cold (${ring(0)}), green near 88 degrees (${ring(1)}) and orange when hot (${ring(2)})`);
 const wid=i=>+/scaleX\(([\d.]+)/.exec(boxes[i].querySelector('.tg').style.transform)[1];ok(wid(0)<wid(1)&&wid(1)<wid(3),`the gauge widens with the load (${[0,1,2,3].map(wid).join(', ')})`);
 const d0=JSON.stringify(e.st.dom);e.eval('__tyres.forEach((t,i)=>setTire(i,t))');ok(JSON.stringify(e.st.dom)===d0,'unchanged tyres cause no DOM writes at all');
 e.eval('setTire(0,{t:54,w:0,load:1500})');const d1=e.st.dom.text;e.eval('setTire(0,{t:54.2,w:0.0004,load:1500})');ok(e.st.dom.text===d1,'sub-degree, sub-percent drift is ignored (nothing is rewritten)');
 e.eval('setTire(0,{t:54,w:1.4,load:1500})');ok(txt(0)[1]=='0%'&&/inset\(100%/.test(clip(0)),'a fully worn tyre shows 0% and an empty gauge (grip never goes negative)');
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
