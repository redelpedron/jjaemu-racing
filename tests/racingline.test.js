// The racing line (src/js/racingline.js): its limits, its braking envelope, and whether the real physics can drive it at the speeds it shows.
const {create}=require('./harness');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const e=create();for(let i=0;i<4;i++){await e.tick();e.frame(16)}
 // a pursuit bot that follows the line at KV times its safe speed and brakes to the speed limit; returns lap time, worst slip angle and widest lateral position
 e.eval(`globalThis.__lap=(kind,KV,wet)=>{const ln=buildLine(P),ds=L/N,Q=P.map((p,i)=>({x:p.x+ln.n[i][0]*ln.e[i],z:p.z+ln.n[i][1]*ln.e[i]}));
  const env={air:false,slope:0,side:0,vert:0,wet,temp:34-4*wet,wind:0,draft:0,surf:()=>({mu:1-.32*wet,drag:0,bump:0})},gf=Math.sqrt(1-.32*wet);
  const c=newCar(kind);c.tires.forEach(t=>t.t=85);c.x=Q[0].x;c.z=Q[0].z;c.yaw=Math.atan2(P[1].x-P[N-1].x,P[1].z-P[N-1].z);c.u=15;
  let g=0,prev=0,prog=0,T=0,beta=0,maxE=0,dt=1/240;
  for(let s=0;s<240*150;s++){let bd=1e9,base=g;for(let k=-30;k<=30;k++){const i=(base+k+N)%N,d=(P[i].x-c.x)**2+(P[i].z-c.z)**2;if(d<bd){bd=d;g=i}}
   prog+=((g-prev+N+N/2)%N)-N/2;prev=g;if(prog>=N-10)return{T,beta,maxE,done:true};
   const lat=(c.x-P[g].x)*ln.n[g][0]+(c.z-P[g].z)*ln.n[g][1];maxE=Math.max(maxE,Math.abs(lat));
   const ti=(g+Math.round((5+.3*c.u)/ds))%N,dx=Q[ti].x-c.x,dz=Q[ti].z-c.z,sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),al=Math.atan2(dx*cy-dz*sy,dx*sy+dz*cy),dl=Math.atan(2*2.8*Math.sin(al)/Math.hypot(dx,dz)),mx=Math.min(.5,2.8*20/Math.max(1,c.u*c.u)+.1),vt=Math.min(56,ln.v[g]*gf*KV);
   stepCar(c,{throttle:c.u<vt?1:0,brake:c.u>vt+1.5?1:0,steer:Math.max(-1,Math.min(1,dl/mx)),drift:0,boost:0},env,dt);T+=dt;beta=Math.max(beta,Math.abs(Math.atan2(c.v,Math.max(c.u,4))))}
  return{T,beta,maxE,done:false}}`);
 for(const m of[0,1,2]){e.eval(`buildTrack(${m})`);console.log(`\n=== track ${m}`);
  const s=e.eval(`(()=>{const ln=buildLine(P);let maxE=0,maxStep=0,vmin=1e9,vmax=0,bad=0;for(let i=0;i<N;i++){maxE=Math.max(maxE,Math.abs(ln.e[i]));maxStep=Math.max(maxStep,Math.abs(ln.e[(i+1)%N]-ln.e[i]));vmin=Math.min(vmin,ln.v[i]);vmax=Math.max(vmax,ln.v[i]);if(!Number.isFinite(ln.v[i])||ln.v[i]<=0)bad++;
    const j=(i+1)%N,qx=P[i].x+ln.n[i][0]*ln.e[i],qz=P[i].z+ln.n[i][1]*ln.e[i],rx=P[j].x+ln.n[j][0]*ln.e[j],rz=P[j].z+ln.n[j][1]*ln.e[j];if(ln.v[i]>Math.sqrt(ln.v[j]**2+2*LINE.BRK*Math.hypot(rx-qx,rz-qz))+1e-6)bad++}
   return{maxE,maxStep,vmin,vmax,bad,WM:LINE.WM,SLOPE:LINE.SLOPE,VMAX:LINE.VMAX}})()`);
  ok(s.maxE<=s.WM+1e-9,`the line stays within ${s.WM} m of the centre (max ${s.maxE.toFixed(2)} m), clear of the rails`);ok(s.maxStep<=s.SLOPE+1e-9,`it never moves sideways faster than ${s.SLOPE} m per sample (max ${s.maxStep.toFixed(2)})`);
  ok(s.bad==0&&s.vmax<=s.VMAX&&s.vmin>5,`every safe speed is finite, in range (${(s.vmin*3.6).toFixed(0)} to ${Math.min(56,s.vmax)*3.6|0} km/h) and respects the braking envelope`);
  for(const kind of[0,1,2]){const a=e.eval(`__lap(${kind},1,0)`),b=e.eval(`__lap(${kind},1.1,0)`);(globalThis.__cmp??=[]).push([a.beta,b.beta]);
   ok(a.done&&a.beta<.2&&a.maxE<14.5,`car ${kind} at 100% of the line's speed: lap in ${a.T.toFixed(1)} s, worst slip ${(a.beta*57.3).toFixed(0)} deg, stays within ${a.maxE.toFixed(1)} m of the centre`);
   ok(b.done&&b.beta<.6,`car ${kind} at 110%: still finishes, worst slip ${(b.beta*57.3).toFixed(0)} deg (vs ${(a.beta*57.3).toFixed(0)} at 100%)`)}
  const w=e.eval('__lap(0,1,1)');ok(w.done&&w.beta<.2,`wet road at 100% of the (wet-scaled) speed: lap in ${w.T.toFixed(1)} s, worst slip ${(w.beta*57.3).toFixed(0)} deg`)}
  // 10% over the line's speed means more sliding in most track/car combinations (not all: one peaks in a hairpin transient that speed doesn't change)
 const more=globalThis.__cmp.filter(([a,b])=>b>a).length,avg=i=>globalThis.__cmp.reduce((s,x)=>s+x[i],0)/globalThis.__cmp.length;
 ok(more>=8&&avg(1)>1.5*avg(0),`at 110% of the line's speed the car slides more in ${more} of ${globalThis.__cmp.length} track and car combinations (average ${(avg(0)*57.3).toFixed(0)} deg at 100%, ${(avg(1)*57.3).toFixed(0)} deg at 110%): the red threshold sits near the real limit`);
})().catch(x=>{console.error('FAILURE',x.stack||x);process.exit(1)});
