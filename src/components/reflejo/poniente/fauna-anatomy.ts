import * as T from 'three';

export type Species='rabbit'|'partridge'|'ibex';
export const torso=0,neck=1,skull=2,tail=3,left=4,right=5,legs=6;
export const nape=legs+12,boneCount=nape+3;
export const sides=[-1,1] as const;
export type Vec=[number,number,number];
type Ring=[number,number,number,number,number?];
type Pigment=number|((y:number,t:number,side:number)=>number);
export type Leg={
 x:number;y:number;z:number;foot:number;ankle:number;
 upper:number;lower:number;girth:number;
};
export type Rig={
 throat:Vec;head:Vec;tail:Vec;flank:Vec;reach:number;
 hind:Leg;fore?:Leg;
};
export const rigs:Record<Species,Rig>={
 rabbit:{
  throat:[0,.149,.081],head:[0,.197,.142],tail:[0,.128,-.153],flank:[.023,.241,.124],reach:.23,
  hind:{x:.063,y:.124,z:-.082,foot:-.135,ankle:.018,upper:.101,lower:.068,girth:.047},
  fore:{x:.046,y:.118,z:.083,foot:.106,ankle:.012,upper:.059,lower:.062,girth:.021}
 },
 partridge:{
  throat:[0,.148,.061],head:[0,.207,.106],tail:[0,.142,-.12],flank:[.043,.171,.038],reach:.21,
  hind:{x:.027,y:.108,z:0,foot:.007,ankle:.009,upper:.058,lower:.059,girth:.008}
 },
 ibex:{
  throat:[0,.605,.278],head:[0,.925,.48],tail:[0,.727,-.429],flank:[.068,.959,.483],reach:.795,
  hind:{x:.112,y:.589,z:-.304,foot:-.336,ankle:.052,upper:.317,lower:.283,girth:.079},
  fore:{x:.098,y:.563,z:.288,foot:.326,ankle:.052,upper:.267,lower:.271,girth:.061}
 }
};

// Variable oval sections are perpendicular to the centre line. The same
// sweep makes an arching back, a tapered fetlock or a recurved horn.
export class Hide{
 bone=torso;
 private xyz:number[]=[];
 private colour:number[]=[];
 private joints:number[]=[];
 private faces:number[]=[];
 private tint=new T.Color();
 private put(x:number,y:number,z:number,rgb:number,shade:number){
  this.xyz.push(x,y,z);
  this.tint.setHex(rgb);
  this.colour.push(this.tint.r*shade,this.tint.g*shade,this.tint.b*shade);
  this.joints.push(this.bone);
  return this.joints.length-1;
 }
 tube(path:Ring[],tint:Pigment,n=9,fixed?:'z'|'y'|number[],bones?:number[]){
  const axis=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),along=new T.Vector3(1,0,0);
  let prev=0;
  const attachment=this.bone;
  path.forEach(([x,y,z,rx,ry=rx],k)=>{
   const p=path[Math.max(0,k-1)],q=path[Math.min(path.length-1,k+1)];
   this.bone=bones?.[k]??attachment;
   if(Array.isArray(fixed))axis.set(0,Math.sin(fixed[k]),Math.cos(fixed[k]));
   else if(fixed)axis.set(0,fixed==='y'?1:0,fixed==='z'?1:0);
   else axis.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();
   if(Math.abs(axis.dot(along))>.98)along.set(0,0,1);
   b.crossVectors(axis,along).normalize();
   along.copy(a.crossVectors(b,axis));
   const start=this.joints.length;
   for(let j=0;j<n;j++){
    const t=j*Math.PI*2/n,c=Math.cos(t),s=Math.sin(t);
    const u=c*rx,v=s*ry;
    const shade=.97+.049*Math.cos(t*3+k*5)+.058*s;
    this.put(x+a.x*u+b.x*v,y+a.y*u+b.y*v,z+a.z*u+b.z*v,typeof tint==='number'?tint:tint(s,k,c),shade);
   }
   if(k)for(let i=0;i<n;i++){
    const j=(i+1)%n;
    this.faces.push(prev+i,prev+j,start+i,start+i,prev+j,start+j);
   }
   if(!k||k===path.length-1){
    const center=this.put(x,y,z,typeof tint==='number'?tint:tint(0,k,0),1);
    for(let i=0;i<n;i++){
     const j=(i+1)%n;
     this.faces.push(center,start+(k?i:j),start+(k?j:i));
    }
   }
   prev=start;
  });
  this.bone=attachment;
 }
 oval(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,n=7){
  const sections:Ring[]=[];
  for(const t of [-.965,-.59,.08,.72,.971]){
   const r=Math.sqrt(1-t*t);
   sections.push([x,y,z+d*t,w*r,h*r]);
  }
  this.tube(sections,tint,n,'z');
 }
 bake(){
  const g=new T.BufferGeometry();
  g.setIndex(this.faces);
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
  g.computeVertexNormals();
  const out={
   bone:new Uint8Array(this.joints),indices:new Uint16Array(this.faces),
   position:g.attributes.position.array as Float32Array,normal:g.attributes.normal.array as Float32Array,
   color:new Float32Array(this.colour)
  };
  g.dispose();
  return out;
 }
}

export function limbs(m:Hide,species:Species){
 const {hind,fore}=rigs[species];
 const bird=species==='partridge',goat=species==='ibex';
 for(const [index,leg] of [hind,fore].entries()){
  if(!leg)continue;
  const {upper:u,lower:l,girth:r}=leg;
  const hide=goat?(index?0x6d4f3d:0x895f46):bird?0xae3721:0x92755e;
  const sock=goat?0x43332a:bird?0xc44424:0xb5906b;
  for(const side of sides){
   m.bone=legs+index*6+(side===1?3:0);
   const elbow=index===0?.97:-.58;
   m.tube([[-side*r*.68,u*.295,0,r*.21],[-side*r*.31,u*.177,0,r*.82],[-side*r*.12,.02*u,0,r*1.07],[0,-u*.32,r*elbow,r*1.08,r*1.29],
    [0,-u*.59,r*elbow*.81,r*.73,r*.81],[0,-u*.84,0,r*.49],[0,-u*1.08,0,r*.33]],
    (_,n)=>n<5?hide:sock,goat?9:7);
   m.bone++;
   const width=r*(bird?.59:index===1?.54:.41);
   m.tube([[0,l*.07,0,width*.83],[0,-l*.07,0,width],
    [0,-l*.64,l*.04,width*.68],[0,-l,l*.004,width*.87]],sock,7);
   m.bone++;
   if(goat){
    m.tube([[0,-.015,.009,.026,.024],[0,.028,-.006,.028,.021],[0,.057,0,.019,.018]],sock,7,'y');
    for(const s of sides)m.tube([[s*.018,-.052,.028,.015,.045],
     [s*.016,-.025,.024,.016,.042],[s*.011,-.008,.01,.013,.024]],0x27211f,7,'y');
   }else if(bird){
    for(const s of [-1,0,1])m.tube([[0,0,-.004,.0038],[s*.007,-.005,.014,.003],
     [s*.015,-.007,s?.031:.039,.0013]],sock,5);
   }else{
    const w=index?.014:.021;
    m.oval(0,0,w*1.14,w,leg.ankle,w*1.97,0xc1a587);
   }
  }
 }
}
