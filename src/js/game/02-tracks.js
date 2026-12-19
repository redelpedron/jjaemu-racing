//~ 02-tracks.js: track layouts, minimap helpers, road-surface textures and the strip builders (ribbon, kerbs).
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
// Track and scenery
// Tracks: each starts at 0,0 heading +z. pond = centre of the pond, kept clear of the road
const MAPS=[
{pond:[80,50],pts:[[0,0],[0,120],[60,190],[150,160],[140,80],[200,10],[160,-90],[60,-70],[0,-110]]},
{pond:[95,30],pts:[[0,0],[0,60],[5,170],[60,120],[130,120],[185,170],[190,60],[180,-20],[140,-80],[95,-95],[45,-85],[0,-50]]},
{pond:[75,50],pts:[[0,0],[0,80],[25,150],[75,190],[125,150],[150,80],[150,0],[105,-70],[150,-150],[75,-120],[0,-150],[40,-80],[0,-35]]}];
// longer laps: the layouts are scaled up; hills are [position along lap, height, radius]
const HILLS=[[[.18,9,60],[.52,7,55],[.8,8,60]],[[.25,8,60],[.55,10,70],[.82,6,50]],[[.2,7,55],[.45,9,60],[.75,8,55]]];
MAPS.forEach((m,i)=>{m.pts=m.pts.map(a=>[a[0]*1.7,a[1]*1.7]);m.pond=m.pond.map(a=>a*1.7);m.hills=HILLS[i]});
// Whisker Pass: a mountain road, run from the summit down or from the bottom up. One road for both, written as straights and bends:
// ['S',metres,grade%] and ['L'|'R',degrees,radius,grade%] (a negative grade is downhill), starting heading +z (L turns toward +x, the driver's left).
// It is built to the car's size, not the loops': 9 m wide for a 2.3 m car, wide switchbacks (50 m radius) leading into five consecutive 24 m hairpins, 2.65 km
// with a 185 m drop (7% on average, 9% in the hairpins), folded to fit in about 660 x 360 m. The layout is authored by hand, not surveyed
// from a map: replace WHISKER_PASS with a traced centreline (same [x,z,height] points) to make it exact. Stretches that run side by side must stay 2*(W+BENCH+CUT) = 45 m apart.
const WHISKER_PASS=[['S',15,-2], // lead-in
['S',30,-5],['R',20,140,-5],['S',15,-5],['L',40,110,-5],['S',15,-5],['R',20,140,-5],['S',30,-5],['L',180,50,-6], // the summit, then the first switchback
['S',25,-7],['L',18,160,-7],['S',15,-7],['R',36,130,-7],['S',15,-7],['L',18,160,-7],['S',25,-7],['R',180,50,-7],
['S',25,-8],['R',20,130,-8],['S',15,-8],['L',40,90,-8],['S',15,-8],['R',20,130,-8],['S',25,-8],['L',180,50,-8],
['S',20,-8],['L',22,110,-8],['S',15,-8],['R',44,80,-8],['S',15,-8],['L',22,110,-8],['S',20,-8],['R',180,50,-8],
['S',30,-8],['R',20,120,-8],['S',15,-8],['L',40,100,-8],['S',15,-8],['R',20,120,-8],['S',30,-8], // the run-up to the hairpins
['L',180,24,-9],['S',32,-9],['R',180,24,-9],['S',32,-9],['L',180,24,-9],['S',32,-9],['R',180,24,-9],['S',32,-9],['L',180,24,-9], // five consecutive hairpins
['S',45,-3],['L',35,140,-3],['S',130,-2],['S',25,-2]]; // out of the hairpins and down the long straight to the finish; run-off
function trace3(spec,y0){let x=0,z=0,h=0,y=y0;const pts=[[x,z,y]];
for(const[k,a,b,c]of spec){const arc=k!='S',len=arc?a*Math.PI/180*b:a,g=(arc?c:b)/100,sg=k=='L'?1:-1,n=Math.max(1,Math.ceil(len/(arc?10:30))),ds=len/n; // a control point every 10 m round a bend, 30 m on a straight
for(let i=0;i<n;i++){const dh=arc?sg*ds/b:0;h+=dh/2;x+=Math.sin(h)*ds;z+=Math.cos(h)*ds;h+=dh/2;y+=g*ds;pts.push([+x.toFixed(2),+z.toFixed(2),+y.toFixed(2)])}}
return pts}
{const down=trace3(WHISKER_PASS,215);MAPS.push({run:1,w:4.5,lead:15,tail:25,pts:down},{run:1,w:4.5,lead:25,tail:15,pts:down.slice().reverse()})} // up: the same road backwards, so its lead-in and run-off swap
// A map with run:1 is a point-to-point road (one car, one run, no laps): an open curve with a finish line, instead of a closed loop.
// lead/tail: metres of road before the start line and after the finish line.
// pts are [x,z] or, for a road with hills, [x,z,height]
const N=1000,curve=m=>new T.CatmullRomCurve3(MAPS[m].pts.map(a=>V(a[0],a[2]||0,a[1])),!MAPS[m].run);
let RUN=0,S0=0,FIN=0,LAPS=3,W=15,map=0,path,P,L,mp,road,TG,cells; // W: the road's half-width in metres, set per track from MAPS[m].w (15 unless a map says otherwise)
// RUN: this track is point-to-point; S0 and FIN: the samples at the start and finish lines; LAPS: 3, or 1 for a run
// TG: the road's tangent at each of the N samples, cells: which samples lie in each 20 m square
const wrapI=i=>RUN?Math.min(i,N-1):i%N; // sample index with the loop's wrap-around, or for a run clamped to the ends (the road does not join up)
try{map=+localStorage.jjaemuMap||0}catch(e){}
if(!MAPS[map])map=0;
// map coordinates on a 240x240 canvas, used by the minimap and the track previews
const fit=pts=>{const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z),x1=Math.max(...xs),z1=Math.max(...zs),w=x1-Math.min(...xs),d=z1-Math.min(...zs),K=200/Math.max(w,d);
return p=>[(240-w*K)/2+(x1-p.x)*K,(240-d*K)/2+(z1-p.z)*K]};
const roadImg=Object.assign(document.createElement('canvas'),{width:240,height:240});
const trace=(pts,f,open)=>{const r=new Path2D;pts.forEach((p,i)=>r[i?'lineTo':'moveTo'](...f(p)));if(!open)r.closePath();return r};
// a strip that drapes over the terrain: several columns so it can't sink into a crest (thin strips need only one segment across)
// Asphalt grain: speckle drawn once into a small canvas and tiled along the road (a few darker tar flecks and lighter stones)
const grain=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),im=g.createImageData(128,128);let s=12345;const rnd=()=>(s=s*16807%2147483647)/2147483647;
for(let i=0;i<128*128;i++){const r=rnd(),v=r<.04?205:r>.96?255:248+(rnd()-.5)*20;im.data.set([v,v,v,255],i*4)}g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t})();
// <glass>
// The racing line is a ribbon of glass: a tinted, translucent body whose edges are denser (so it looks to have thickness), and, added on top in the same pass (glassMat), a layer of
// highlights: thin bright rim lines, and a soft streak that glints in a band travelling along the line. Both are painted once, pixel by pixel, into small canvases.
// The body is white with an alpha profile (the vertex colours tint it); u runs across the ribbon, v along it, one glint period (14 m) per repeat.
const glass=(()=>{const W=64,H=128,smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},bump=(x,c,s)=>{const d=(x-c)/s;return Math.exp(-d*d)},
paint=f=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),im=g.createImageData(W,H);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=f((x+.5)/W,(y+.5)/H);im.data.set([255,255,255,Math.round(255*Math.max(0,Math.min(1,a)))],(y*W+x)*4)}g.putImageData(im,0,0);return new T.CanvasTexture(c)},
edge=u=>smooth(0,.14,u)*smooth(0,.14,1-u), // fades both outer edges to nothing
body=paint(u=>edge(u)*(.48+.36*bump(u,.2,.05)+.36*bump(u,.8,.05))), // see-through in the middle, denser along two rims
gloss=paint((u,v)=>edge(u)*(.55*bump(u,.2,.022)+.55*bump(u,.8,.022)+(.08+.34*bump(v,.5,.2))*bump(u,.36,.09))); // rim lines, plus a broad streak that brightens once per period
gloss.wrapT=T.RepeatWrapping;return{body,gloss}})();
// </glass>
// opts: tile (metres per texture repeat, adds UVs and takes `map`), shade(i,lat) (a vertex colour from the sample and 0 centre .. 1 edge), skip(i) (leaves a gap, for dashes)
function ribbon(w,lift,color,cols=8,offs=[0],opts={}){const v=[],ix=[],uv=[],cl=[];
for(const off of offs){const base=v.length/3;for(let i=0;i<=N;i++){const t=TG[wrapI(i)],p=P[wrapI(i)];
for(let j=0;j<=cols;j++){const q=1-2*j/cols,l=off+w*q,x=p.x+t.z*l,z=p.z-t.x*l;v.push(x,H(x,z)+lift,z);
if(opts.tile)uv.push(j/cols*2*w/opts.tile,i*L/N/opts.tile);if(opts.shade)cl.push(...opts.shade(i,Math.abs(q)))}
if(i<N&&!(opts.skip&&opts.skip(i)))for(let j=0;j<cols;j++){const a=base+i*(cols+1)+j,b=a+cols+1;ix.push(a,b,a+1,a+1,b,b+1)}}}
const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(v,3));if(opts.tile)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
if(opts.shade)g.setAttribute('color',new T.Float32BufferAttribute(cl,3));g.setIndex(ix);g.computeVertexNormals();
const par={color,side:2};if(opts.map)par.map=opts.map;if(opts.shade)par.vertexColors=true;const m=new T.MeshLambertMaterial(par);mesh(g,m);return m}
// Red and white kerbs along both edges (3 m stripes). Each stretch has its own vertices so the stripes are sharp; they reach a little under the asphalt, so there is no seam.
// A mountain run is a narrow road between two rails, where full-length kerbs were most of what you saw: there they are only on the tight bends (where the road turns
// more than 40 degrees over 37 m: a third of the road), a third narrower and in softer colours.
function kerbs(){const pos=[],col=[],ix=[],red=RUN?[.66,.33,.3]:[.86,.2,.18],white=RUN?[.82,.8,.76]:[.96,.93,.88],out=RUN?W+.7:W+1.2,
bend=i=>{const a=TG[wrapI(Math.max(0,i-7))],b=TG[wrapI(i+7)];return a.x*b.x+a.z*b.z<Math.cos(.7)};
for(const s of[-1,1])for(let i=0;i<N;i++){if(RUN&&!bend(i))continue;const c=(i>>1)&1?red:white,base=pos.length/3;
for(const[ii,o]of[[i,W-.3],[i,out],[i+1,W-.3],[i+1,out]]){const t=TG[wrapI(ii)],p=P[wrapI(ii)],x=p.x+t.z*o*s,z=p.z-t.x*o*s;pos.push(x,H(x,z)+.07,z);col.push(...c)}
ix.push(base,base+1,base+2,base+1,base+3,base+2)}
const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:2}))}
