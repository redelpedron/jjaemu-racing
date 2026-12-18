// Every file the project refers to exists, resolved the way a browser resolves it (CSS url()s relative to the stylesheet, everything else to the page).
// This exists because moving the stylesheet two folders deeper silently broke its url()s, which no Node-side test of the game logic can see.
const fs=require('fs'),path=require('path');const {create,ROOT}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const exists=p=>fs.existsSync(p)&&fs.statSync(p).isFile();
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const clean=u=>u.split('?')[0].split('#')[0];
const external=u=>/^(https?:|data:|\/\/)/.test(u);
// ---- index.html: scripts, stylesheets, images, inline url()s (relative to the page)
const refs=[...html.matchAll(/<(?:script|img)[^>]*\ssrc="([^"]+)"/g)].map(m=>m[1]).concat([...html.matchAll(/<link[^>]*\shref="([^"]+)"/g)].map(m=>m[1]),[...html.matchAll(/url\(([^)]+)\)/g)].map(m=>m[1].replace(/['"]/g,''))).filter(u=>!external(u));
const missing=refs.filter(u=>!exists(path.join(ROOT,clean(u))));ok(refs.length>20&&!missing.length,`index.html: all ${refs.length} references exist${missing.length?' - MISSING: '+missing.join(', '):''}`);
// ---- stylesheets: url()s relative to the stylesheet itself
for(const css of[...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m=>clean(m[1]))){
  const dir=path.dirname(path.join(ROOT,css)),urls=[...fs.readFileSync(path.join(ROOT,css),'utf8').matchAll(/url\(([^)]+)\)/g)].map(m=>m[1].replace(/['"]/g,'')).filter(u=>!external(u));
  const bad=urls.filter(u=>!exists(path.join(dir,clean(u))));ok(urls.length>0&&!bad.length,`${css}: all ${urls.length} url()s resolve from the stylesheet's own folder${bad.length?' - MISSING: '+bad.join(', '):''}`)}
// ---- a url() inside a custom property that a stylesheet reads with var() is resolved relative to THAT STYLESHEET, not to the page that defined the property.
// (A plain url() in an inline style resolves from the page, which is why the button bases kept working while their caps, set through --cap, disappeared.)
const inlineProps=[...html.matchAll(/style="([^"]*)"/g)].flatMap(m=>[...m[1].matchAll(/(--[\w-]+)\s*:\s*url\(([^)]+)\)/g)].map(x=>({name:x[1],url:x[2].replace(/['"]/g,'')})));
for(const css of[...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m=>clean(m[1]))){
  const dir=path.dirname(path.join(ROOT,css)),text=fs.readFileSync(path.join(ROOT,css),'utf8'),read=inlineProps.filter(p=>text.includes(`var(${p.name})`)),bad=read.filter(p=>!exists(path.join(dir,clean(p.url))));
  ok(!bad.length,`${css}: custom properties set in index.html and read here (${read.map(p=>p.name).filter((v,i,a)=>a.indexOf(v)==i).join(', ')||'none'}) point at files that exist when resolved from the stylesheet's folder${bad.length?' - MISSING: '+bad.map(p=>p.name+' -> '+p.url).join(', '):''}`)}
// ---- script tags are in the order the files are numbered, and nothing under src/js/game is left out
const tags=[...html.matchAll(/src="(src\/js\/game\/[^"?]+)/g)].map(m=>m[1]),onDisk=fs.readdirSync(path.join(ROOT,'src/js/game')).filter(f=>f.endsWith('.js')).map(f=>'src/js/game/'+f).sort();
ok(JSON.stringify(tags)==JSON.stringify(onDisk),`index.html loads all ${onDisk.length} game files, in numbered order`);
// ---- what the running game and the loading screen ask for
(async()=>{const e=create();for(let i=0;i<6;i++){await e.tick();e.frame(16)}
 const asked=[...new Set(e.st.fetched.concat(e.st.textures))],bad=asked.filter(u=>!exists(path.join(ROOT,clean(u))));ok(asked.length>=10&&!bad.length,`game: the ${asked.length} sound and texture files it requests all exist${bad.length?' - MISSING: '+bad.join(', '):''}`);
 // the loading screen's manifest (read from its source: image() entries and sound names)
 const ld=fs.readFileSync(path.join(ROOT,'src/js/loader.js'),'utf8'),lit=[...ld.matchAll(/assets\/(?:textures|audio|images)\/[\w./${}-]+/g)].map(m=>m[0]).filter(u=>!u.includes('$'));
 const names=[...ld.matchAll(/\['(btn-[\w-]+|engine-[\w.]+|sound_[\w.-]+)'/g)].map(m=>m[1]);
 const lp=names.map(n=>n.startsWith('btn-')?`assets/images/${n}.webp`:`assets/audio/${n}`).concat(['en','ko'].flatMap(l=>[`assets/images/logo-${l}.webp`,`assets/images/btn-jump-${l}.webp`]),lit);
 const bad2=lp.filter(u=>!exists(path.join(ROOT,u)));ok(lp.length>=20&&!bad2.length,`loading screen: all ${lp.length} files it preloads exist${bad2.length?' - MISSING: '+bad2.join(', '):''}`);
 // no stale references to the old flat layout in the README, the code or the tests (docs/CODE-REVIEW.md mentions game.js on purpose: it describes the old file)
 const stale=[];for(const f of['README.md','package.json',...fs.readdirSync(path.join(ROOT,'tests')).filter(f=>f!=='structure.test.js').map(f=>'tests/'+f),...tags,'src/js/loader.js','src/js/physics.js','src/js/racingline.js']){const t=fs.readFileSync(path.join(ROOT,f),'utf8');for(const m of t.matchAll(/(?<![\w/.-])(game\.js|LICENSE-engine-audio\.txt)(?![\w-])/g))stale.push(f+': '+m[1])}
 ok(!stale.length,'no references to the old game.js or LICENSE-engine-audio.txt'+(stale.length?' - '+stale.slice(0,4).join('; '):''));
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
