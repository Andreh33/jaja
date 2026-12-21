import * as T from 'three'
import type {Avatar} from '../network/client'
import {glazes} from './catalog'
import {workshop,type Kiln,H,ivory,enamel,metal,rubber,paper,lamp,carbon,leather,chrome,webbing} from './kiln'

type Point=[number,number,number]
const {sin,cos}=Math
const ink='#1d282c',brass='#a77452',gold='#e2b77f',nickel='#a5aca9'
const {lerp,clamp,smoothstep}=T.MathUtils
const face:Point=[H,0,0]
const hinge:Point=[0,0,H]
const point=(p:Point,q:Point,u:number):Point=>[lerp(p[0],q[0],u),lerp(p[1],q[1],u),lerp(p[2],q[2],u)]

/** Folds are two-sided facets. Each half has a driven spar, free tip and stitched pennant. */
function panel(w:Kiln,axle:T.Bone,side:number,paint:string){
 const {bone,puck,sheet,bar}=w
 const local=(b:T.Bone,p:Point):Point=>{
   const delta=b.getWorldPosition(new T.Vector3()).sub(base.getWorldPosition(new T.Vector3()))
   return [p[0]*side-delta.x,p[1]-delta.y,p[2]-delta.z]
 }
 const underside='#d9d4c3'
 const tinted=(v:number)=>'#'+new T.Color(paint).multiplyScalar(v).getHexString()
 const mid=tinted(.58), dark=tinted(.21), paperWhite=paint==='#fff4d8'?'#446579':ivory
 const base=bone(axle,'Larguero '+side,.201*side,0,0)
 const fold=bone(base,'Pliegue '+side,1.015*side,.207,.26)
 const tip=bone(fold,'Punta '+side,1.064*side,.052,.596)

 // Map the starboard template onto both halves. Use opposite winding on the reverse.
 const leaf=(b:T.Bone,p:Point,r:Point,s:Point,outer:string,inside=underside)=>{
   const a=local(b,p),c=local(b,r),d=local(b,s)
   const top=(r[2]-p[2])*(s[0]-p[0])>(r[0]-p[0])*(s[2]-p[2])
   const [first,last]=top===(side>0)?[c,d]:[d,c]
   sheet(b,outer,paper,a,first,last)
   sheet(b,inside,paper,a,last,first)
 }
 // An extrusion along the crease gives the fabric a raised brass sleeve.
 const rod=(b:T.Bone,from:Point,to:Point,width:number,tint:string)=>{
   bar(b,tint,metal,local(b,from),local(b,to),width)
 }
 const brassPin=(b:T.Bone,p:Point)=>{
   const at=local(b,p)
   puck(b,ink,carbon,at,[.043,.056,.043],face,12)
   puck(b,brass,metal,[at[0],at[1],at[2]+.044],[.04,.024,.04],face,12)
   puck(b,gold,metal,[at[0],at[1],at[2]+.07],[.021,.008,.021],face,6)
   puck(b,ink,rubber,[at[0],at[1],at[2]+.078],[.009,.002,.009],face,6)
 }

 // Inboard panel and aft gusset. Facets follow the spar and open from the hinge on the pack.
 const nose:Point=[.085,.315,-.82],pin:Point=[0,0,0],ridge:Point=[.39,.251,.05],tail:Point=[.09,-.16,.94]
 const shoulder:Point=[1.015,.207,-.273],joint:Point=[1.015,.207,.26],back:Point=[1.015,.207,1.05]
 leaf(base,pin,nose,ridge,mid,ink)
 leaf(base,pin,ridge,tail,paint,dark)
 leaf(base,nose,shoulder,ridge,paperWhite,mid)
 leaf(base,ridge,joint,shoulder,paint)
 leaf(base,tail,back,ridge,mid,paint)
 leaf(base,back,joint,ridge,paint,mid)
 rod(base,pin,ridge,.027,brass)
 rod(base,pin,tail,.015,gold)
 rod(base,nose,shoulder,.019,brass)
 rod(base,shoulder,back,.019,ink)
 rod(base,pin,joint,.026,brass)
 brassPin(base,pin)
 brassPin(base,ridge)
 brassPin(base,joint)

 // Control horns and padded grip below the forward beam, aligned with the flying wrists.
 const upper:Point=point(nose,shoulder,.531)
 const wrist:Point=[.569,-.009,-.584]
 const elbow:Point=[.566,.093,-.429]
 const grip=bone(base,'Mando '+side,side*wrist[0],wrist[1],wrist[2])
 rod(base,upper,wrist,.014,nickel)
 rod(base,wrist,elbow,.019,ink)
 rod(base,elbow,pin,.011,nickel)
 rod(base,point(nose,shoulder,.88),elbow,.007,nickel)
 puck(grip,ink,leather,[0,0,0],[.022,.086,.022],face,16)
 for(const edge of [-1,1]){
    puck(grip,brass,metal,[0,0,.072*edge],[.026,.009,.026],face,16)
    puck(grip,nickel,chrome,[0,0,.082*edge],[.021,.003,.021],face,12)
 }
 for(let i=0;i<4;i++)puck(grip,'#353a3e',webbing,[0,0,-.053+i*.034],[.023,.006,.023],face,12)
 rod(base,nose,pin,.009,nickel)
 rod(base,tail,back,.008,ink)
 rod(base,point(nose,shoulder,.27),ridge,.006,ink)
 rod(base,point(nose,shoulder,.74),ridge,.006,ink)
 rod(base,point(tail,back,.47),ridge,.006,ink)

 // Chevron on the trailing panel, formed by splitting the sheet, never a floating decal.
 const end:Point=[2.079,.259,.579],root:Point=[2.079,.259,.856],aft:Point=[2.079,.259,1.206]
 const crease:Point=[1.507,.309,.51]
 leaf(fold,shoulder,end,crease,paint)
 leaf(fold,shoulder,joint,crease,mid,paint)
 leaf(fold,crease,end,root,paperWhite,paint)
 leaf(fold,crease,joint,back,paint,mid)
 const stripe=(u:number)=>point(back,aft,u)
 const edge=(u:number)=>point(crease,root,u)
 const bands=[0,.22,.38,.48,.539,1]
 const prints=[dark,paperWhite,paint,paperWhite,mid]
 for(let i=0;i<prints.length;i++){
   const p=stripe(bands[i]),q=stripe(bands[i+1]),r=edge(bands[i]),s=edge(bands[i+1])
   leaf(fold,p,q,r,prints[i],prints[i])
   leaf(fold,q,r,s,prints[i],prints[i])
 }
 rod(fold,shoulder,end,.017,brass)
 rod(fold,back,crease,.014,ink)
 rod(fold,end,aft,.015,gold)
 rod(fold,back,aft,.008,ink)
 rod(fold,shoulder,crease,.006,ink)
 rod(fold,point(shoulder,end,.52),crease,.007,ink)
 brassPin(fold,root)
 // Wingtip folds up like a dart. A narrow edge in a contrasting glaze catches evening light.
 const dart:Point=[2.49,.551,1.412],cap:Point=point(aft,dart,.63)
 leaf(tip,end,root,dart,mid,paint)
 leaf(tip,root,aft,cap,paperWhite,paint)
 leaf(tip,root,cap,dart,paint,mid)
 rod(tip,end,dart,.014,brass)
 rod(tip,aft,dart,.007,ink)
 const light=local(tip,dart)
 puck(tip,ink,rubber,light,[.027,.023,.032],undefined,12)
 puck(tip,side>0?'#64f8b5':'#ff623f',lamp,[light[0]+side*.023,light[1],light[2]],[.018,.021,.023],undefined,12)

 // A tapering pennant. Every section rotates around its own fold, with delayed ripples.
 const stream:T.Bone[]=[]
 let previous=base
 const start:Point=[.103,-.154,.939],length=.117
 for(let j=0;j<6;j++){
   const link:T.Bone=j===0?bone(previous,'Cinta '+side,side*start[0],start[1],start[2]):bone(previous,'Nudo '+side,0,0,length)
   const width=.047-j*.004,tailWidth=j===5?.001:width-.004
   const p:Point=[start[0]-width,start[1],start[2]+j*length]
   const q:Point=[p[0]+2*width,p[1],p[2]]
   const r:Point=[start[0]-tailWidth,start[1],start[2]+(j+1)*length]
   const s:Point=[r[0]+2*tailWidth,r[1],r[2]]
   const cloth=j===1||j===4?paperWhite:paint
   leaf(link,p,q,r,cloth,cloth)
   leaf(link,r,q,s,cloth,cloth)
   stream.push(link)
   previous=link
 }
 return {base,fold,tip,stream,side}
}

export function wing(avatar:Avatar){
 const w=workshop()
 const paint=glazes[avatar.color].color
 const {bone,rig,puck,hoop}=w
 const pack=bone(rig,'Anclaje',0,1.223,.237)
 const axle=bone(pack,'Eje',0,0,.126)
 puck(pack,ink,carbon,[0,0,0],[.163,.066,.113],face,16,.55)
 puck(pack,brass,metal,[0,0,.058],[.154,.025,.099],face,16,.53)
 puck(pack,paint,enamel,[0,0,.077],[.14,.021,.089],face,16,.57)
 puck(axle,ink,carbon,[0,0,0],[.052,.226,.052],hinge)
 puck(axle,brass,metal,[0,0,.054],[.088,.036,.088],face,20)
 puck(axle,ink,rubber,[0,0,.089],[.077,.011,.077],face,20)
 hoop(axle,nickel,metal,[0,0,.103],.062,.005,face)
 puck(axle,ink,carbon,[0,0,.106],[.051,.006,.051],face,18)
 w.lathe(axle,ivory,lamp,[0,.004,.113],[
   [0,0,0],[0,.026,.004],[.012,.024,.004],[.022,.014,.004],[.026,0,0]
 ],undefined,12)
 for(let i=0;i<3;i++)puck(axle,ivory,lamp,[0,-.004-i*.011,.114],[.032-.006*i,.002,.003],face,8,.35)
 for(const s of [-1,1]){
    puck(axle,brass,metal,[s*.144,0,0],[.054,.043,.054],hinge,16)
    for(let i=0;i<3;i++)puck(axle,nickel,chrome,[s*(.116+.022*i),0,0],[.056,.004,.056],hinge,16)
 }

 const halves=[panel(w,axle,-1,paint),panel(w,axle,1,paint)]
 const cast=w.fire(4)
 const {root}=cast
 root.getObjectByName('Traje')!.name='Ala'
 root.name='Planeador · '+glazes[avatar.color].name
 root.visible=false
 let stage=0,tilt=0
 function update(dt:number,time:number,open:boolean,bank:number){
   const delta=clamp(dt,0,.1)
   stage=clamp(stage+(open?1.87:-3.2)*delta,0,1)
   root.visible=stage>0
   if(!root.visible){tilt=0;return}
   tilt=T.MathUtils.damp(tilt,clamp(bank,-1,1),12,delta)
   const inner=smoothstep(stage,.03,.69),outer=smoothstep(stage,.33,.92),tip=smoothstep(stage,.57,1)
   pack.scale.setScalar(Math.max(.001,smoothstep(stage,0,.39)))
   axle.rotation.z=-tilt*.275+.017*sin(time*2.7)
   for(const wing of halves){
     const s=wing.side
     wing.base.scale.set(Math.max(.001,inner),1,Math.max(.001,inner))
     wing.base.rotation.z=s*(-.36*(1-inner)+.016*sin(time*3.1))
     wing.fold.rotation.z=s*(2.9*(1-outer)+.074*sin(Math.PI*outer)+.017*sin(time*4.6-.61))
     wing.tip.rotation.z=s*(-1.9*(1-tip)+.061*sin(time*4.6-1.13))
     for(let j=0;j<wing.stream.length;j++){
       const link=wing.stream[j]
       link.rotation.x=(j===0?.37:0)+.196*sin(time*12.7-j*.98+s*.61)
       link.rotation.y=.071*cos(time*8.46-j*.68)+tilt*.076
     }
   }
 }
 return {root,update,dispose:cast.dispose}
}
