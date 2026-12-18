//~ 15-weather.js: weather: sky, fog, rain and road wetness.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
const hemi=S.children.find(o=>o.isHemisphereLight),CLEAR=new T.Color(0xcfe6ee),GREY=new T.Color(0x8b979f),DRY=new T.Color(0x5d5a63),WET=new T.Color(0x302f38);
const drops=new Float32Array(700*6),rainG=new T.BufferGeometry;rainG.setAttribute('position',new T.BufferAttribute(drops,3));
const rainM=new T.LineBasicMaterial({color:0xdde8f5,transparent:true}),rain=new T.LineSegments(rainG,rainM);rain.frustumCulled=false;S.add(rain);
const seeds=Array.from({length:700},()=>[Math.random()*60-30,Math.random()*25,Math.random()*60-30]);
function weatherFx(dt){const c=met.cloud;FC.value.copy(CLEAR).lerp(GREY,c);S.fog.color.copy(FC.value);CL.value=c*.85;
S.fog.far=FN.value.y=750-330*met.rain;S.fog.near=FN.value.x=150-70*met.rain;hemi.intensity=1-.3*c;roadMat.color.copy(DRY).lerp(WET,met.wet);
rain.visible=met.rain>.05;rainM.opacity=met.rain*.7;if(!rain.visible)return;
for(let i=0;i<700;i++){const s=seeds[i];s[1]=(s[1]-35*dt+25)%25;const x=C.position.x+s[0],y=C.position.y-10+s[1],z=C.position.z+s[2],o=i*6; // written straight into the buffer: no array per drop per frame
drops[o]=x;drops[o+1]=y;drops[o+2]=z;drops[o+3]=x+met.wind*.02;drops[o+4]=y+.9;drops[o+5]=z}rainG.attributes.position.needsUpdate=true}
