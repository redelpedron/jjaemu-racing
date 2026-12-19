//~ 06-build-track.js: buildTrack(): builds the terrain, mountains, lake, road, trees, grass and start grid for one track.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
function buildTrack(m){map=m;const M=MAPS[m];W=M.w||15;RL=W+1.7;RI=RL-.45;RUN=M.run?1:0;LAPS=RUN?1:3;const[px,pz]=pondC=M.pond||[1e9,1e9]; // no pond: no lake, and the pond is put out of reach of the terrain, trees and grass
if(world){world.traverse(o=>{o.geometry?.dispose();o.dispose?.();for(const m of[].concat(o.material||[]))if(!KEEP.has(m))m.dispose()});S.remove(world)} // materials and instanced buffers too, or every track switch leaks them
world=new T.Group;S.add(world);
path=curve(m);path.arcLengthDivisions=2000;P=path.getSpacedPoints(N).slice(0,N);L=path.getLength();mp=fit(P);road=trace(P,mp,RUN);TG=P.map((_,i)=>path.getTangentAt(i/N));if(RUN)for(const t of TG){const l=Math.hypot(t.x,t.z)||1;t.x/=l;t.z/=l;t.y=0} // the code steers by the flat direction of the road, uphill or down
indexRoad();
S0=RUN?Math.round((M.lead||0)*N/L):0;FIN=RUN?N-1-Math.round((M.tail||0)*N/L):N;
{const g=roadImg.getContext('2d');g.clearRect(0,0,240,240);g.strokeStyle='#fff';g.lineWidth=13;g.stroke(road);g.strokeStyle='#5d5a63';g.lineWidth=7;g.stroke(road)} // the minimap's road, drawn once per track
hills=(M.hills||[]).map(([u,k,r])=>[P[u*N|0].x,P[u*N|0].z,k,r]);
// as big as 72 m across the radius, but never closer to the road than the shore, a ring of sand and the rails need (44 m from the road's centre)
LAKE=M.pond?Math.max(20,Math.min(72,Math.min(...P.map(p=>Math.hypot(p.x-px,p.z-pz)))-44)):0;
const xs=P.map(p=>p.x),zs=P.map(p=>p.z);mid=[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2];
RB=Math.max(...P.map(p=>Math.hypot(p.x-mid[0],p.z-mid[1])))+100;
MT=RUN&&P.some(p=>p.y)?buildMountain():null; // a run with heights is a mountain road
RAD=P.map((p,i)=>{const a=P[(i+N-6)%N],c=P[(i+6)%N],A=p.distanceTo(c),B=a.distanceTo(c),D=a.distanceTo(p),ar=Math.abs((p.x-a.x)*(c.z-a.z)-(p.z-a.z)*(c.x-a.x));return ar<1e-6?1e5:A*B*D/(2*ar)});
const size=2*(RB+220),seg=Math.ceil(size/5),gg=new T.PlaneGeometry(size,size,seg,seg);gg.rotateX(-Math.PI/2);gg.translate(mid[0],0,mid[1]);
const gp=gg.attributes.position;for(let i=0;i<gp.count;i++)gp.setY(i,groundY(gp.getX(i),gp.getZ(i)));gg.computeVertexNormals();
// cut to a circle out to the mountain ring's outer foot: nothing beyond it can be seen, and the square's corners were over a third of the triangles
{const ti=gg.index.array,keep=[],lim=(RB+150)**2;for(let q=0;q<ti.length;q+=3){const a=ti[q],b=ti[q+1],c=ti[q+2],cx=(gp.getX(a)+gp.getX(b)+gp.getX(c))/3-mid[0],cz=(gp.getZ(a)+gp.getZ(b)+gp.getZ(c))/3-mid[1];if(cx*cx+cz*cz<=lim)keep.push(a,b,c)}gg.setIndex(keep)}
mesh(gg,sh(W_+'n=normal;','float a=sin(w.x*.11+sin(w.z*.07)*3.)*sin(w.z*.13+sin(w.x*.05)*2.);float g=fract(sin(dot(floor(w.xz*2.),vec2(12.99,78.23)))*43758.5);vec3 col=mix(c,c*vec3(1.25,1.15,.8),a*.5+.5)*(1.+(g-.5)*.14*(1.-smoothstep(20.,90.,d))+.06*sin(w.x*.3+w.z*.2-t*2.))*(1.+n.x*1.2+n.z*.8);',0x72ad4e));
// The mountain ring mixes four shapes, each one instanced mesh of a unit shape scaled per mountain (so the ring is six draw calls):
// snowy peaks, rounded rock domes, flat-topped mesas with a grassy top, and low green hills. Footprints stay within 75 m of each centre, which the terrain cut relies on.
const ring=RB+72,cones=Math.ceil(ring*6.283/105),KINDS=[0,2,1,3,0,1,3,2,0,3,1,0,3,1,2,0],dome=new T.SphereGeometry(75,10,5,0,Math.PI*2,0,Math.PI/2),
shapes=[[new T.ConeGeometry(75,1,6),0x6f8fa6,new T.ConeGeometry(75*.28,1,6),0xffffff],[dome,0x8196a8],[new T.CylinderGeometry(34,75,1,8),0xb89a78,new T.CylinderGeometry(34.6,34.6,1,8),0x7bbd62],[dome,0x6cab5a]],
peaks=[[],[],[],[]],mo=new T.Object3D;
for(let i=0;i<cones;i++){const a=i/cones*6.283,k=KINDS[i%16],h=[60+i*37%55,45+i*29%30,40+i*17%26,40+i*23%22][k],rs=k==1||k==3?.92+i*11%5*.02:1;
peaks[k].push([mid[0]+Math.cos(a)*ring,mid[1]+Math.sin(a)*ring,h,rs])}
shapes.forEach(([geo,col,topGeo,topCol],k)=>{const list=peaks[k];if(!list.length)return;const round=k==1||k==3,body=new T.InstancedMesh(geo,lam(col),list.length),top=topGeo&&new T.InstancedMesh(topGeo,lam(topCol),list.length);
list.forEach(([x,z,h,rs],n)=>{const by=MT?hillBase(x,z):0; // on a mountain road the ring stands on the hillside, not on sea level
mo.position.set(x,by+(round?0:h/2),z);mo.scale.set(rs,round?h/75:h,rs);mo.updateMatrix();body.setMatrixAt(n,mo.matrix); // domes are hemispheres standing on y=0, the rest are centred
if(top){mo.position.set(x,by+(k==0?h*.865:h+.1),z);mo.scale.set(rs,k==0?h*.28:1.4,rs);mo.updateMatrix();top.setMatrixAt(n,mo.matrix)}});
for(const m of[body,top])if(m){m.frustumCulled=false;world.add(m)}});

// the road: speckled asphalt that is a touch darker toward its edges and patchy along its length, red and white kerbs, white edge lines and a dashed centre line
kerbs();roadMat=ribbon(W,.1,0x5d5a63,8,[0],{tile:8,map:grain,shade:(i,lat)=>{const b=1.03-.07*lat*lat+.03*Math.sin(i*.043)*Math.sin(i*.017+lat*2);return[b,b,b]}});
ribbon(.18,.11,0xf4f4f4,1,[W-1.3,-(W-1.3)]);ribbon(.22,.13,0xffd166,1,[0],{skip:i=>i%6>1});
if(M.pond){mesh(new T.RingGeometry(LAKE-.5,LAKE+4,72),lam(0xe6d3a3),px,.02,pz).rotation.x=-Math.PI/2;
mesh(new T.CircleGeometry(LAKE,72),sh(W_+'p.y+=.03;h=length(position.xy)/'+LAKE.toFixed(1)+'.;','float r=sin(w.x*.45+t*1.7)+sin(w.z*.6-t*1.3)+sin((w.x+w.z)*.3+t)+sin(length(w.xz-vec2('+px.toFixed(1)+','+pz.toFixed(1)+'))*.9-t*2.5);float e=pow(1.-max(normalize(cameraPosition-w).y,0.),3.);vec3 col=mix(c,vec3(.75,.9,1.),e*.8+r*.05);col+=smoothstep(2.4,3.3,r)*.5;col=mix(col,vec3(1.),smoothstep(.93,.98,h+.012*r));',0x2f8fc4),px,.015,pz).rotation.x=-Math.PI/2}
// trees: a trunk mesh and one crown mesh per leaf colour, instanced (4 draw calls instead of 2 per tree)
const spots=[];for(let i=0,step=Math.round(N*10/L);i<N;i+=step)for(const s of[-1,1]){const p=P[i],t=TG[i],k=i/step|0,d=(W+6+i*7%11)*s,x=p.x+t.z*d,z=p.z-t.x*d;
if(roadNear(x,z,W+4)||Math.hypot(x-px,z-pz)<LAKE+7)continue;spots.push([x,z,(k+s+1)%3])}
const trunks=new T.InstancedMesh(tg,trunk,spots.length),crowns=leaf.map((m,c)=>new T.InstancedMesh(bg,m,spots.filter(q=>q[2]==c).length)),filled=[0,0,0],to=new T.Object3D;
spots.forEach(([x,z,c],n)=>{const h=groundY(x,z);to.position.set(x,h+2,z);to.updateMatrix();trunks.setMatrixAt(n,to.matrix);to.position.set(x,h+5,z);to.updateMatrix();crowns[c].setMatrixAt(filled[c]++,to.matrix)});
for(const m of[trunks,...crowns]){m.frustumCulled=false;world.add(m)}
const blade=new T.BufferGeometry;blade.setAttribute('position',new T.Float32BufferAttribute([-.14,0,0,.14,0,0,0,1,0],3));
const grass=new T.InstancedMesh(blade,sh('vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);n=vec3(0,1,0);h=position.y;float s=sin(t*2.2+p.x*.25+p.z*.2)*.35*h*h;p.x+=s;p.z+=s*.5;','vec3 col=mix(c*.7,c*1.6,h);',0x5f9e3c),10000),o=new T.Object3D;
let blades=0;for(let k=0;k<10000;k++){const i=Math.random()*N|0,t=TG[i],e=(W+1.6+Math.random()**2*22)*(Math.random()<.5?-1:1),x=P[i].x+t.z*e,z=P[i].z-t.x*e;
if(roadNear(x,z,W+1.4)||Math.hypot(x-px,z-pz)<LAKE+5)continue;o.position.set(x,groundY(x,z),z);o.rotation.y=Math.random()*6.3;o.scale.setScalar(.6+Math.random()*.9);o.updateMatrix();grass.setMatrixAt(blades++,o.matrix)}
grass.count=blades;grass.frustumCulled=false;world.add(grass);
const sq=W/6,box=new T.BoxGeometry(sq,.1,2),chk=[0xffffff,0x222222].map(c=>new T.InstancedMesh(box,lam(c),RUN?12:6)),nchk=[0,0],go=new T.Object3D;
if(RUN)for(const g of[S0,FIN]){const p=P[g],t=TG[g];go.rotation.y=Math.atan2(t.x,t.z);for(let i=-6;i<6;i++){go.position.set(p.x+t.z*(i*sq+sq/2),H(p.x,p.z)+.12,p.z-t.x*(i*sq+sq/2));go.updateMatrix();chk[i&1].setMatrixAt(nchk[i&1]++,go.matrix)}} // squares along the road's own sideways direction
else for(let i=-6;i<6;i++){go.position.set(P[0].x+i*sq+sq/2,.12,P[0].z);go.updateMatrix();chk[i&1].setMatrixAt(nchk[i&1]++,go.matrix)}
for(const m of chk){m.frustumCulled=false;world.add(m)}
buildRails();buildLineMesh();buildSkids()}
buildTrack(map);window.loadStep?.(.4);

