//~ 01-scene.js: the three.js globals, renderer, scene, camera and the mesh/material helpers.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
const TEX={side:'assets/textures/car-side.jpg',face:'assets/textures/car-face.jpg',fur:'assets/textures/car-fur.jpg'},T=THREE,$=i=>document.getElementById(i),V=(x,y,z)=>new T.Vector3(x,y,z);
window.loadStep?.(.1);const R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.prepend(R.domElement);
const S=new T.Scene,C=new T.PerspectiveCamera(65,1,1,900);
// Portrait is the default, so widen the vertical FOV there to keep about 50 degrees of horizontal view (65 is plenty in landscape)
let dirty=1; // a paused game redraws only when something changed (a resize, the racing line toggled)
const size=()=>{R.setSize(innerWidth,innerHeight);const a=C.aspect=innerWidth/innerHeight;C.fov=a<1?Math.min(100,Math.max(65,2*Math.atan(Math.tan(25*Math.PI/180)/a)*180/Math.PI)):65;C.updateProjectionMatrix();dirty=1};onresize=size;size();
S.background=new T.Color(0x9fd3f0);S.fog=new T.Fog(0xcfe6ee,120,520);
S.add(new T.HemisphereLight(0xffffff,0x88775f,1));
const lam=c=>new T.MeshLambertMaterial({color:c,flatShading:true});
let world;
function mesh(g,m,x=0,y=0,z=0,p=world||S){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}

