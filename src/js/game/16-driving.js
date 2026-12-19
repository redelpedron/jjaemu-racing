//~ 16-driving.js: the player's driving: nearest road sample, respawn, rail collisions, racing-line colouring, the physics step, the car's pose.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
function nearest(){let g=0,bd=1e9;P.forEach((q,i)=>{const d=(q.x-car.x)**2+(q.z-car.z)**2;if(d<bd){bd=d;g=i}});away=Math.sqrt(bd);return g}
function respawn(){const t=TG[idx];Object.assign(car,newCar(carKind),{x:P[idx].x,z:P[idx].z,yaw:Math.atan2(t.x,t.z),tires:car.tires});spd=drift=boost=charge=oob=0;yaw=car.yaw;
C.position.set(car.x-t.x*10,H(car.x,car.z)+6,car.z-t.z*10)}
// <rail>
// Rails: the road is everything within RI of the centreline, measured as a plain distance so it also holds round the hairpins, where the
// road folds over itself. A hit pushes the car back out, bounces it a little, scrapes off speed in proportion to how square the hit was
// and swings the nose along the rail. A drift and its charge are lost. A hit on a hairpin's inner side is fine too: the rail only exists
// where the offset line really is the edge of the road, so the two inner rails of a hairpin meet in a point (see buildRails).
// A hard hit (more than ~22 km/h straight into the rail) gets a meow, louder the harder it is. At most one a second, so grinding along a rail doesn't spam it.
let railMeowAt=-1e4,joltA=0,joltT=9; // jolt: the body's wobble after a hit (pose() plays it out: a quick rock that dies away in about half a second)
function railMeow(vo){const t=performance.now();if(t-railMeowAt<1000)return;railMeowAt=t;bumpMeow(car.x,car.z,Math.min(1,.4+vo/30))}
const HIT_REST=.35,HIT_FRIC=.25; // bounce, and speed scraped off per unit of impact (tuned so a 20 degree hit at 180 km/h dips to ~140 and recovers)
// The distance is to the centreline itself (the nearer of the two segments either side of sample g), not to sample g: road samples are
// ~2.7 m apart, so on a 9 m road the direction to the sample was up to 13 degrees off the rail's normal. That turned driving alongside
// a rail into a string of phantom impacts (a slice of the forward speed counted as speed into the rail) and threw the car sideways.
function railFoot(g){let bx=0,bz=0,bd=1e9;for(const j of[g-1,g+1]){if(RUN&&(j<0||j>=N))continue;const a=P[g],b=P[(j+N)%N],ex=b.x-a.x,ez=b.z-a.z,
k=Math.max(0,Math.min(1,((car.x-a.x)*ex+(car.z-a.z)*ez)/(ex*ex+ez*ez))),x=a.x+ex*k,z=a.z+ez*k,d=(car.x-x)**2+(car.z-z)**2;if(d<bd){bd=d;bx=x;bz=z}}
return[bx,bz]}
function rail(g,h){const[fx,fz]=railFoot(g),dx=car.x-fx,dz=car.z-fz,d=Math.hypot(dx,dz);if(d<RI-3)return;
const rx=dx/d,rz=dz/d,sn=Math.sin(car.yaw),cs=Math.cos(car.yaw),
pen=d+1.15*Math.abs(rx*cs-rz*sn)+2.2*Math.abs(rx*sn+rz*cs)-RI; // how far the body reaches past the rail's face, along the line to the rail
if(pen<=0)return;car.x-=rx*pen;car.z-=rz*pen;
const vx=sn*car.u+cs*car.v,vz=cs*car.u-sn*car.v,vo=vx*rx+vz*rz; // vo: speed into the rail
if(vo<=0)return;if(vo>6)railMeow(vo);
if(vo>1.5){const k=Math.min(.2,vo*.012)*(rx*cs-rz*sn<0?1:-1);if(joltT>.08||Math.abs(k)>Math.abs(joltA)){joltA=k;joltT=0}} // the body rocks away from the rail, harder for a harder hit
const tx=-rz,tz=rx;let vt=vx*tx+vz*tz;vt=Math.sign(vt)*Math.max(0,Math.abs(vt)-HIT_FRIC*(1+HIT_REST)*vo);
const wx=-HIT_REST*vo*rx+vt*tx,wz=-HIT_REST*vo*rz+vt*tz,f=sn*tx+cs*tz<0?-1:1;
let da=Math.atan2(f*tx,f*tz)-car.yaw;da-=Math.round(da/6.2832)*6.2832;car.yaw+=da*.8; // most of the way at once: a nose left pointing into the rail would make the car crab along it and scrub off speed
const s2=Math.sin(car.yaw),c2=Math.cos(car.yaw);car.u=Math.max(0,wx*s2+wz*c2);car.v=wx*c2-wz*s2;car.r*=Math.max(0,1-10*h);
if(vo>1)drift=charge=0}
// </rail>
// Racing line colour, redone every frame for the stretch just ahead. q is your speed against the line's safe speed there (which already
// includes the braking distance before each corner, so red starts where you need to start slowing): green up to 90%, amber at the limit,
// red from 110%. Checked against physics.js: at 100% the car holds the line with a few degrees of slip, at 110% it starts to slide.
// A wet road lowers every limit by the same grip ratio the physics uses.
const GC=[[.1,.78,.34],[1,.68,.06],[.95,.14,.16]]; // saturated: the body is translucent, so it blends toward the grey road and would wash out otherwise
function lineFx(){if(!LM)return;LM.visible=!!on&&showLine;if(!LM.visible)return; // the glint moves by itself in the shader (glassMat)
const g0=RUN?Math.max(0,Math.min(idx-4,N-2)):(idx+N-4)%N,kk=RUN?Math.min(LK,N-1-g0):LK,sg=Math.sqrt(1-.32*met.wet),a=LM.geometry.attributes.color;LM.geometry.setDrawRange(g0*6,kk*6); // kk: a run's window ends with the road
for(let k=0;k<=kk;k++){const t=clamp01((spd/(LV[RUN?g0+k:(g0+k)%N]*sg)-.9)/.2),j=t<.5?0:1,f=t<.5?t*2:t*2-1,o=(g0+k)*6;
for(let m=0;m<3;m++)a.array[o+m]=a.array[o+3+m]=GC[j][m]+(GC[j+1][m]-GC[j][m])*f}
a.updateRange.offset=g0*6;a.updateRange.count=(kk+1)*6;a.needsUpdate=true} // upload just the window that changed, not the whole lap's colours
function drive(dt){const g=nearest(),t=TG[g],nx=t.z,nz=-t.x,e=(car.x-P[g].x)*nx+(car.z-P[g].z)*nz,off=away>W+1;
const steer=(key.a?1:0)-(key.d?1:0),run=count<=0&&!oob;
if(key[' ']&&y==0&&run&&!drift){vy=11;hop=1;meow()}vy-=28*dt;y=Math.max(0,y+vy*dt);if(!y)vy=0;
if(run){driftStep(dt,steer,off);
let draft=0;const sn=Math.sin(car.yaw),cs=Math.cos(car.yaw);
for(const a of RUN?[]:ai){const dx=a.px-car.x,dz=a.pz-car.z,f=dx*sn+dz*cs,l=dx*cs-dz*sn;if(f>2&&f<28&&Math.abs(l)<3)draft=Math.max(draft,1-(f-2)/26)}
drafting=draft;
for(let n=Math.ceil(dt*240),i=0,h=dt/n;i<n;i++){const s=Math.sin(car.yaw),c=Math.cos(car.yaw),x=car.x,z=car.z,h0=H(x,z);
const vert=Math.max(-8,Math.min(8,(H(x+s*3,z+c*3)-2*h0+H(x-s*3,z-c*3))/9*car.u**2));
stepCar(car,{throttle:key.w,brake:key.s,steer,drift,boost:boost>0},{air:y>0,vert,wet:met.wet,temp:met.temp,wind:met.wind*c,draft,
slope:(H(x+s,z+c)-H(x-s,z-c))/2,side:(H(x+c,z-s)-H(x-c,z+s))/2,
surf:w=>{const X=w<2?1.3:-1.5,Y=w&1?-1:1,wx=s*X+c*Y,wz=c*X-s*Y,a=Math.abs(e+wx*nx+wz*nz);
return a<W-1?{mu:1-.32*met.wet,drag:0,bump:0}:a<W+1.2?{mu:.92-.45*met.wet,drag:0,bump:.02*Math.sin((x+z)*4+w)}:{mu:.6-.2*met.wet,drag:22,bump:.02*Math.sin(x*1.7+w)*Math.sin(z*2.3)}}},h);
const cap=Math.max(10,18-(away-W-1)*.6);if(off&&car.u>cap)car.u=Math.max(cap,car.u-45*h);
rail(g,h);car.u=Math.min(boost?64:Math.max(56,car.u-20*h),car.u)}
const dx=car.x-mid[0],dz=car.z-mid[1],d=Math.hypot(dx,dz);
if(d>RB){car.x=mid[0]+dx/d*RB;car.z=mid[1]+dz/d*RB;car.u=car.v=car.r=drift=boost=0;oob=5}}
spd=car.u;yaw=car.yaw;gear=car.gear;
if(away<=W+1){if(!RUN){if(idx>N*.8&&g<N*.2)lap++;if(idx<N*.2&&g>N*.8)lap--}idx=g}
if(lap>lapMax)lapDone()}
function pose(dt){const x=car.x,z=car.z,s=Math.sin(yaw),c=Math.cos(yaw);me.position.set(x,H(x,z)+.1+y,z);
me.rotation.set(-Math.atan((H(x+s,z+c)-H(x-s,z-c))/2),yaw,Math.atan((H(x+c,z-s)-H(x-c,z+s))/2));
joltT+=dt;const jk=joltT<.8?joltA*Math.exp(-7*joltT)*Math.cos(24*joltT):0;
me.body.position.y=.8+car.heave*1.5+Math.abs(jk)*.6;me.body.rotation.set(-car.pitch*2,0,car.roll*1.8+jk);
car.tires.forEach((t,i)=>{const w=me.wheels[i],side=i&1?-1:1,sq=1-Math.min(.18,t.load/30000);
w.pivot.position.set(side+Math.max(-.08,Math.min(.08,t.fy/8e4)),.5*sq,i<2?1.3:-1.5);w.pivot.scale.y=sq;
w.pivot.rotation.set(0,i<2?car.steer:0,side*(.04+.6*t.c+car.roll*side)*2);w.spin.rotation.x+=spd/.5*(1+Math.max(-1,Math.min(1,t.k)))*dt})}
