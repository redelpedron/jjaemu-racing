//~ 13-ai.js: car-to-car collisions and the rivals' driving.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
// Racer collisions: every racer is a circle of radius R2/2 (the car is about 4.5 x 2.3, so this is a compromise).
// AI cars stay on rails: a bump changes their speed along the track (a.s) and sideways (a.lv), then they ease back to their lane (a.hx) and pace (a.v).
// The player keeps free steering: a bump changes spd along the heading and the rest becomes a sideways shove (kx,kz) that fades out.
const R2=3.4,BOUNCE=.6,LIM=13;
const lim=a=>{if(Math.abs(a.x)>LIM){a.x=Math.sign(a.x)*LIM;a.lv=0}};
function frame(a){const u=((a.d/L)%1+1)%1,p=path.getPointAt(u);a.t=path.getTangentAt(u);a.px=p.x+a.t.z*a.x;a.pz=p.z-a.t.x*a.x}
function bump(){const sy=Math.sin(car.yaw),cy=Math.cos(car.yaw);
const B=[{x:car.x,z:car.z,vx:sy*car.u+cy*car.v,vz:cy*car.u-sy*car.v,
push(dx,dz){car.x+=dx;car.z+=dz},
hit(dx,dz){car.u=Math.max(0,car.u+dx*sy+dz*cy);car.v+=dx*cy-dz*sy}},
...ai.map(a=>({x:a.px,z:a.pz,vx:a.t.x*a.s+a.t.z*a.lv,vz:a.t.z*a.s-a.t.x*a.lv,
push(dx,dz){a.d+=dx*a.t.x+dz*a.t.z;a.x+=dx*a.t.z-dz*a.t.x;lim(a)},
hit(dx,dz){a.s=Math.max(0,a.s+dx*a.t.x+dz*a.t.z);a.lv+=dx*a.t.z-dz*a.t.x}}))];
for(let i=0;i<4;i++)for(let k=i+1;k<4;k++){const a=B[i],b=B[k],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
if(!d||d>=R2){if(d>R2+.5)touching.delete(i*4+k);continue}
if(!touching.has(i*4+k)){touching.add(i*4+k);bumpMeow((a.x+b.x)/2,(a.z+b.z)/2)}
const nx=dx/d,nz=dz/d,ov=(R2-d)/2,vn=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;
a.push(-nx*ov,-nz*ov);b.push(nx*ov,nz*ov); // pull overlapping cars apart, half each
if(vn<0){const j=-(1+BOUNCE)*vn/2;a.hit(-nx*j,-nz*j);b.hit(nx*j,nz*j)}}} // equal masses: swap the closing speed, scaled by BOUNCE
// rivals brake for corners: speed limit from the curve radius ahead, lowered in the wet according to their drivetrain
function stepAI(dt,racing){
if(RUN)return; // a run is one car on the road
if(racing)ai.forEach(a=>{const at=((a.d/L%1+1)%1*N)|0;let v=a.v;
for(let k=0;k<70;k+=2)v=Math.min(v,Math.sqrt(a.lat*(1-a.wetLoss*met.wet)*(RAD[(at+k)%N]+6)+32*k*L/N));
a.s+=Math.max(-22*dt,Math.min(a.acc*dt,v-a.s));a.d+=a.s*dt;a.lv+=(a.hx-a.x)*6*dt;a.lv*=Math.exp(-4*dt);a.x+=a.lv*dt;lim(a)});
ai.forEach(frame);if(racing){bump();ai.forEach(frame)}
ai.forEach(a=>{const t=a.t;a.m.position.set(a.px,H(a.px,a.pz)+.1,a.pz);a.m.rotation.set(-Math.atan((H(a.px+t.x,a.pz+t.z)-H(a.px-t.x,a.pz-t.z))/2),Math.atan2(t.x,t.z),0)})}
