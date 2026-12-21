import * as T from 'three';

export type FloraShape = 'westKarst'|'westFault'|'westScree'|'westPine'|'westBough'|'westAgave'|'westGarrigue'|'westLavender';
const {sin,cos,PI}=Math;
const golden=PI*(3-Math.sqrt(5));
type Path=readonly [number,number,number,number][];

// All pigments are multiplied by the per-instance pigment in the city's
// normal and wet material passes. Keep silhouettes within the unit hull.
class Relief{
 private positions:number[]=[];
 private tints:number[]=[];
 private indices:number[]=[];
 private colour=new T.Color();
 point(x:number,y:number,z:number,light=1,tint=0xffffff){
  this.positions.push(x,y,z);
  this.colour.setHex(tint).multiplyScalar(light);
  this.tints.push(this.colour.r,this.colour.g,this.colour.b);
  return this.positions.length/3-1;
 }
 face(a:number,b:number,c:number){this.indices.push(a,b,c);}
 band(lower:number[],upper:number[]){
  for(let i=0;i<lower.length;i++){
   const j=(i+1)%lower.length;
   this.face(lower[i],upper[i],lower[j]);
   this.face(lower[j],upper[i],upper[j]);
  }
 }
 cap(ring:number[],center:number,top:boolean){
  for(let i=0;i<ring.length;i++){
   const j=(i+1)%ring.length;
   this.face(center,ring[top?j:i],ring[top?i:j]);
  }
 }
 bake(faceted=false){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.tints,3));
  g.setIndex(this.indices);
  const out=faceted?g.toNonIndexed():g;
  out.computeVertexNormals();
  return out;
 }
}

// The broad faces of a fold weather into a lip. On cross-cutting joints
// the rock has a deeper fracture and the layers terminate asymmetrically.
function limestone(small:boolean,fault=false){
 const m=new Relief(),sides=small?7:fault?12:14;
 const layers=small?[[-.5,.51,.56],[-.04,1,.95],[.34,.71,1.12]]:
  fault?[[-.5,.69,.61],[-.31,.88,.84],[.04,1,.98],[.305,.9,1.03],[.389,.66,1.11]]:
  [[-.5,.49,.5],[-.26,.83,.78],[-.129,.78,.62],[.018,1,.89],[.24,.98,.94],[.399,.66,1.08]];
 let prev:number[]=[];
 layers.forEach(([height,width,luma],n)=>{
  const ring=Array.from({length:sides},(_,i)=>{
   const a=2*PI*i/sides+.103*sin(i*2.35+n*.73);
   const shift=sin(i*3.47+n*2.9);
   const sx=cos(a),sz=sin(a);
   const r=.5*width*(.883+.067*sin(3*a)+.045*shift);
   const joint=fault?(i===4||i===8):(i===2||i===10);
   const dip=(fault?-.13:.154)*sx+.044*sin(a*3.14)+shift*.045;
   const y=height+(n?dip*(n===layers.length-1?.39:1):0);
   const cut=joint&&(fault||n>2);
   const shade=luma*(cut?.56:.89+.19*shift);
   return m.point(sx*r+.064*height,y,sz*r*(cut?.65:1)-.087*height,
    shade,joint?0xcbd1ce:0xffffff);
  });
  if(n)m.band(prev,ring);
  else m.cap(ring,m.point(0,-.5,0,.49),false);
  prev=ring;
 });
 m.cap(prev,m.point(-.058,.5,.064,1.13),true);
 return m.bake(true);
}

// Crooked, fluted stems and forks. Each sweep carries a longitudinal
// dark seam between lifted plates of bark, independent of the bark atlas.
function wood(bough:boolean){
 const m=new Relief();
 function stem(knots:Path,sides:number){
  let prev:number[]=[];
  knots.forEach(([x,y,z,r],i)=>{
   const a=knots[Math.max(0,i-1)],b=knots[Math.min(knots.length-1,i+1)];
   const angle=bough?Math.atan2(b[0]-a[0],b[1]-a[1]):0;
   const ring=Array.from({length:sides},(_,j)=>{
    const phase=2*PI*j/sides+i*.086;
    const seam=j%3===0;
    const radius=r*((seam?.8:.96)+.04*sin(phase*7+i));
    const dx=radius*cos(phase);
    return m.point(x+dx*cos(angle),y-dx*sin(angle),z+radius*sin(phase)*(bough?1.67:1),
     (seam?.62:.98)+.11*sin(i*.87+j*8.34),i<2?0xe2d6c6:0xffffff);
   });
   if(i)m.band(prev,ring);
   if(!i||i===knots.length-1)m.cap(ring,m.point(x,y,z,.74),!!i);
   prev=ring;
  });
 }
 if(bough){
  stem([[-.456,-.427,0,.066],[-.21,-.087,.026,.057],[.16,.004,-.05,.035],[.42,.41,0,.009]],5);
  stem([[-.224,-.09,.02,.034],[-.061,.12,.246,.024],[.207,.39,.45,.009]],4);
 }else{
  stem([[0,-.5,.02,.46],[.006,-.41,.006,.49],[-.051,-.32,-.02,.446],[-.08,-.14,.043,.382],
   [-.071,.048,.045,.367],[.072,.22,.031,.311],[.04,.349,-.072,.282],[.004,.5,.004,.21]],11);
 }
 return m.bake();
}

// Folded, pointed leaves. The front and rear surfaces have distinct
// normals, avoiding a transparent material and a second shadow pass.
function agave(){
 const m=new Relief();
 for(let i=0;i<17;i++){
  const t=(i+.5)/17,a=i*golden,s=sin(a),c=cos(a);
  const length=.46-.408*t+.035*sin(8*a);
  const light=.68+.41*t+.16*cos(4*a);
  for(const back of [false,true]){
   const triangle=(a:number,b:number,c:number)=>m.face(a,back?c:b,back?b:c);
   const row=(progress:number,width:number,brightness:number)=>{
    const r=length*progress;
    const y=-.485+progress*(.76+.18*t)-progress*progress*(1-t)*.59;
    const p=(u:number,h:number,l:number,tint:number)=>m.point(c*r-s*u,y+h,s*r+c*u,l*light*brightness,tint);
    return [p(-width,.026,1.28,0xfff8b2),p(0,0,.95,0xe5f8ff),p(width,.026,1.13,0xffefb5)];
   };
   const base=row(.055,.014,.5),ridge=row(.58,.051-.019*t,1);
   const tip=m.point(c*length,.48-.76*(1-t),s*length,light,0xffedb5);
   for(let j=0;j<2;j++){
    triangle(base[j],base[j+1],ridge[j]);
    triangle(ridge[j],base[j+1],ridge[j+1]);
    triangle(ridge[j],ridge[j+1],tip);
   }
  }
 }
 return m.bake();
}

function scrub(lavender:boolean){
 const m=new Relief();
 for(let i=0;i<(lavender?13:18);i++){
  const a=i*golden,s=sin(a),c=cos(a),t=(i+.5)/(lavender?13:18);
  const len=.21+.28*t;
  const level=.48-.55*t+.101*sin(5*a);
  const tip=Math.min(level,.49);
  const flower=lavender&&i%2===0;
  const width=flower?.009:.029;
  for(const side of [-1,1]){
   const leaf=(r:number,y:number,w:number,light:number,colour:number)=>
    m.point(c*r+s*w,y,s*r-c*w,light,colour);
   const foot=leaf(.105,-.5,0,.38,0xc0ad87);
   const left=leaf(len*.47,-.25,-side*width,.89,lavender?0x7d9168:0xe6ecbc);
   const right=leaf(len*.47,-.25,side*width,.87,lavender?0x637553:0xffefca);
   const point=leaf(len,tip,0,1.36,lavender?0x99a36d:0xfff1bf);
   m.face(foot,left,right);
   m.face(right,left,point);
   if(flower){
    const l=leaf(len*.95,tip-.103,-side*.027,1.13,0xa887f0);
    const r=leaf(len*.95,tip-.103,side*.027,1.22,0xcba5ef);
    const base=leaf(len*.84,tip-.16,0,.88,0x684684);
    const top=leaf(len,tip+.006,0,1.36,0xdcbdff);
    m.face(base,l,r);m.face(r,l,top);
   }
  }
 }
 return m.bake();
}

export function floraSculpt(shape:string):T.BufferGeometry|undefined {
 switch(shape){
  case 'westKarst':return limestone(false);
  case 'westFault':return limestone(false,true);
  case 'westScree':return limestone(true);
  case 'westPine':return wood(false);
  case 'westBough':return wood(true);
  case 'westAgave':return agave();
  case 'westGarrigue':return scrub(false);
  case 'westLavender':return scrub(true);
 }
}

// Short folded shoots use the existing foliage atlas and share its wind
// and depth shader. Only outer twigs need the extra crease in silhouette.
export function westCrown(kind:'pinar'|'jara'){
 const g=new T.BufferGeometry();
 const verts:number[]=[],normals:number[]=[],tints:number[]=[],uv:number[]=[],bends:number[]=[],indices:number[]=[];
 const pine=kind==='pinar',count=pine?70:30;
 let seed=pine?94387:9875;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const tint=new T.Color(),up=V(0,1,0);
 for(let i=0;i<count;i++){
  const t=(i+rand())/count,a=golden*i+rand()*.63;
  const r=Math.sqrt(1-t*t),outer=i%5!==0;
  const radial=V(cos(a)*r,t,sin(a)*r);
  const spread=outer?.203+rand()*.09:.066;
  const root=V(radial.x*spread,-.33+t*(pine?.44:.27),radial.z*spread);
  const axis=V(radial.x,.32+t+rand()*.48,radial.z).normalize();
  const length=(pine?.297:.38)+rand()*.18;
  const width=length*(pine?1.06:1.08);
  const side=new T.Vector3().crossVectors(axis,up).normalize().applyAxisAngle(axis,(rand()-.5)*Math.PI);
  const front=new T.Vector3().crossVectors(side,axis);
  const shade=(outer?.76+rand()*.32:.49)*(.72+.42*t);
  if(pine)tint.setRGB(.63+.27*t,.78+.19*t,.76-.17*t);
  else tint.setRGB(.59+.19*t,.74+.1*t,.69+.13*t);
  const folds=pine&&outer&&i%3===0?2:1;
  for(let k=0;k<=folds;k++)for(let j=0;j<=1;j++){
   const h=k/folds,u=j-.5;
   const p=root.clone().addScaledVector(side,width*u).addScaledVector(axis,length*h);
   p.addScaledVector(front,length*h*(1-h)*.48);
   const n=radial.clone().addScaledVector(side,.62*u).addScaledVector(front,.19).normalize();
   const l=shade*(.46+.64*h);
   const index=verts.length/3;
   verts.push(p.x,p.y,p.z);
   normals.push(n.x,n.y,n.z);
   tints.push(tint.r*l,tint.g*l,tint.b*l);
   bends.push(h*h*(pine?.009:.019));
   uv.push(.506+j*.488,(pine?.506:.006)+.488*h);
   if(k&&j)indices.push(index-3,index-2,index,index-3,index,index-1);
  }
 }
 g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 g.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('flex',new T.Float32BufferAttribute(bends,1));
 return g;
}
