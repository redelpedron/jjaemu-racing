// Simplified vehicle and weather simulation. No three.js or DOM, so it can run in Node.
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=(v,t,k)=>v+(t-v)*Math.min(1,k);
const G=9.81,WB=2.8,WR=.5,FINAL=6.18,RATIOS=[3.4,2.36,1.85,1.47,1.24],CGH=.45,ANTI=.25;
// share of drive torque front/rear, static front load, anti-roll bars front/rear, diff lock, downforce and drag areas
const SPECS=[
{m:1000,drive:[0,1],power:1,mu:2.1,front:.47,arb:[22e3,14e3],lsd:.6,cl:2,cd:.9},
{m:1150,drive:[.4,.6],power:1.08,mu:2.1,front:.53,arb:[24e3,12e3],lsd:.4,cl:1.7,cd:1},
{m:880,drive:[1,0],power:.85,mu:2.18,front:.58,arb:[14e3,22e3],lsd:.1,cl:1.6,cd:.78}];
const CURVE=[[1000,260],[3000,360],[5500,430],[7500,400],[8500,340],[9200,0]];
function torque(rpm){let i=1;while(i<CURVE.length-1&&rpm>CURVE[i][0])i++;const[a,x]=CURVE[i-1],[b,y]=CURVE[i];return x+(y-x)*clamp((rpm-a)/(b-a),0,1)}
// Aero map shaped after typical CFD / wind-tunnel trends (not a CFD run of this car):
// ground effect grows as the floor drops then stalls, yaw sheds downforce and adds drag, a wake reduces both
const floor=h=>h>-.07?clamp(1-h*3,.75,1.21):clamp(1.21+(h+.07)*5,.8,1.21);
function aero(s,air,hf,hr,yaw,draft){const q=.6*air*air,y=1-Math.min(.3,yaw*.9);
return{drag:q*s.cd*(1+yaw*.8)*(1-.35*draft),df:q*s.cl*.42*floor(hf)*y*(1-.3*draft),dr:q*s.cl*.58*floor(hr)*y*(1-.1*draft)}}

function newCar(k){return{s:SPECS[k],x:0,z:0,yaw:0,u:0,v:0,r:0,steer:0,gear:1,shift:0,rpm:1000,off:0,
heave:0,pitch:0,roll:0,vh:0,vp:0,vr:0,ax:0,ay:0,
tires:[0,1,2,3].map(()=>({t:55,w:0,a:0,load:2450,c:0,k:0,fy:0}))}}

// inp: throttle, brake, steer(-1..1), drift(-1..1), boost
// env: air (airborne), slope, side (uphill to the left), vert (ground vertical accel), wet, temp, wind, draft, surf(i)={mu,drag,bump}
function stepCar(c,inp,env,dt){const s=c.s,m=s.m,lf=WB*(1-s.front),lr=WB*s.front,T=c.tires;
const max=Math.min(.5,WB*20/Math.max(1,c.u*c.u)+.1);c.steer+=clamp(inp.steer*max-c.steer,-4*dt,4*dt);
const beta=Math.atan2(c.v,Math.max(c.u,4)),d=c.steer+(!inp.drift&&Math.abs(beta)>.1?clamp(beta*.6,-.2,.2):0);
// drivetrain: rpm follows the wheels, with a slipping clutch at launch; torque is cut while shifting
const wheel=c.u/WR*9.549,at=g=>wheel*RATIOS[g-1]*FINAL;
c.rpm=Math.max(inp.throttle?3500:1000,at(c.gear));c.shift-=dt;
if(c.rpm>7900&&c.gear<5){c.gear++;c.shift=.12}else if(c.gear>1&&at(c.gear-1)<6500){c.gear--;c.shift=.08}
const ratio=RATIOS[c.gear-1]*FINAL;
const drive=inp.throttle?(c.shift<=0&&c.rpm<8300?torque(c.rpm)*s.power*ratio*.9/WR:0):(c.u>1?-70*ratio/WR*.6:0);
const brake=inp.brake&&c.u>0?m*24:0;
const air=Math.max(0,c.u+env.wind),A=aero(s,air,c.heave+c.pitch*lf,c.heave-c.pitch*lr,Math.abs(beta),env.draft);
let FX=0,FY=0,MZ=0,sf=0,sp=0,sr=0,drag=A.drag+(c.u>.5?15*c.u:0),mu=0;
const comp=T.map((t,i)=>env.surf(i).bump-(c.heave+c.pitch*(i<2?lf:-lr)+c.roll*(i&1?-1:1)));
T.forEach((t,i)=>{const front=i<2,X=front?lf:-lr,Y=i&1?-1:1,S=env.surf(i),cp=comp[i],dc=clamp((cp-t.c)/dt,-2,2);t.c=cp;
// suspension: spring, separate bump/rebound damping, anti-roll bar, bump stops
const F=48e3*cp+(dc>0?3500:5500)*dc+s.arb[front?0:1]*(cp-comp[i^1])+(Math.abs(cp)>.1?2e5*(cp-Math.sign(cp)*.1):0);
const rest=m*G*(front?s.front:1-s.front)/2,
// anti-dive/squat and roll-centre share of the weight transfer goes through the links, the rest through the springs
link=ANTI*m*CGH*((front?-1:1)*c.ax/WB/2-Y*c.ay/2/2);
t.load=env.air?0:Math.max(0,rest+F+link);sf+=F;sp+=F*X;sr+=F*Y;
const camber=-.04-.6*cp-c.roll*Y;
const grip=s.mu*S.mu*(1-.07*(t.load/rest-1))*(.84+.16*Math.exp(-(((t.t-85)/40)**2)))*(1-.2*t.w**1.5)*(1-6*(camber+.025)**2);
const Fm=Math.max(0,grip*t.load),dl=front?d:0,cos=Math.cos(dl),sin=Math.sin(dl),uw=c.u-c.r*Y,vw=c.v+c.r*X,
ul=uw*cos+vw*sin,vl=-uw*sin+vw*cos;
// relaxation length: the carcass has to deflect before the side force builds
t.a=ease(t.a,Math.atan2(vl,Math.max(Math.abs(ul),4)),(Math.abs(c.u)+5)*dt/.5);
// limited-slip differential: a locked diff sends more torque to the loaded wheel
const pair=T[i^1].load+t.load||1,share=.5*(1-s.lsd)+s.lsd*t.load/pair;
let req=brake?-brake*(front?.3:.2):drive*s.drive[front?0:1]*share;
const Fx=clamp(req,-.92*Fm,.95*Fm);
t.k=Fm?req/(12*Fm)+Math.sign(req)*Math.max(0,Math.abs(req)/Fm-1)*.3:0;
const Fy=-Fm*Math.sin(1.4*Math.atan(10*t.a))*Math.sqrt(Math.max(0,1-.8*(Fm?Fx/Fm:0)**2));t.fy=Fy;
const bx=Fx*cos-Fy*sin,by=Fx*sin+Fy*cos;FX+=bx;FY+=by;MZ+=X*by-Y*bx;drag+=S.drag*c.u;mu+=grip/4;
// temperature and wear from sliding power; airflow and water cool the tyre
const P=env.air?0:.6*Math.abs(Fy*vl)*(Math.abs(c.u)>1?1:0)+.3*Math.abs(Fx*clamp(t.k,-.15,.15)*Math.max(c.u,3));
t.t+=(Math.min(8,P/3000)+.05*Math.abs(c.u)*t.load/rest-(.02+.0012*Math.abs(c.u)+.03*env.wet)*(t.t-env.temp))*dt;
t.w=Math.min(1,t.w+P*1e-7*dt*(1+Math.max(0,t.t-110)/30))});
// sprung body: heave, pitch (nose up +), roll (left side up +)
c.vh+=(sf-A.df-A.dr-m*env.vert)/m*dt;c.vp+=(sp+m*c.ax*CGH*(1-ANTI)-A.df*lf+A.dr*lr)/(m*lf*lr)*dt;c.vr+=(sr+m*c.ay*CGH*(1-ANTI))/(m*.56)*dt;
if(env.air){c.vh=-c.heave*8;c.vp=-c.pitch*8;c.vr=-c.roll*8}
c.heave=clamp(c.heave+c.vh*dt,-.14,.14);c.pitch=clamp(c.pitch+c.vp*dt,-.1,.1);c.roll=clamp(c.roll+c.vr*dt,-.14,.14);
const along=(FX-(c.u>0?drag:0))/m+(inp.boost?22:0),acc=along-(env.air?0:G*env.slope);
c.ax=ease(c.ax,along,dt*20);c.ay=ease(c.ay,FY/m,dt*20);
if(inp.drift&&!env.air){ // arcade drift: the path curves at a grip-limited rate with the nose tucked inside
const v=Math.max(0,Math.hypot(c.u,c.v)+acc*dt),w=inp.drift*Math.min(1.6,1.15*mu*G/Math.max(v,12)),
head=c.yaw+Math.atan2(c.v,c.u||1e-6)+w*dt;c.off=ease(c.off,inp.drift*.42,6*dt);
c.yaw=head+c.off;c.u=v*Math.cos(c.off);c.v=-v*Math.sin(c.off);c.r=w;c.ay=w*v}
else{c.off=Math.atan2(-c.v,Math.max(c.u,1));
const du=acc+c.v*c.r,dv=FY/m-(env.air?0:G*env.side)-c.u*c.r;c.u=Math.max(0,c.u+du*dt);c.v+=dv*dt;
if(c.u<1){const k=Math.max(0,1-8*dt);c.v*=k;c.r*=k}
const lim=mu*G/Math.max(c.u,6),ref=clamp(c.u*Math.tan(c.steer)/WB,-lim,lim);
// stability assist for on/off keyboard steering; in the air it lets you aim the landing
c.r+=env.air?(inp.steer*1.2-c.r)*5*dt:(MZ/(m*lf*lr)+(ref-c.r)*4)*dt;c.yaw+=c.r*dt}
c.x+=(Math.sin(c.yaw)*c.u+Math.cos(c.yaw)*c.v)*dt;c.z+=(Math.cos(c.yaw)*c.u-Math.sin(c.yaw)*c.v)*dt}

// Weather cycles sunny → cloudy → rain → cloudy; the road soaks and dries gradually
function newWeather(){return{phase:0,left:20+Math.random()*20,cloud:0,rain:0,wet:0,wind:0,temp:34,t:0}}
function stepWeather(w,dt){w.t+=dt;if((w.left-=dt)<0){w.phase=w.phase==0?1:w.phase==2?1:Math.random()<.65?2:0;w.left=25+Math.random()*30}
w.cloud=ease(w.cloud,[0,.6,1][w.phase],dt*.25);w.rain=ease(w.rain,w.phase==2?1:0,dt*.2);
w.wet=clamp(w.wet+(w.rain>.15?w.rain*.04:w.phase?-.012:-.025)*dt,0,1);
w.temp=34-13*w.cloud-4*w.wet;w.wind=Math.sin(w.t*.11)*(2+5*w.cloud)}
