//~ 05-trackside.js: rails, skid marks and the racing-line ribbon (all built with the track).
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
// Rails and racing line. buildTrack builds both with the track.
let RL=W+1.7,RI=RL-.45; // rail centre and its inner face, metres from the centreline (the road is W wide each side); buildTrack redoes them for each track's W
let showLine=true,LM,LV,LK=0; // LM: the racing line (glass body and highlights in one mesh)
try{showLine=localStorage.jjaemuLine!=='0'}catch(e){} // the racing line is on unless switched off in the pause menu
// Cushioned rails on cat-ear posts along both road edges. Where the road bends tighter than the rail offset (the hairpins) the inner
// rail would fold back across the road, so a rail point is kept only if no part of the centreline is closer to it than RL.
function buildRails(){
const pos=[],col=[],ix=[],posts=[],cream=[1,.95,.86],ginger=[1,.6,.24],step=Math.max(1,Math.round(8*N/L)),RING=6;
for(const s of[-1,1]){const o=[];
for(let i=0;i<=N;i++){const j=wrapI(i),t=TG[j],nx=t.z*s,nz=-t.x*s,x=P[j].x+nx*RL,z=P[j].z+nz*RL;
const free=!roadNear(x,z,RL-.1);
o.push({x,z,nx,nz,y:H(x,z)+.8,free,yaw:Math.atan2(t.x,t.z)})}
// each stretch has its own ring of vertices, so the orange and cream stripes (3 m each) change colour sharply
for(let i=0;i<N;i++){const a=o[i],b=o[i+1];if(!a.free||!b.free)continue;
const c=(i*L/N/3|0)&1?cream:ginger,base=pos.length/3;
for(const q of[a,b])for(let k=0;k<RING;k++){const r=k/RING*6.2832,u=Math.cos(r)*.45,w=Math.sin(r)*.4;pos.push(q.x+q.nx*u,q.y+w,q.z+q.nz*u);col.push(...c)}
for(let k=0;k<RING;k++){const m=(k+1)%RING;ix.push(base+k,base+RING+k,base+m,base+m,base+RING+k,base+RING+m)}
if(i%step==0)posts.push([a.x,a.z,a.yaw,groundY(a.x,a.z)])}}
const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:2}));
// a post every ~8 m with two little cat ears on top, splayed along the rail
const ob=new T.Object3D,IP=new T.InstancedMesh(new T.CylinderGeometry(.28,.34,1.5,6),lam(0xfff1dc),posts.length),IE=new T.InstancedMesh(new T.ConeGeometry(.22,.5,3),lam(0xff993d),posts.length*2);
ob.rotation.order='YXZ';
posts.forEach(([x,z,yaw,h],i)=>{ob.rotation.set(0,yaw,0);ob.position.set(x,h+.75,z);ob.updateMatrix();IP.setMatrixAt(i,ob.matrix);
for(const k of[-1,1]){ob.rotation.set(k*.3,yaw,0);ob.position.set(x+Math.sin(yaw)*.22*k,h+1.72,z+Math.cos(yaw)*.22*k);ob.updateMatrix();IE.setMatrixAt(i*2+(k+1)/2,ob.matrix)}});
IP.frustumCulled=IE.frustumCulled=false;world.add(IP,IE)}
// Skid marks: dark quads laid on the road behind each rear wheel while the car slides sideways (a drift, a spin). They live in a ring buffer, so
// the oldest are simply overwritten (about 20 s of continuous sliding). They start from the previous quad's far corners, so a long skid is one unbroken ribbon.
const SKID_MAX=2400;let skidMesh,skidPos,skidAt=0,skidWheel=[null,null];
function buildSkids(){skidPos=new Float32Array(SKID_MAX*12);const ix=[];for(let s=0;s<SKID_MAX;s++){const b=4*s;ix.push(b,b+1,b+2,b+1,b+3,b+2)}
const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(skidPos,3));g.setIndex(ix);
skidMesh=mesh(g,new T.MeshBasicMaterial({color:0x0c0c10,transparent:true,opacity:.5,depthWrite:false,side:2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
skidMesh.frustumCulled=false;skidMesh.renderOrder=1;skidAt=0;skidWheel=[null,null]}
function clearSkids(){if(!skidMesh)return;skidPos.fill(0);const a=skidMesh.geometry.attributes.position;a.updateRange.count=-1;a.needsUpdate=true;skidAt=0;skidWheel=[null,null]}
function skidFx(){if(!skidMesh)return;
const slide=on&&count<=0&&y==0&&spd>9&&Math.abs(car.v)>.13*Math.max(car.u,4); // more than ~7.5 degrees sideways, on the ground
const sn=Math.sin(car.yaw),cs=Math.cos(car.yaw);let lo=1e9,hi=-1;
for(let w=0;w<2;w++){if(!slide){skidWheel[w]=null;continue}
const lx=w?-1:1,x=car.x+lx*cs-1.5*sn,z=car.z-lx*sn-1.5*cs,p=skidWheel[w];
if(!p||Math.hypot(x-p.x,z-p.z)>8){skidWheel[w]={x,z,c:null};continue} // a fresh skid (or the car was moved, by a respawn)
const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.12)continue;
const nx=-dz/d*.13,nz=dx/d*.13,c=p.c||[p.x+nx,p.z+nz,p.x-nx,p.z-nz],e=[x+nx,z+nz,x-nx,z-nz],s=skidAt++%SKID_MAX,o=s*12;
for(const[k,[qx,qz]]of[[0,[c[0],c[1]]],[1,[c[2],c[3]]],[2,[e[0],e[1]]],[3,[e[2],e[3]]]]){skidPos[o+k*3]=qx;skidPos[o+k*3+1]=H(qx,qz)+.16;skidPos[o+k*3+2]=qz}
skidWheel[w]={x,z,c:e};lo=Math.min(lo,s);hi=Math.max(hi,s)}
if(hi>=0){const a=skidMesh.geometry.attributes.position;a.updateRange.offset=lo*12;a.updateRange.count=(hi-lo+1)*12;a.needsUpdate=true}}
// The racing line: a ribbon along the path from racingline.js, drawn over a doubled copy of the lap so the visible stretch can run past
// the start line. Only a window just ahead of the car is drawn (setDrawRange); lineFx() colours it every frame.
const lineCache={}; // the solved line per track: it depends only on the track, so coming back to one costs nothing
function buildLineMesh(){const ln=lineCache[map]??=buildLine(P,{...LINE,WM:Math.min(LINE.WM,W-2.2),open:!!RUN}),v=[],ix=[],uv=[];LV=ln.v;LK=Math.ceil(280*N/L);
const R=RUN?N:2*N+1; // pairs of vertices: a run's line is the road once; a loop's is the lap twice, so the lit stretch can run on past the start line
for(let s=0;s<R;s++){const i=s%N,p=P[i],n=ln.n[i];for(const k of[-1.15,1.15]){const o=ln.e[i]+k,x=p.x+n[0]*o,z=p.z+n[1]*o;v.push(x,H(x,z)+.22,z);uv.push(k<0?0:1,s*L/N/14)}}
for(let s=0;s<R-1;s++){const a=2*s;ix.push(a,a+2,a+1,a+1,a+2,a+3)}
const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(v.length),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
LM=mesh(g,glassMat());LM.renderOrder=2;LM.frustumCulled=false;LM.visible=false}
// Body and highlights in one pass (they used to be two meshes: a second draw call, a second ribbon of overdraw and a second colour upload every frame).
// The shader outputs premultiplied colour: the body over the road (c*a, leaving 1-a of what is behind) plus the highlights added on top (cg*g), which with
// ONE, ONE_MINUS_SRC_ALPHA blending is exactly what the two passes produced. cg, the highlights' colour, is the body's made lighter by .28 per channel,
// worked out here rather than kept in a second colour buffer. The glint scrolls with the shared clock, so lineFx() has nothing to update for it.
function glassMat(){return new T.ShaderMaterial({uniforms:{t:U,fc:FC,fn:FN,body:{value:glass.body},gloss:{value:glass.gloss}},vertexColors:true,side:2,transparent:true,depthWrite:false,
blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
vertexShader:'varying vec3 vc;varying vec2 vu;varying float d;void main(){vc=color;vu=uv;vec4 mv=modelViewMatrix*vec4(position,1.);d=-mv.z;gl_Position=projectionMatrix*mv;}',
fragmentShader:'uniform float t;uniform vec3 fc;uniform vec2 fn;uniform sampler2D body,gloss;varying vec3 vc;varying vec2 vu;varying float d;void main(){'+
'float a=texture2D(body,vu).a,g=texture2D(gloss,vu+vec2(0.,t*.12)).a,f=smoothstep(fn.x,fn.y,d);'+
'gl_FragColor=vec4(mix(vc,fc,f)*a+mix(min(vc+.28,1.),fc,f)*g,a);}'})}
