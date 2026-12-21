import {Matrix4,Quaternion,Vector3} from 'three'
import {clamp,type Piece} from '../ground'
import type {Surface} from '../city'

export type Recipe={
  // Exposed core, apparent density, restitution, drag, roughness, metallic and dust content.
  core:number
  mass:number
  bounce:number
  breeze:number
  grain:number
  metal:number
  dust:number
}

function material(core:number,mass:number,bounce:number,breeze:number,grain:number,metal:number,dust:number):Recipe{
 return {core,mass,bounce,breeze,grain,metal,dust}
}
export const recipes:Record<Surface,Recipe>={
 lime:material(0xdac6a0,1.3,.22,.21,.84,.025,1),
 stone:material(0x95836c,2.4,.19,.16,.79,.07,.87),
 brick:material(0xb05932,1.78,.23,.18,.89,.02,.78),
 wood:material(0xcd8c4c,.61,.34,.51,.63,.03,.24),
 steel:material(0x8c9395,3.8,.33,.13,.33,.79,.03),
 glass:material(0xa6e7ee,2.42,.37,.45,.12,.43,.04),
 gold:material(0xc7823d,4.2,.26,.12,.28,.8,.03),
 slate:material(0x454954,2.3,.19,.17,.62,.08,.56),
 cloth:material(0xead6ac,.12,.04,2.01,.94,.02,.02),
 plant:material(0x827337,.15,.13,1.81,.67,.01,.085),
 rubber:material(0x162127,.93,.58,.47,.74,.03,.01),
 light:material(0xffcc89,.87,.4,.5,.18,.39,.03),
 tile:material(0xb96d41,1.7,.28,.29,.27,.11,.44),
}

export type Point={x:number;y:number}
export type Fracture={
 polygon:Point[]
 area:number
 center:Point
 depth:number
 radius:number
}

const cut=(polygon:Point[],a:number,b:number,c:number)=>{
 const clipped:Point[]=[]
 let from=polygon[polygon.length-1]
 let before=a*from.x+b*from.y-c
 for(const to of polygon){
   const after=a*to.x+b*to.y-c
   if((before<0)!==(after<0)){
    const ratio=before/(before-after)
    clipped.push({x:from.x+(to.x-from.x)*ratio,y:from.y+(to.y-from.y)*ratio})
   }
   if(after<0)clipped.push(to)
   from=to
   before=after
 }
 return clipped
}

function centerOf(polygon:Point[],depth:number):Fracture|null{
 let twice=0,x=0,y=0,from=polygon[polygon.length-1]
 for(const to of polygon){
  const area=from.x*to.y-from.y*to.x
  x+=(from.x+to.x)*area
  y+=(from.y+to.y)*area
  twice+=area
  from=to
 }
 if(twice<.000005)return null
 x/=3*twice
 y/=3*twice
 let radius=0
 for(const p of polygon){
  p.x-=x;p.y-=y
  radius=Math.max(radius,p.x*p.x+p.y*p.y)
 }
 return {polygon,center:{x,y},area:twice/2,depth,radius:Math.sqrt(radius)}
}

function rectangle(w:number,h:number){
 return [{x:-w,y:-h},{x:w,y:-h},{x:w,y:h},{x:-w,y:h}]
}

/** Clip the surface against the Voronoi bisectors in material space. Wood follows the grain;
 *  glass radiates from the projected point of contact. The same piece and hit give the same cut. */
export function fracture(piece:Piece,contact:Vector3,granular=false){
 const {part,id}=piece
 const {shape,surface}=part
 const at=new Vector3(),rotation=new Quaternion(),dimension=new Vector3()
 piece.matrix.decompose(at,rotation,dimension)
 const flat=dimension.toArray()
 const axes=[0,1,2].sort((a,b)=>flat[b]-flat[a])
 const [long,wide,short]=axes
 const u=new Vector3().setComponent(long,1)
 const v=new Vector3().setComponent(wide,1)
 const direction=new Vector3().crossVectors(u,v)
 const frame=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(u,v,direction))
 rotation.multiply(frame)
 const width=flat[long],height=flat[wide],depth=flat[short]
 const center=contact.clone().sub(at).applyQuaternion(rotation.clone().invert())
 const halfX=width*.5,halfY=height*.5
 let random=Math.imul(id+79,1103515245)>>>0
 const rand=()=>{
   random=(Math.imul(random,1664525)+1013904223)>>>0
   return random/4294967296
 }
 const fine=surface==='glass'||surface==='light'
 const leafy=surface==='plant'||surface==='cloth'
 const timber=surface==='wood'
 const hard=surface==='steel'||surface==='gold'||surface==='rubber'
 const rounded=shape==='sphere'||((shape==='cylinder'||shape==='disc')&&short===1)||shape==='dome'
 const n=granular&&!leafy?clamp(Math.ceil(Math.sqrt(width*height)*(hard?5:13)),5,hard?13:27):clamp(Math.round(Math.sqrt(width*height)*(fine?6.6:leafy?5.5:hard?1.38:4.7)),fine?5:leafy?4:hard?1:2,fine?17:leafy?9:hard?4:13)
 // The silhouette bounds the fracture. Domes retain only their upper half, cones taper at the crown.
 const arch=shape==='dome'&&short!==1
 const cone=shape==='cone'&&short!==1
 const section=arch?Array.from({length:11},(_,i)=>({x:halfX*Math.cos(i*Math.PI/10),y:halfY*Math.sin(i*Math.PI/10)})):
    [{x:-halfX,y:-halfY},{x:halfX,y:-halfY},{x:0,y:halfY}]
 const profile=long===1?section.map(p=>({x:p.y*halfX/halfY,y:-p.x*halfY/halfX})):section
 const outline=arch||cone?profile:rounded?Array.from({length:10},(_,i)=>({x:halfX*Math.cos(i*Math.PI/5),y:halfY*Math.sin(i*Math.PI/5)})):rectangle(halfX,halfY)
 const cells:Fracture[]=[]
 const seeds:Point[]=[]
 const impactX=clamp(center.x,-halfX*.74,halfX*.74)
 const impactY=clamp(center.y,-halfY*.74,halfY*.74)
 const stretch=timber?Math.max(.015,.39*height/width):1
 for(let i=0;i<n;i++){
   const x=(rand()-.5)*width*.9
   const y=(rand()-.5)*height*.9
   if(fine){
     const a=(i-.5+rand()*.36)*Math.PI*2/n
     const radius=Math.min(width,height)*(.069+rand()*.04)
     seeds.push({x:impactX+radius*Math.sin(a),y:impactY+radius*Math.cos(a)})
   }else if(timber){
     seeds.push({x:x*.19,y:height*((i+.35+rand()*.3)/n-.5)})
   }else{
     seeds.push(i===0?{x:impactX,y:impactY}:{x,y})
   }
 }
 for(const p of seeds){
   let polygon=outline
   for(const q of seeds){
     if(p===q)continue
     const a=(q.x-p.x)*stretch*stretch,b=q.y-p.y
     polygon=cut(polygon,a,b,(a*(p.x+q.x)+b*(p.y+q.y))*.5)
     if(polygon.length<3)break
   }
   if(polygon.length<3)continue
   const thickness=Math.min(depth,fine?.028:leafy?.035:hard?.14:timber?.21:.334)
   const cell=centerOf(polygon.map(v=>({...v})),Math.max(.009,thickness))
   if(cell)cells.push(cell)
 }
 return {at,rotation,frame,cells}
}
