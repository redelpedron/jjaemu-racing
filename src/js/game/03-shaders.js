//~ 03-shaders.js: shared shader uniforms, the shader material helper, the sky and the tree materials.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
const U={value:0},FC={value:new T.Color(0xcfe6ee)},FN={value:new T.Vector2(150,750)},CL={value:0},W_='vec4 p=modelMatrix*vec4(position,1.);n=vec3(0,1,0);h=0.;';
function sh(vs,fs,c){return new T.ShaderMaterial({side:2,uniforms:{t:U,fc:FC,fn:FN,cl:CL,c:{value:new T.Color(c)}},
vertexShader:'uniform float t;varying vec3 w,n;varying float d,h;void main(){'+vs+'vec4 mv=viewMatrix*p;d=-mv.z;w=p.xyz;gl_Position=projectionMatrix*mv;}',
fragmentShader:'uniform float t,cl;uniform vec3 c,fc;uniform vec2 fn;varying vec3 w,n;varying float d,h;void main(){'+fs+'col=mix(col,fc,smoothstep(fn.x,fn.y,d));gl_FragColor=vec4(col,1.);}'})}
const sky=mesh(new T.SphereGeometry(700,24,12),sh(W_+'n=position;','vec3 u=normalize(n);vec3 col=mix(vec3(.81,.9,.93),vec3(.33,.62,.9),smoothstep(0.,.5,u.y));col=mix(col,fc,cl);float s=max(dot(u,normalize(vec3(.3,.25,.9))),0.);col+=vec3(1.,.85,.6)*(pow(s,600.)+pow(s,20.)*.35)*(1.-cl);gl_FragColor=vec4(col,1.);return;',0));
sky.material.depthTest=sky.material.depthWrite=false;sky.renderOrder=-1;

const trunk=lam(0x7a4b2b),leaf=[0xffb7ce,0xffd3e0,0x3f8a54].map(c=>sh('vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);n=normal;h=position.y;p.x+=sin(t*1.6+p.x*.3+p.z*.2)*.06*(h+2.8);p.y+=sin(t*3.+p.z+position.x*2.)*.08;','float l=max(dot(normalize(n),normalize(vec3(.5,.8,.3))),0.);vec3 col=c*(.62+.45*l+.06*h);col+=step(.92,fract(sin(dot(floor(w*3.),vec3(12.9,78.2,37.7)))*43758.5))*.18*(1.-smoothstep(20.,80.,d));',c)),tg=new T.CylinderGeometry(.4,.6,4,5),bg=new T.IcosahedronGeometry(2.8,0),KEEP=new Set([trunk,...leaf]); // KEEP: materials shared by every track, not disposed with one
