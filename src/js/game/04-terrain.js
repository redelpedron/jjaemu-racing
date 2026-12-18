//~ 04-terrain.js: terrain height (hills and the flat lake shore) and the "is this spot near the road" grid.
//~ Classic script: all of src/js/game/*.js share one scope and run in the order index.html lists them.
// terrain height: a few hills placed along the track, flattened around the lake (and back to full height 40 m further out)
let hills=[],pondC=[0,0],LAKE=38,mid=[0,0],RB=400,RAD=[],roadMat; // LAKE: radius of the lake, worked out per track in buildTrack
function H(x,z){let h=0;for(let i=0;i<hills.length;i++){const q=hills[i],dx=x-q[0],dz=z-q[1];h+=q[2]*Math.exp(-(dx*dx+dz*dz)/(q[3]*q[3]))}
const dx=x-pondC[0],dz=z-pondC[1],s=Math.max(0,Math.min(1,(Math.sqrt(dx*dx+dz*dz)-(LAKE+7))/40));return h*s*s*(3-2*s)}
// Which centreline samples sit in each 20 m square, so "is this spot within r (up to 20 m) of the road?" looks at 9 squares, not 1000 samples
const cellKey=(a,b)=>(a+512)*1024+b+512;
function indexRoad(){cells=new Map;P.forEach((p,i)=>{const k=cellKey(Math.floor(p.x/20),Math.floor(p.z/20));let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(i)})}
function roadNear(x,z,r){const cx=Math.floor(x/20),cz=Math.floor(z/20),r2=r*r;
for(let a=cx-1;a<=cx+1;a++)for(let b=cz-1;b<=cz+1;b++){const l=cells.get(cellKey(a,b));if(l)for(const i of l){const dx=P[i].x-x,dz=P[i].z-z;if(dx*dx+dz*dz<r2)return true}}return false}
