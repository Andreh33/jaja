import * as T from 'three';
import {rest,joint,type Detail} from './rig';

export type Vec=[number,number,number];
export type Section=[y:number,halfWidth:number,halfDepth:number,x?:number,z?:number];
export type Finish=0|1|2|3|4|5|6|7;
export type Pigment={dye:number;finish:Finish;rgb:number};
export const tint=(dye:number,rgb=0xffffff,finish:Finish=0):Pigment=>({dye,rgb,finish});
export const fixed=(rgb:number,finish:Finish=0)=>tint(0,rgb,finish);
export const cotton=tint(1),slacks=tint(2),skin=tint(3,0xffffff,1),hair=tint(4,0xffffff,2);
export const leather=fixed(0x56372b,3),brass=fixed(0xc39656,4),sole=fixed(0x252321,6);
export const thread=fixed(0xdacdb9),white=fixed(0xe4ddca);
export const side=[-1,1] as const;
const {sin,cos,PI}=Math;
const pigments=new Map<number,T.Color>();
const rounded=(x:number,k:number)=>Math.sign(x)*Math.abs(x)**k;
type Shape=(point:Vec,angle:number,k:number)=>number;

// All dimensions are local to the anatomical pivot. Joined strips share
// vertices around the seam. The palette and joint never vary within a face.
export class Pattern{
 joint=0;
 expression=0;
 private expressionWeights:number[]=[];
 private positions:number[]=[];
 private colours:number[]=[];
 private joints:number[]=[];
 private dyes:number[]=[];
 private finishes:number[]=[];
 private coords:number[]=[];
 private faces:number[]=[];
 constructor(readonly lod:Detail,readonly streetPortrait=false){}
 get near(){return this.lod===0;}
 get far(){return this.lod===2;}
 count(near:number,mid:number,far:number){return this.near?near:this.far?far:mid;}
 point(p:Vec,paint:Pigment,light=1){
  let [x,y,z]=p;
  if(this.joint===2&&y>.005){x*=1.114;z*=1.11;y=.15+(y-.15)*1.107;}
  let swatch=pigments.get(paint.rgb);
  if(!swatch){swatch=new T.Color(paint.rgb);pigments.set(paint.rgb,swatch);}
  this.positions.push(x,y,z);
  this.colours.push(swatch.r*light,swatch.g*light,swatch.b*light);
  this.expressionWeights.push(this.expression);
  this.joints.push(this.joint);this.dyes.push(paint.dye);this.finishes.push(paint.finish);
  this.coords.push(x+.46*z,y-.23*z);
  return this.joints.length-1;
 }
 face(a:number,b:number,c:number){this.faces.push(a,b,c);}
 private join(a:number,b:number,count:number,reverse=false){
  for(let i=0;i<count;i++){
   const j=(i+1)%count,p=reverse?j:i,q=reverse?i:j;
   this.faces.push(a+p,b+p,a+q,a+q,b+p,b+q);
  }
 }
 private seal(start:number,n:number,reverse:boolean){
  // Duplicate the rim so flat end caps never pull side normals inward.
  const cap=this.joints.length;
  for(let i=start;i<start+n;i++){
   this.positions.push(this.positions[i*3],this.positions[i*3+1],this.positions[i*3+2]);
   this.colours.push(this.colours[i*3],this.colours[i*3+1],this.colours[i*3+2]);
   this.coords.push(this.coords[i*2],this.coords[i*2+1]);
   this.expressionWeights.push(this.expressionWeights[i]);
   this.joints.push(this.joints[i]);this.finishes.push(this.finishes[i]);this.dyes.push(this.dyes[i]);
  }
  for(let i=1;i<n-1;i++)this.faces.push(cap,cap+(reverse?i+1:i),cap+(reverse?i:i+1));
 }

 // Profiles run bottom to top. Power below one produces a soft, squarer
 // section for folded collars, welted soles, belts and reinforced bags.
 cut(paint:Pigment,profile:Section[],n:number,power=1,shape?:Shape,caps=true){
  let prev=0;
  profile.forEach(([y,w,d,x=0,z=0],k)=>{
   const start=this.joints.length;
   for(let i=0;i<n;i++){
    const offset=power<.8&&n%4===0?.5:0;
    const a=2*PI*(i+offset)/n,unit=cos(2*PI*offset/n)**power;
    const p:Vec=[x+w*rounded(sin(a),power)/unit,y,z-d*rounded(cos(a),power)/unit];
    const shade=shape?shape(p,a,k):1;
    this.point(p,paint,shade);
   }
   if(k)this.join(prev,start,n);
   if(caps&&k===0)this.seal(start,n,false);
   if(caps&&k===profile.length-1)this.seal(start,n,true);
   prev=start;
  });
 }

 oval(paint:Pigment,at:Vec,radius:Vec,n=7,rows=4){
  const [x,y,z]=at,[w,h,d]=radius;
  const profile:Section[]=[];
  for(let j=0;j<rows;j++){
   const a=(rows===2?.8:1.28)*(2*j/(rows-1)-1);
   profile.push([y+h*sin(a),w*cos(a),d*cos(a),x,z]);
  }
  this.cut(paint,profile,n);
 }

 // Wound towards -Z when u grows rightward and v grows upward.
 panel(paint:Pigment,n:number,m:number,locate:(u:number,v:number)=>Vec,reverse=false){
  const start=this.joints.length;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const k=start+j*(n+1)+i;
   this.point(locate(i/n,j/m),paint);
   if(i<n&&j<m){
    const l=k+n+1;
    if(reverse)this.faces.push(k,k+1,l,l,k+1,l+1);
    else this.faces.push(k,l,k+1,l,l+1,k+1);
   }
  }
 }

 // Transport the cross section through a series of control points.
 cord(paint:Pigment,path:Vec[],width:number|number[],n=5){
  const axis=new T.Vector3(),a=new T.Vector3(1,0,0),b=new T.Vector3();
  let prev=0;
  path.forEach(([x,y,z],i)=>{
   const p=path[Math.max(0,i-1)],q=path[Math.min(path.length-1,i+1)];
   axis.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();
   if(Math.abs(a.dot(axis))>.97)a.set(0,Math.abs(axis.y)<.8?1:0,Math.abs(axis.y)<.8?0:1);
   b.crossVectors(axis,a).normalize();
   a.crossVectors(b,axis);
   const start=this.joints.length;
   const r=typeof width==='number'?width:width[i];
   for(let j=0;j<n;j++){
    const t=j*2*PI/n,c=cos(t)*r,s=sin(t)*r;
    this.point([x+a.x*c+b.x*s,y+a.y*c+b.y*s,z+a.z*c+b.z*s],paint);
   }
   if(i)this.join(prev,start,n,true);
   if(!i||i===path.length-1)this.seal(start,n,!i);
   prev=start;
  });
 }
 bake(){
  const g=new T.BufferGeometry();
  g.setIndex(this.faces);
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.colours,3));
  // Palette, joint and material IDs all fit in one byte. Signed normalised
  // weights retain submillimetre accuracy for the largest jaw motion.
  g.setAttribute('joint',new T.Uint8BufferAttribute(this.joints,1));
  g.setAttribute('dye',new T.Uint8BufferAttribute(this.dyes,1));
  g.setAttribute('expression',new T.Int8BufferAttribute(this.expressionWeights.map(e=>Math.round(127*e)),1,true));
  g.setAttribute('finish',new T.Uint8BufferAttribute(this.finishes,1));
  g.setAttribute('uv',new T.Float32BufferAttribute(this.coords,2));
  // The sleeve and trouser are continuous strips. Compute their normals
  // before changing coordinate frames at cuffs, elbows and knees.
  g.computeVertexNormals();
  const weights=new T.BufferAttribute(new Float32Array(this.joints.length*4),4);
  g.setAttribute('bend',weights);
  if(this.near){
   const positions=g.getAttribute('position'),joints=g.getAttribute('joint');
   for(let i=0;i<joints.count;i++){
    const j=this.joints[i];
    if((j===joint.leftHand||j===joint.rightHand)&&this.finishes[i]===1){
     // Store a rest-to-grip blend shape in unused components of the hand
     // weights. No new bones or GPU attributes for the crowd.
     const y=positions.getY(i),z=positions.getZ(i),s=j===joint.leftHand?-1:1;
     const flex=Math.max(0,Math.min(1,(-y-.091)/.073));
     const roll=Math.min(1.1,.94+z*4.3);
     weights.setXYZ(i,-s*flex*(.034-.014*flex)*roll,flex*flex*.059*roll,-z*flex*.113);
     continue;
    }
    const arm=j===joint.leftArm||j===joint.rightArm;
    if(!arm&&j!==joint.leftThigh&&j!==joint.rightThigh)continue;
    const length=rest[j][1]-rest[j+1][1];
    const y=positions.getY(i)+length;
    const f=.5-y/(arm?.115:.137);
    if(f<=0)continue;
    if(f>=1){
     // No second pose fetch on fully distal vertices.
     joints.setX(i,j+1);
     positions.setY(i,y);
    }else weights.setXYZW(i,0,length,0,f*f*(3-2*f));
   }
  }
  return g;
 }
}
