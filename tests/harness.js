// Runs the real game (src/js/game/*.js, physics.js, racingline.js) in Node against a mock of three.js and the DOM built from the real index.html.
// Not a renderer: it exists to catch crashes in untested-in-browser edits, and to count the work the game asks for (draw calls, geometry and
// material objects, spline calls, DOM and canvas writes, buffer uploads) so a change can be compared before and after.
const vm=require('vm'),fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'..');
const HTML=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
// The scripts the page loads, in order (everything but the loading screen and the three.js CDN tag): the harness runs exactly what the browser runs.
const SCRIPTS=[...HTML.matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]).filter(f=>!/^https?:/.test(f)&&!f.endsWith('loader.js'));
const source=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const readGame=()=>SCRIPTS.filter(f=>f.includes('/game/')).map(source).join('\n'); // the game's own files, concatenated

function create({width=390,height=844,storage={},separate=false}={}){
const st={fetched:[],textures:[],tangentAt:0,pointAt:0,spline:0,dom:{text:0,style:0,cls:0,attr:0},ctx:{},ctxSets:0,canvasResize:0,ls:{get:0,set:0},renders:0,compiles:0,last:{calls:0,tris:0},
 uploads:{full:0,partial:0,floats:0},meshes:0,geos:new Set,mats:new Set,disposedGeo:new Set,disposedMat:new Set,instDisposed:new Set,inst:new Set};
// ---------- math
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this}clone(){return new V3(this.x,this.y,this.z)}
 sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this}normalize(){const l=Math.hypot(this.x,this.y,this.z)||1;this.x/=l;this.y/=l;this.z/=l;return this}
 lerp(v,a){this.x+=(v.x-this.x)*a;this.y+=(v.y-this.y)*a;this.z+=(v.z-this.z)*a;return this}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}}
class V2{constructor(x=0,y=0){this.x=x;this.y=y}}
class Col{constructor(c=0xffffff){this.set(c)}set(c){if(c&&c.r!==undefined)return this.copy(c);this.r=(c>>16&255)/255;this.g=(c>>8&255)/255;this.b=(c&255)/255;return this}setHex(c){return this.set(c)}copy(c){this.r=c.r;this.g=c.g;this.b=c.b;return this}lerp(c,a){this.r+=(c.r-this.r)*a;this.g+=(c.g-this.g)*a;this.b+=(c.b-this.b)*a;return this}}
// three.js CatmullRomCurve3 (centripetal, closed or open, 3D) plus its arc-length machinery, so the cost of getTangentAt/getPointAt is representative.
// The open case follows r128: the curve runs from the first point to the last, and the missing neighbour at each end is extrapolated.
function cr(pts,t,closed=true){const l=pts.length,p=(l-(closed?0:1))*t;let ip=Math.floor(p),w=p-ip;
 if(closed)ip+=ip>0?0:(Math.floor(Math.abs(ip)/l)+1)*l;else if(w===0&&ip===l-1){ip=l-2;w=1}
 const ext=(a,b)=>new V3(2*a.x-b.x,2*a.y-b.y,2*a.z-b.z);
 const q=[closed||ip>0?pts[(ip-1)%l]:ext(pts[0],pts[1]),pts[ip%l],pts[(ip+1)%l],closed||ip+2<l?pts[(ip+2)%l]:ext(pts[l-1],pts[l-2])];
 const d=(a,b)=>Math.pow((a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2,.25);let d0=d(q[0],q[1]),d1=d(q[1],q[2]),d2=d(q[2],q[3]);if(d1<1e-4)d1=1;if(d0<1e-4)d0=d1;if(d2<1e-4)d2=d1;
 const c=k=>{const x0=q[0][k],x1=q[1][k],x2=q[2][k],x3=q[3][k];let t1=(x1-x0)/d0-(x2-x0)/(d0+d1)+(x2-x1)/d1,t2=(x2-x1)/d1-(x3-x1)/(d1+d2)+(x3-x2)/d2;t1*=d1;t2*=d1;
  return x1+t1*w+(-3*x1+3*x2-2*t1-t2)*w*w+(2*x1-2*x2+t1+t2)*w*w*w};return new V3(c('x'),c('y'),c('z'))}
class Curve{constructor(pts,closed){this.points=pts;this.closed=closed;this.arcLengthDivisions=200;this.cache=null}
 getPoint(t){st.spline++;return cr(this.points,t,this.closed)}
 getLengths(){const n=this.arcLengthDivisions;if(this.cache&&this.cache.length==n+1)return this.cache;const c=[0];let last=this.getPoint(0),sum=0;for(let p=1;p<=n;p++){const cur=this.getPoint(p/n);sum+=cur.distanceTo(last);c.push(sum);last=cur}return this.cache=c}
 u2t(u){const arc=this.getLengths(),il=arc.length,target=u*arc[il-1];let lo=0,hi=il-1,i=0;while(lo<=hi){i=Math.floor(lo+(hi-lo)/2);const cmp=arc[i]-target;if(cmp<0)lo=i+1;else if(cmp>0)hi=i-1;else{hi=i;break}}i=hi;if(arc[i]===target)return i/(il-1);
  const b=arc[i],a=arc[i+1],f=(target-b)/(a-b);return(i+f)/(il-1)}
 getPointAt(u){st.pointAt++;return this.getPoint(this.u2t(u))}
 getTangentAt(u){st.tangentAt++;const t=this.u2t(u),t1=Math.max(0,t-1e-4),t2=Math.min(1,t+1e-4);return this.getPoint(t2).sub(this.getPoint(t1)).normalize()}
 getSpacedPoints(n){const o=[];for(let d=0;d<=n;d++)o.push(this.getPointAt(d/n));return o}getLength(){const l=this.getLengths();return l[l.length-1]}}
// ---------- scene graph
class O3{constructor(){this.children=[];this.parent=null;this.visible=true;this.frustumCulled=true;this.position=new V3;this.matrix={};
 this.rotation={x:0,y:0,z:0,order:'XYZ',set(x,y,z){this.x=x;this.y=y;this.z=z}};this.scale={x:1,y:1,z:1,set(x,y,z){this.x=x;this.y=y;this.z=z},setScalar(s){this.x=this.y=this.z=s}}}
 add(...o){for(const c of o){c.parent=this;this.children.push(c)}return this}remove(o){const i=this.children.indexOf(o);if(i>=0)this.children.splice(i,1)}
 traverse(f){f(this);for(const c of this.children)c.traverse(f)}updateMatrix(){this.matrix={p:[this.position.x,this.position.y,this.position.z],s:[this.scale.x,this.scale.y,this.scale.z]}}lookAt(){}}
const tris=g=>g.tris??(g.index?g.index.length/3:g.attributes?.position?g.attributes.position.count/3:0);
class Geo{constructor(){this.attributes={};this.index=null;st.geos.add(this)}setAttribute(n,a){this.attributes[n]=a;return this}setIndex(i){this.index=i;this.tris=i.length/3}computeVertexNormals(){}rotateX(){}translate(){}setDrawRange(s,c){this.drawRange={start:s,count:c}}dispose(){st.disposedGeo.add(this)}}
class Attr{constructor(a,s){this.array=a instanceof Float32Array?a:Float32Array.from(a);this.itemSize=s;this.count=this.array.length/s;this._nu=false;this.updateRange={offset:0,count:-1}}
 set needsUpdate(v){if(v){this._nu=true;if(this.updateRange.count===-1){st.uploads.full++;st.uploads.floats+=this.array.length}else{st.uploads.partial++;st.uploads.floats+=this.updateRange.count;this.updateRange.count=-1}}}
 getX(i){return this.array[i*3]}getY(i){return this.array[i*3+1]}getZ(i){return this.array[i*3+2]}setY(i,v){this.array[i*3+1]=v}}
const geo=(f)=>class extends Geo{constructor(...a){super();this.args=a;this.tris=f(...a)}};
class Plane extends Geo{constructor(w,h,sx,sy){super();this.tris=sx*sy*2;const n=(sx+1)*(sy+1),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=(i%(sx+1)/sx-.5)*w;a[i*3+2]=((i/(sx+1)|0)/sy-.5)*h}this.attributes.position=new Attr(a,3);const ix=[];for(let r=0;r<sy;r++)for(let c=0;c<sx;c++){const a0=r*(sx+1)+c,b0=a0+sx+1;ix.push(a0,b0,a0+1,a0+1,b0,b0+1)}this.index={array:Uint32Array.from(ix),length:ix.length}}}
class Mat{constructor(o={}){Object.assign(this,o);if(typeof this.color==='number'||this.color===undefined)this.color=new Col(this.color);st.mats.add(this)}dispose(){st.disposedMat.add(this)}}
class Mesh extends O3{constructor(g,m){super();this.geometry=g;this.material=m;st.meshes++}}
class Inst extends Mesh{constructor(g,m,n){super(g,m);this.count=n;this.isInstancedMesh=true;this.instanceMatrix={needsUpdate:false};st.inst.add(this)}setMatrixAt(i,m){(this.mats??=[])[i]=m}dispose(){st.instDisposed.add(this)}}
class Renderer{constructor(){this.domElement=el('canvas')}setPixelRatio(){}setSize(){}compile(){st.compiles++}
 render(s,c){st.renders++;let calls=0,tr=0;const walk=(o,vis)=>{vis=vis&&o.visible;if(vis&&o.geometry&&o.material){calls++;tr+=tris(o.geometry)*(o.isInstancedMesh?o.count:1)}for(const k of o.children)walk(k,vis)};walk(s,true);st.last={calls,tris:tr}}}
const THREE={Vector3:V3,Vector2:V2,Color:Col,CatmullRomCurve3:Curve,Scene:class extends O3{},Group:class extends O3{},Object3D:O3,Mesh,InstancedMesh:Inst,LineSegments:class extends Mesh{},
 PerspectiveCamera:class extends O3{updateProjectionMatrix(){}},WebGLRenderer:Renderer,Fog:class{constructor(c,n,f){this.color=new Col(c);this.near=n;this.far=f}},
 HemisphereLight:class extends O3{constructor(){super();this.isHemisphereLight=true;this.intensity=1}},BufferGeometry:Geo,Float32BufferAttribute:Attr,BufferAttribute:Attr,
 MeshLambertMaterial:Mat,MeshBasicMaterial:Mat,LineBasicMaterial:Mat,ShaderMaterial:Mat,PlaneGeometry:Plane,
 SphereGeometry:geo((r,w=8,h=6)=>w*h*2),CylinderGeometry:geo((a,b,h,r=8)=>4*r),ConeGeometry:geo((r,h,s=8)=>3*s),IcosahedronGeometry:geo(()=>20),RingGeometry:geo((i,o,t=8)=>t*2),CircleGeometry:geo((r,s=8)=>s),BoxGeometry:geo(()=>12),
 CanvasTexture:class{constructor(c){this.image=c;this.offset={x:0,y:0};this.wrapS=this.wrapT=0}},AdditiveBlending:2,CustomBlending:5,OneFactor:201,OneMinusSrcAlphaFactor:205,RepeatWrapping:1000,TextureLoader:class{load(u,ok){st.textures.push(u);Promise.resolve().then(()=>ok&&ok({}));return{}}}};
// ---------- DOM, parsed from the real index.html
function ctxStub(){return new Proxy({},{get:(t,p)=>p in t?t[p]:p==='putImageData'?(im)=>{t.lastImage=im}:p==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}):p==='createLinearGradient'?()=>({stops:[],addColorStop(o,c){this.stops.push([o,c])}}):(...a)=>{st.ctx[p]=(st.ctx[p]||0)+1},set:(t,p,v)=>{st.ctxSets++;t[p]=v;return true}})}
const all=[];
function el(tag,attrs={}){const e={tagName:tag,children:[],parentNode:null,dataset:{},_cls:new Set,_text:'',id:attrs.id||'',onclick:null,hidden:false,title:'',src:'',alt:''};
 for(const k in attrs)if(k.startsWith('data-'))e.dataset[k.slice(5).replace(/-(\w)/g,(m,c)=>c.toUpperCase())]=attrs[k];
 for(const c of(attrs.class||'').split(/\s+/).filter(Boolean))e._cls.add(c);
 e.style=new Proxy({},{set:(t,p,v)=>{st.dom.style++;t[p]=v;return true}});
 e.classList={add:c=>{st.dom.cls++;e._cls.add(c)},remove:c=>{st.dom.cls++;e._cls.delete(c)},contains:c=>e._cls.has(c),toggle:(c,f)=>{st.dom.cls++;(f===undefined?!e._cls.has(c):f)?e._cls.add(c):e._cls.delete(c);return e._cls.has(c)}};
 Object.defineProperty(e,'textContent',{get:()=>e._text,set:v=>{st.dom.text++;e._text=String(v)}});
 let w=300,h=150;Object.defineProperty(e,'width',{get:()=>w,set:v=>{st.canvasResize++;w=v}});Object.defineProperty(e,'height',{get:()=>h,set:v=>{st.canvasResize++;h=v}});
 let cx;e.getContext=()=>cx??=ctxStub();e.setAttribute=(k,v)=>{st.dom.attr++;e['attr_'+k]=v};e.getAttribute=k=>e['attr_'+k];e.addEventListener=()=>{};e.animate=()=>({});e.remove=()=>{};e.prepend=()=>{};
 e.querySelector=sel=>{const m=sel.startsWith('.')?c=>c._cls.has(sel.slice(1)):c=>c.tagName==sel,f=n=>{for(const c of n.children){if(m(c))return c;const r=f(c);if(r)return r}};return f(e)};
 all.push(e);return e}
const byId={},stack=[];let root=el('root');stack.push(root);
for(const m of HTML.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>/gi)){const[,close,tag,rest]=m;if(close){if(stack.length>1)stack.pop();continue}if(['meta','link','script','!doctype'].includes(tag.toLowerCase()))continue;const voidTag=['img','br','input'].includes(tag.toLowerCase());
 const at={};for(const a of rest.matchAll(/([\w-]+)="([^"]*)"/g))at[a[1]]=a[2];const e=el(tag,at);e.parentNode=stack.at(-1);stack.at(-1).children.push(e);if(at.id)byId[at.id]=e;if(!voidTag&&!/\/\s*$/.test(rest))stack.push(e)}
const body=byId.hud?root.children[0]:root;
const document={createElement:t=>el(t),getElementById:id=>byId[id]||null,querySelectorAll:sel=>{const m=/^\[data-([\w-]+)\]$/.exec(sel);if(m){const k=m[1].replace(/-(\w)/g,(x,c)=>c.toUpperCase());return all.filter(e=>e.dataset[k]!==undefined)}return all.filter(e=>e.tagName==sel)},
 body:el('body'),documentElement:el('html'),title:'',hidden:false,addEventListener(){},fullscreenElement:null};
document.body.prepend=()=>{};
const ls=new Map(Object.entries(storage)),localStorage=new Proxy({},{get:(t,p)=>{st.ls.get++;return ls.get(p)},set:(t,p,v)=>{st.ls.set++;ls.set(p,String(v));return true}});
class AC_{constructor(){this.state='suspended';this.currentTime=0;this.destination={}}createGain(){return{gain:{value:0},connect(n){return n}}}createBufferSource(){return{playbackRate:{value:1},connect(n){return n},start(){}}}
 createOscillator(){return{frequency:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(n){return n},start(){},stop(){}}}decodeAudioData(b,ok){setTimeout(()=>ok({}),0)}resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended'}}
const raf=[];
const win={AudioContext:AC_};
class P2D{moveTo(){st.ctx.pathPt=(st.ctx.pathPt||0)+1}lineTo(){st.ctx.pathPt=(st.ctx.pathPt||0)+1}closePath(){}}
const fetchMock=async u=>{st.fetched.push(u);return{ok:true,arrayBuffer:async()=>new ArrayBuffer(10)}},navigator={language:'en-US'},matchMedia=()=>({matches:false});
const t0=performance.now();let evalIn,G=globalThis;
if(!separate){
  // One function body with the browser globals as parameters. (A vm context makes every Math.* lookup go through the sandbox interceptor, which distorts timings 5-10x.)
  const names=['THREE','document','localStorage','navigator','innerWidth','innerHeight','devicePixelRatio','matchMedia','screen','Path2D','fetch','requestAnimationFrame','window'];
  evalIn=new Function(...names,SCRIPTS.map(source).join('\n')+'\n;return c=>eval(c)')(THREE,document,localStorage,navigator,width,height,2,matchMedia,{},P2D,fetchMock,f=>raf.push(f),win);
}else{
  // Each file as its own classic script in one context, the way the browser loads them: a function declared in a later file is NOT visible to top-level code in an earlier one.
  const sandbox={THREE,document,localStorage,navigator,innerWidth:width,innerHeight:height,devicePixelRatio:2,matchMedia,screen:{},Path2D:P2D,fetch:fetchMock,requestAnimationFrame:f=>raf.push(f),
    performance,console,setTimeout,clearTimeout,AudioContext:AC_};sandbox.window=sandbox;G=sandbox;vm.createContext(sandbox);
  for(const f of SCRIPTS)vm.runInContext(source(f),sandbox,{filename:f});
  evalIn=c=>vm.runInContext(c,sandbox);
}
const bootMs=performance.now()-t0;
const ctx=win;
let now=1000;
const frame=ms=>{const q=raf.splice(0);now+=ms;for(const f of q)f(now)};
const eval_=c=>evalIn(c);
const key=(code,down)=>G[down?'onkeydown':'onkeyup']({code,key:code.replace('Key','').toLowerCase(),repeat:false});
const tick=()=>new Promise(r=>setImmediate(r));
return{ctx,win,st,byId,document,all,frame,eval:eval_,key,tick,bootMs,raf,THREE,
 census(){const calls=st.last.calls,t=st.last.tris;const reach=new Set,mats=new Set,geos=new Set;eval_('S').traverse(o=>{if(o.geometry){reach.add(o);geos.add(o.geometry)}if(o.material)mats.add(o.material)});
  return{drawCalls:calls,triangles:Math.round(t),sceneMeshes:reach.size,uniqueGeometries:geos.size,uniqueMaterials:mats.size}},
 leaks(){const live=new Set,liveG=new Set,liveI=new Set;eval_('S').traverse(o=>{if(o.material)live.add(o.material);if(o.geometry)liveG.add(o.geometry);if(o.isInstancedMesh)liveI.add(o)});
  return{materialsNeverDisposed:[...st.mats].filter(m=>!live.has(m)&&!st.disposedMat.has(m)).length,geometriesNeverDisposed:[...st.geos].filter(g=>!liveG.has(g)&&!st.disposedGeo.has(g)).length,instancedNeverDisposed:[...st.inst].filter(i=>!liveI.has(i)&&!st.instDisposed.has(i)).length}}}}
// The drawn terrain of the track that is built now, as a function: meshY(x,z) is the height of the terrain triangle under (x,z) (NaN if none),
// found by hashing the triangles into 5 m squares. For checking that the ground stays under the road ribbons, which sit only centimetres above the true ground.
function terrainProbe(e){const geos=[];e.eval('world').traverse(o=>{if(o.geometry&&!o.isInstancedMesh&&o.geometry.attributes.position)geos.push(o)});
 geos.sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count);
 const T=geos[0].geometry,pa=T.attributes.position.array,ix=T.index.array||T.index,CS=5,hash=new Map(),key=(a,b)=>a*100003+b;
 for(let t=0;t<ix.length;t+=3){const v=[0,1,2].map(k=>ix[t+k]*3),xs=v.map(i=>pa[i]),zs=v.map(i=>pa[i+2]);
  for(let a=Math.floor(Math.min(...xs)/CS);a<=Math.floor(Math.max(...xs)/CS);a++)for(let b=Math.floor(Math.min(...zs)/CS);b<=Math.floor(Math.max(...zs)/CS);b++){const k=key(a,b);(hash.get(k)||hash.set(k,[]).get(k)).push(t)}}
 return{meshY:(x,z)=>{for(const t of hash.get(key(Math.floor(x/CS),Math.floor(z/CS)))||[]){const i=[0,1,2].map(k=>ix[t+k]*3),[ax,az,bx,bz,cx,cz]=[pa[i[0]],pa[i[0]+2],pa[i[1]],pa[i[1]+2],pa[i[2]],pa[i[2]+2]];
  const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz),l1=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,l2=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,l3=1-l1-l2;if(l1>=-1e-9&&l2>=-1e-9&&l3>=-1e-9)return l1*pa[i[0]+1]+l2*pa[i[1]+1]+l3*pa[i[2]+1]}return NaN}}}
module.exports={create,readGame,terrainProbe,ROOT,SCRIPTS};
