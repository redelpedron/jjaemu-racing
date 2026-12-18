//~ 07-car-model.js: the Jjaemu car model (body from the papercraft outline, shared wheel parts).
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
// Jjaemu car: side outline taken from the papercraft render (image pixels: x, top, bottom, half width)
const tex={},texReady=Promise.all(Object.keys(TEX).map(k=>new Promise(ok=>{tex[k]=new T.TextureLoader().load(TEX[k],ok,undefined,ok)})));
const ST=[[1060,178,212,.2],[1100,130,238,.65],[1170,72,258,.95],[1240,45,263,1.1],[1310,38,265,1.15],[1390,60,258,1.1],[1470,80,248,.95],[1515,125,235,.7]];
const RG=[[.75,0],[1,.35],[.82,.75],[.35,1],[-.35,1],[-.82,.75],[-1,.35],[-.75,0]];
// wheel parts shared by every car (geometry and material each)
const TIRE={g:new T.CylinderGeometry(.5,.5,.3,16),m:lam(0x111111)},HUB={g:new T.CylinderGeometry(.32,.32,.34,16),m:lam(0xeeeeee)},PLATE={g:new T.BoxGeometry(.36,.56,.1),m:lam(0x999999)};
function cat(tint){const car=new T.Group,body=new T.Group;body.position.y=.8;car.add(body);const G=[[],[],[]],UV=[[],[],[]];
const pt=(i,j)=>{const[x,t,b,w]=ST[i],[s,f]=RG[j];return{p:[s*w,(265-b+(b-t)*f)/100+.45,(1290-x)/100],side:[(Math.min(1512,Math.max(1068,x))-1055)/470,1-(b-8+(t-b+16)*f-35)/235]}};
const add=(m,v,uv)=>v.forEach((q,n)=>{G[m].push(...q.p);UV[m].push(...uv[n])});
for(let i=0;i<7;i++)for(let j=0;j<8;j++){const q=[pt(i,j),pt(i+1,j),pt(i+1,(j+1)%8),pt(i,(j+1)%8)],roof=j==3||j==7,uv=roof?[[0,i/3],[0,(i+1)/3],[1,(i+1)/3],[1,i/3]]:q.map(a=>a.side);
for(const t of[[0,1,2],[0,2,3]])add(roof?2:0,t.map(n=>q[n]),t.map(n=>uv[n]))}
for(const[i,m]of[[0,1],[7,2]]){const r=RG.map((_,j)=>pt(i,j)),uv=a=>[.5+a.p[0]/(ST[i][3]*2.2),(a.p[1]-.45-(265-ST[i][2])/100)/((ST[i][2]-ST[i][1])/100)];
for(let j=1;j<7;j++){const t=[r[0],r[j],r[j+1]];add(m,t,t.map(uv))}}
['side','face','fur'].forEach((k,m)=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(G[m],3));g.setAttribute('uv',new T.Float32BufferAttribute(UV[m],2));
mesh(g,new T.MeshBasicMaterial({map:tex[k],color:tint,side:2}),0,-.8,0,body)});
const wheels=[];for(const z of[1.3,-1.5])for(const x of[1,-1]){const pivot=new T.Group,spin=new T.Group;pivot.position.set(x,.5,z);car.add(pivot);pivot.add(spin);
const w=mesh(TIRE.g,TIRE.m,0,0,0,spin);w.rotation.z=Math.PI/2;mesh(HUB.g,HUB.m,0,0,0,w);mesh(PLATE.g,PLATE.m,0,0,0,spin);wheels.push({pivot,spin})}
car.rotation.order='YXZ';car.body=body;car.wheels=wheels;
S.add(car);return car}

