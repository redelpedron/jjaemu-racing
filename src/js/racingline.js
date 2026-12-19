// Racing line for the pause-menu helper. Pure maths (no three.js, no DOM), so it also runs in Node.
// buildLine(P[,o]): P is the closed centreline as samples {x,z}; with o.open it is a point-to-point road instead, where the ends do not join. Returns, per sample:
//   e  sideways offset of the line from the centreline in m (sign matches the normal (t.z,-t.x) that the game uses)
//   n  that unit normal [x,z]
//   v  fastest safe speed there in m/s, already counting the braking distance before every corner
const LINE={
  WM:11.5, // the line stays this far from the centreline (road half-width is 15), so the car keeps full grip and clears the rails
  RMIN:8,  // the line never turns tighter than this radius; in a hairpin it swings wide instead (the car's steering lock is good for ~5 m)
  LAT:17,  // cornering limit in m/s^2: ~90% of what physics.js manages in the dry (18-20 measured at 40-50 m/s)
  BRK:14,  // comfortable braking in m/s^2: ~70% of the ~20 physics.js manages, so the red zone starts early enough to react
  VMAX:75, // "no limit" on straights; above the 56 m/s top speed so full speed is never flagged
  LEVELS:[[50,[4,2,1]],[25,[2,1,.5]],[10,[1,.5,.25]]], // [control point spacing in samples, nudge sizes in m], coarse to fine
  SWEEPS:4,   // passes over the control points at each nudge size
  SLOPE:.4};  // most the line may move sideways per sample, m (about 15 degrees)
function buildLine(P,o=LINE){
const N=P.length,n=[],px=new Float64Array(N),pz=new Float64Array(N),nx=new Float64Array(N),nz=new Float64Array(N),
e=new Float64Array(N),lo=new Float64Array(N),hi=new Float64Array(N),qx=new Float64Array(N),qz=new Float64Array(N),
at=o.open?i=>Math.max(0,Math.min(N-1,i)):i=>(i%N+N)%N; // round the loop, or stuck at the ends of an open road (the neighbour past an end is the end itself)
for(let i=0;i<N;i++){px[i]=P[i].x;pz[i]=P[i].z}
for(let i=0;i<N;i++){const a=at(i-1),b=at(i+1),l=Math.hypot(px[b]-px[a],pz[b]-pz[a])||1;nx[i]=(pz[b]-pz[a])/l;nz[i]=-(px[b]-px[a])/l;n.push([nx[i],nz[i]])}
const rad=(ax,az,bx,bz,cx,cz)=>{const A=Math.hypot(bx-ax,bz-az),B=Math.hypot(cx-bx,cz-bz),C=Math.hypot(cx-ax,cz-az),ar=Math.abs((bx-ax)*(cz-az)-(bz-az)*(cx-ax));return ar<1e-6?1e5:A*B*C/(2*ar)};
// 1. How far each way the line may go. Normally +-WM. Where the centreline itself bends tighter than RMIN (the hairpins) the line
// may not cut toward the inside past radius RMIN, and is pushed to the outside of the bend if it must be to reach it.
for(let i=0;i<N;i++){const a=at(i-3),c=at(i+3),R=rad(px[a],pz[a],px[i],pz[i],px[c],pz[c]),
inside=((px[c]-px[i])-(px[i]-px[a]))*nx[i]+((pz[c]-pz[i])-(pz[i]-pz[a]))*nz[i]>0?1:-1, // which side the bend turns toward
lim=Math.min(o.WM,R-o.RMIN);lo[i]=inside>0?-o.WM:-lim;hi[i]=inside>0?lim:o.WM}
// ...but let those limits change gradually, so the line is never asked to swing sideways faster than the car can follow
const ease=(a,s)=>{for(let k=0;k<2*N;k++){const i=at(k),j=at(k+1);a[j]=Math.min(a[j],a[i]+s);} for(let k=2*N;k>0;k--){const i=at(k),j=at(k-1);a[j]=Math.min(a[j],a[i]+s)}};
const nlo=lo.map(x=>-x);ease(hi,o.SLOPE);ease(nlo,o.SLOPE);for(let i=0;i<N;i++)lo[i]=-nlo[i];
// 2. Optimise the line against the lap-time estimate itself. It is a smooth curve through control points every M samples; each point is
// nudged sideways in turn and the nudge kept if the time estimate (distance / corner speed from the radius) drops. Starting from the
// centreline, coarse points first (so a whole bend can shift together) and finer ones after, this finds the usual out-in-out shape:
// the widest arcs the road allows. (A single point alone can't improve a smooth curve, which is why a one-level version stays put.)
let M=o.LEVELS[0][0],C=Math.ceil(N/M),c=new Float64Array(C);const cr=(p0,p1,p2,p3,u)=>p1+.5*u*(p2-p0+u*(2*p0-5*p1+4*p2-p3+u*(3*(p1-p2)+p3-p0)));
const ds0=Math.hypot(px[1]-px[0],pz[1]-pz[0]),win=4*Math.max(...o.LEVELS.map(l=>l[0]))+13,wx=new Float64Array(win),wz=new Float64Array(win);
const cc=k=>c[o.open?Math.max(0,Math.min(C-1,k)):(k%C+C)%C],
lineAt=i=>{i=at(i);const f=i/M,j=Math.floor(f),u=f-j,x=cr(cc(j-1),cc(j),cc(j+1),cc(j+2),u);return Math.max(lo[i],Math.min(hi[i],x))};
// Estimated time over the stretch control point j can move, plus the curvature stencil around it. This is the hot loop (thousands of
// calls), so it works on preallocated arrays with plain sqrt instead of allocating points and calling Math.hypot.
const cost=j=>{const s0=j*M-2*M-6,len=4*M+13;
  for(let k=0;k<len;k++){const i=at(s0+k),x=lineAt(i);wx[k]=px[i]+nx[i]*x;wz[k]=pz[i]+nz[i]*x}
  let T=0;for(let k=5;k<len-5;k++){const abx=wx[k]-wx[k-5],abz=wz[k]-wz[k-5],bcx=wx[k+5]-wx[k],bcz=wz[k+5]-wz[k],acx=wx[k+5]-wx[k-5],acz=wz[k+5]-wz[k-5],
    ar=Math.abs(abx*acz-abz*acx),R=ar<1e-6?1e5:Math.sqrt((abx*abx+abz*abz)*(bcx*bcx+bcz*bcz)*(acx*acx+acz*acz))/(2*ar);
    T+=ds0/Math.min(56,Math.sqrt(o.LAT*R))}
  return T};
for(let j=0;j<C;j++)c[j]=Math.max(lo[j*M%N],Math.min(hi[j*M%N],0));
for(const[m,steps]of o.LEVELS){ // each level resamples the previous result onto its own, finer control points
  const prev=Float64Array.from({length:N},(_,i)=>lineAt(i));M=m;C=Math.ceil(N/M);c=new Float64Array(C);for(let j=0;j<C;j++)c[j]=prev[j*M%N];
  for(const step of steps)for(let sweep=0;sweep<o.SWEEPS;sweep++){let moved=false;
    for(let j=0;j<C;j++){const i=j*M%N;let best=cost(j); // the cost of the current state, kept up to date instead of recomputed before every trial
      for(const d of[step,-step]){const old=c[j];c[j]=Math.max(lo[i],Math.min(hi[i],old+d));if(c[j]===old)continue;
        const t=cost(j);if(t<best){best=t;moved=true}else c[j]=old}}
    if(!moved)break}} // a sweep that changes nothing means the next one wouldn't either
// the finished line, with its sideways slope capped
for(let i=0;i<N;i++)e[i]=lineAt(i);
for(let k=0;k<2*N;k++){const i=at(k),j=at(k+1);e[j]=Math.max(e[i]-o.SLOPE,Math.min(e[i]+o.SLOPE,e[j]))}
for(let k=2*N;k>0;k--){const i=at(k),j=at(k-1);e[j]=Math.max(e[i]-o.SLOPE,Math.min(e[i]+o.SLOPE,e[j]))}
for(let i=0;i<N;i++){e[i]=Math.max(lo[i],Math.min(hi[i],e[i]));qx[i]=px[i]+nx[i]*e[i];qz[i]=pz[i]+nz[i]*e[i]}
// 3. Corner speed from the line's own radius, held over the neighbouring samples
const R=new Float64Array(N),v=new Float64Array(N);
for(let i=0;i<N;i++){const a=at(i-5),c=at(i+5);R[i]=rad(qx[a],qz[a],qx[i],qz[i],qx[c],qz[c])}
for(let i=0;i<N;i++){let r=1e5;for(let k=-3;k<=3;k++)r=Math.min(r,R[at(i+k)]);v[i]=Math.min(o.VMAX,Math.sqrt(o.LAT*r))}
// 4. Braking: walking backwards from every corner, the safe speed before it is what you can still shed in the distance left.
// Two laps round so the walk wraps over the start line.
for(let i=2*N-1;i>=0;i--){const j=at(i),k=at(j+1);v[j]=Math.min(v[j],Math.sqrt(v[k]**2+2*o.BRK*Math.hypot(qx[k]-qx[j],qz[k]-qz[j])))}
return{e,n,v}}
