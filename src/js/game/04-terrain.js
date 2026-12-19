//~ 04-terrain.js: terrain height (hills and the flat lake shore) and the "is this spot near the road" grid.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
// terrain height: a few hills placed along the track, flattened around the lake (and back to full height 40 m further out)
let hills=[],pondC=[0,0],LAKE=38,mid=[0,0],RB=400,RAD=[],roadMat,MT=null; // LAKE: radius of the lake, worked out per track in buildTrack; MT: the hillside of a mountain road (see buildMountain), null on the loops
function H(x,z){let h=0;for(let i=0;i<hills.length;i++){const q=hills[i],dx=x-q[0],dz=z-q[1];h+=q[2]*Math.exp(-(dx*dx+dz*dz)/(q[3]*q[3]))}
if(MT)return mountainH(x,z,h);
const dx=x-pondC[0],dz=z-pondC[1],s=Math.max(0,Math.min(1,(Math.sqrt(dx*dx+dz*dz)-(LAKE+7))/40));return h*s*s*(3-2*s)}
// A mountain road (a run whose control points carry heights) is a level bench cut into a hillside. The hillside is a tilted plane through the road's heights
// plus a smoothed copy of how far the road sits above or below that plane (so it follows the road's overall fall, hairpin by hairpin, and relaxes back to the plane far
// away: no cliffs in the distance). Within BENCH m of the asphalt's edge the ground is the road's own height, level across; then it eases back to the hillside over CUT m.
// So the road ribbon, kerbs and rails all sit on level ground exactly at the road's height, and the hillside only shows beyond them. Needs roads at least
// 2*(W+BENCH+CUT) m apart wherever two stretches run side by side, or the benches would meet.
const BENCH=4,CUT=14,SIG=4,GS=20,HSIG=70,HK=2,DIP=.35,DIP0=9,DIP1=18; // SIG: smoothing of the road's profile along its length, m. GS, HSIG, HK: grid cell, reach (m) and damping of the smoothed copy
function buildMountain(){let n=0,sx=0,sz=0,sy=0,sxx=0,sxz=0,szz=0,sxy=0,szy=0;
for(const p of P){const x=p.x-mid[0],z=p.z-mid[1];n++;sx+=x;sz+=z;sy+=p.y;sxx+=x*x;sxz+=x*z;szz+=z*z;sxy+=x*p.y;szy+=z*p.y}
const det=(a,b,c,d,e,f,g,h,i)=>a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g),D=det(n,sx,sz,sx,sxx,sxz,sz,sxz,szz); // least-squares plane y = a + b x + c z (x, z from the middle of the map)
const a=det(sy,sx,sz,sxy,sxx,sxz,szy,sxz,szz)/D,b=det(n,sy,sz,sx,sxy,sxz,sz,szy,szz)/D,c=det(n,sx,sy,sx,sxx,sxy,sz,sxz,szy)/D;
const R0=RB+170,m=Math.ceil(2*R0/GS)+1,g=new Float32Array(m*m),x0=mid[0]-R0,z0=mid[1]-R0,res=P.map(p=>p.y-(a+b*(p.x-mid[0])+c*(p.z-mid[1]))),lim=(3.2*HSIG)**2;
for(let j=0;j<m;j++)for(let i=0;i<m;i++){const X=x0+i*GS,Z=z0+j*GS;let sw=0,sr=0;
 for(let k=0;k<P.length;k++){const dx=P[k].x-X,dz=P[k].z-Z,d2=dx*dx+dz*dz;if(d2<lim){const w=Math.exp(-d2/(2*HSIG*HSIG));sw+=w;sr+=w*res[k]}}
 g[j*m+i]=sr/(sw+HK)}
return{a,b,c,m,x0,z0,g}}
// The ground as drawn, groundY. The terrain is a grid of 5 m triangles, which cut across the corner where the level bench starts to rise, so beside the road the drawn
// ground could stand up to ~0.2 m above the true height and push through the kerbs and rails. So within DIP0 m of the road it is drawn DIP m lower,
// easing back to the true height by DIP1 m. Physics, the road ribbons and the car use H; the terrain mesh, trees, grass and rail posts use groundY.
function groundY(x,z){const h=H(x,z);return MT?h-MT.dip:h}
function hillBase(x,z){const p=MT,u=(x-p.x0)/GS,v=(z-p.z0)/GS,i=Math.floor(u),j=Math.floor(v);let r=0;
if(i>=0&&j>=0&&i<p.m-1&&j<p.m-1){const fu=u-i,fv=v-j,k=j*p.m+i,g=p.g;r=(g[k]*(1-fu)+g[k+1]*fu)*(1-fv)+(g[k+p.m]*(1-fu)+g[k+p.m+1]*fu)*fv}
return p.a+p.b*(x-mid[0])+p.c*(z-mid[1])+r}
const mS=new Float64Array(4096),mI=new Int32Array(4096);
function mountainH(x,z,h){const base=hillBase(x,z)+h,cx=Math.floor(x/20),cz=Math.floor(z/20);let dm=1e9,n=0;
for(let a=cx-2;a<=cx+2;a++)for(let b=cz-2;b<=cz+2;b++){const l=cells.get(cellKey(a,b));if(l)for(const i of l){const dx=P[i].x-x,dz=P[i].z-z,d2=dx*dx+dz*dz;if(n<4096){mS[n]=d2;mI[n++]=i}if(d2<dm)dm=d2}}
const edge=W+BENCH,d=Math.sqrt(dm);MT.dip=0;if(d>=edge+CUT)return base;
if(d<DIP1){const q=Math.max(0,(d-DIP0)/(DIP1-DIP0));MT.dip=DIP*(1-q*q*(3-2*q))}
let sw=0,sy=0;for(let k=0;k<n;k++){const w=Math.exp((dm-mS[k])/(2*SIG*SIG));if(w>3e-4){sw+=w;sy+=w*P[mI[k]].y}} // the road's height here: its heights nearby, weighted by closeness, so it is the same right across the road
const s=Math.max(0,Math.min(1,(d-edge)/CUT)),gm=1-s*s*(3-2*s);return base+(sy/sw-base)*gm}
// Which centreline samples sit in each 20 m square, so "is this spot within r (up to 20 m) of the road?" looks at 9 squares, not 1000 samples
const cellKey=(a,b)=>(a+512)*1024+b+512;
function indexRoad(){cells=new Map;P.forEach((p,i)=>{const k=cellKey(Math.floor(p.x/20),Math.floor(p.z/20));let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(i)})}
function roadNear(x,z,r){const cx=Math.floor(x/20),cz=Math.floor(z/20),r2=r*r;
for(let a=cx-1;a<=cx+1;a++)for(let b=cz-1;b<=cz+1;b++){const l=cells.get(cellKey(a,b));if(l)for(const i of l){const dx=P[i].x-x,dz=P[i].z-z;if(dx*dx+dz*dz<r2)return true}}return false}
