import type {Avatar} from '../network/client'
import {type Kiln,carbon,metal,rubber,charge,enamel,glass,shield,webbing,reflector,chrome,ivory} from './kiln'
import {face,right,sides,graphite,pitch,nickel,copper,ore,type Chassis} from './chassis'

const {sin,cos}=Math
/** The visor wraps around both temples and tapers into the seal where the hinges sit.
 * The lower lip follows the nose opening. An upper shield blocks the light above eye level. */
export function skull(w:Kiln,c:Chassis,paint:string,kind:Avatar['kind']){
 const {lathe,puck,panel,bar}=w
 const {head,p}=c
 const rally=kind===0, diver=kind===1, alpine=kind===2, race=kind===3
 const visor=['#b3721c','#10627a','#424751','#4a3144','#1d4550'][kind]
 const shell=[p.pale,paint,p.pale,paint,graphite][kind]
 const crown=diver?.146:.137
 const taper=race?.011:0
 lathe(head,shell,enamel,[0,0,0],[
   [-.115,0,0,0,-.013],[-.113,.088,.106,0,-.023,.014],
   [-.087,.108,.13,0,-.014,.016],[-.056,.116,.143,0,-.006,.017],
   [-.014,.119,.146,0,.002,.013],[.025,.119,.144,0,.003,.006],
   [.063,.113,.132+taper,0,.007],[.091,.102,.119+taper,0,.009],
   [.114,.081,.099,0,.009],[crown-.01,.059,.071,0,.007],
   [crown-.002,.032,.039],[crown,0,0]
 ],undefined,32,.89)
 // A second wrap over the chin seals the jaw independently of the mirrored visor.
 lathe(head,rally?paint:graphite,carbon,[0,0,0],[
   [-.122,0,0,0,-.015],[-.118,.092,.116,0,-.025,.02],
   [-.108,.104,.126,0,-.024,.019],[-.072,.115,.143,0,-.016,.017],
   [-.053,.116,.146,0,-.011,.01],[-.051,0,0]
 ],undefined,24,.82)
 const height=[.081,.118,.089,.073,.098][kind]
 const visorFace=(t:number,u:number,layer:number):[number,number,number]=>{
   const a=t*(1.468+2.2*layer)
   const arc=cos(a),edge=t*t
   const hinge=Math.max(0,Math.abs(t)-.727)/.273
   const rounding=1-.78*hinge*hinge
   const span=(height*(1-.41*edge)+layer*2.35)*rounding
   const y=.013+(u-.5)*span+.004*edge
   const bend=(2*u-1)**2*rounding
   const depth=.165+layer*.19-.018*bend
   return [(.125+layer*.24-.008*bend)*sin(a),y,-depth*arc-.014]
 }
 panel(head,pitch,rubber,[0,0,0],26,8,(t,u)=>visorFace(t,u,.012))
 panel(head,diver?nickel:ore,metal,[0,0,-.004],26,8,(t,u)=>visorFace(t,u,.007))
 panel(head,visor,shield,[0,0,-.009],32,10,(t,u)=>visorFace(t,u,.004))
 // Two bonded stripes follow the compound curvature of the helmet, from brow to nape.
 if(!w.compact&&!diver){
   type Row=[number,number,number,number]
   const curve:Row[]=[
      [.054,.115,.134,.006],[.063,.113,.132+taper,.007],[.091,.102,.119+taper,.009],
      [.114,.081,.099,.009],[crown-.01,.059,.071,.007],[crown-.002,.032,.039,0],
   ]
   const line=(t:number,u:number,width:number,x:number):[number,number,number]=>{
     const side=u<.5?-1:1
     const m=1-Math.abs(2*u-1),index=Math.max(0,Math.min(5,Math.floor(m*6)))
     const a=curve[index],b=curve[Math.min(index+1,5)]
     const f=m*6-index
     const ax=t*width+x
     const rx=a[1]+(b[1]-a[1])*f
     const rz=a[2]+(b[2]-a[2])*f
     const centre=a[3]+(b[3]-a[3])*f
     const radial=Math.max(0,1-Math.abs(ax/rx)**(2/.89))**(.89/2)
     const end=index===5?1-f:1
     const y=a[0]+(b[0]-a[0])*f+m*.0019+(index===5?.002*f:0)
     return [ax,y,centre+side*(rz*radial+.0022)*end]
   }
   for(const s of sides){
    const x=(race?.014:.009)*s
    panel(head,kind===3?p.pale:paint,enamel,[0,0,0],4,12,(t,u)=>line(t,u,race?.009:.005,x))
   }
 }
 // Side pivot discs, cheek vents, rear spoiler and an intake grille.
 for(const s of sides){
    puck(head,graphite,carbon,[s*.116,.009,-.018],[.033,.013,.036],right,16)
    puck(head,nickel,chrome,[s*.129,.009,-.018],[.024,.004,.024],right,14)
    puck(head,diver?copper:paint,enamel,[s*.133,.009,-.018],[.019,.005,.019],right,12)
    puck(head,pitch,rubber,[s*.137,.009,-.018],[.009,.003,.009],right,6)
    panel(head,paint,reflector,[0,0,0],8,1,(t,u)=>{
      const angle=.154+.715*(1+s*t)/2
      return [s*.1215*cos(angle)**.89,-.026+angle*.036+u*.012,.004+.148*sin(angle)**.89]
    })
    for(let i=0;i<3;i++)puck(head,pitch,rubber,[s*.115,-.035-i*.011,.016],[.003,.004,.023],[.29,0,1.57],8,.41)
 }
 puck(head,graphite,carbon,[0,-.087,-.157],[.042,.011,.029],[1.37,0,0],14,.49)
 for(let j=0;j<3;j++)puck(head,nickel,metal,[0,-.076-j*.009,-.169],[.028-j*.004,.002,.0016],face,8,.35)
 puck(head,graphite,rubber,[0,-.018,.143],[.054,.01,.021],face,12,.45)
 puck(head,paint,reflector,[0,-.018,.154],[.037,.003,.005],face,10,.37)
 if(!w.compact){
  // The lens edge, chin gasket and recessed side hinges carry their
  // own materials, instead of inheriting the highlight on the shell.
  for(const s of sides){
    panel(head,nickel,chrome,[0,0,-.0103],22,1,(t,u)=>visorFace(t,s>0?.951+.036*u:.029+.028*u,.004))
    panel(head,diver?nickel:paint,reflector,[0,0,-.011],5,1,(t,u)=>visorFace(.71*s+t*.086,.123+u*.026,.004))
    for(const a of [-.54,.48]){
      const angle=a+.152*s
      const x=.12*sin(angle)
      const z=-.147*cos(angle)-.016
      puck(head,pitch,rubber,[x,-.084,z],[.003,.005,.013],[.528,-angle,1.421],8,.476)
    }
    // NACA intake on an actual section of the shell. The lip follows the
    // changing radius of the brow and arches over a recessed black grille.
    const duct=(t:number,u:number,lift:number):[number,number,number]=>{
      const x=s*(.051-u*.003)+t*(.015-.0065*u)
      const y=.092+.022*u+.00198*t*t-.003*t*t*u
      const a=y<.091?0:y<.114?1:2
      const lo=[.063,.091,.114,crown-.01][a]
      const hi=[.091,.114,crown-.01][a]
      const mix=(l:number,r:number)=>l+(r-l)*(y-lo)/(hi-lo)
      const rx=[mix(.113,.102),mix(.102,.081),mix(.081,.059)][a]
      const depth=[mix(.132+taper,.119+taper),mix(.119+taper,.099),mix(.099,.071)][a]
      const z=depth*Math.max(0,1-Math.abs(x/rx)**(2/.89))**(.89/2)
      return [x,y,.009-z-.0021-lift*(1.-.94*t*t)]
    }
    panel(head,pitch,rubber,[0,0,0],5,4,(t,u)=>duct(t,u,.0006))
    panel(head,graphite,carbon,[0,0,0],5,4,(t,u)=>duct(t,.229+.771*u,.011*(1-u*u)+.0001))
    panel(head,ore,metal,[0,0,0],5,1,(t,u)=>duct(t,.227+.053*u,.0113))
    panel(head,graphite,rubber,[0,0,0],5,1,(t,u)=>duct(t,.226,.003+.008*u))
    puck(head,nickel,chrome,[s*.136,.0084,-.018],[.006,.003,.006],right,6)
    w.bar(head,graphite,rubber,[s*.139,.005,-.014],[s*.139,.012,-.022],.00116)
  }
  lathe(head,pitch,rubber,[0,0,0],[
   [-.127,.084,.112,0,-.026,.018],[-.122,.094,.118,0,-.025,.018],[-.113,.101,.122,0,-.025,.018]
  ],undefined,24,.84)
  lathe(head,paint,reflector,[0,0,0],[
   [-.12,.096,.119,0,-.026,.018],[-.116,.1,.121,0,-.026,.018]
  ],undefined,24,.84)
 }
 const tool=w.bone(head,['Visera','Regulador','Frontal','Alerón','Óptica'][kind],0,0,0)
 if(rally||alpine){
   // Peak extends beyond the brow with a curved bill and chamfered perimeter.
   bar(tool,graphite,carbon,[-.11,.07,-.066],[.11,.07,-.066],.014)
   for(const s of sides)bar(tool,paint,enamel,[s*.124,.027,-.03],[s*.105,.078,-.103],.013)
   const shape=(t:number,u:number):[number,number,number]=>[t*(.107+.012*u-.011*u**9),.081+.016*cos(t*1.52)-u*.015-.006*u*t*t,-.069-(1-t*t*.246-t**14*.108)*u*(rally?.162:.112)]
   panel(tool,paint,enamel,[0,0,0],22,5,(t,u)=>shape(t,1-u))
   panel(tool,graphite,carbon,[0,-.007,0],22,5,shape)
   panel(tool,graphite,carbon,[0,0,0],22,1,(t,u)=>{const a=shape(t,1);a[1]-=.007*(1-u);return a})
   for(const s of sides)panel(tool,paint,enamel,[0,0,0],5,1,(t,u)=>{const a=shape(s,.5-s*t*.5);a[1]-=.007*(1-u);return a})
   if(!w.compact){
    for(const s of sides){
     panel(tool,p.tone,carbon,[0,.00062,0],2,5,(t,u)=>shape((.728+.024*t)*s,s===1?1-u:u))
     const bolt=shape(s*.876,.126)
     w.puck(tool,ore,metal,bolt,[.007,.0019,.007],[.055,0,-s*.162],8)
    }
   }
   if(alpine){
     puck(tool,graphite,rubber,[0,.111,-.098],[.049,.021,.022],face,12,.41)
     for(const s of sides){
      puck(tool,ivory,charge,[s*.018,.111,-.119],[.014,.005,.014],face,12)
      if(!w.compact){
       w.hoop(tool,ore,metal,[s*.018,.111,-.12],.015,.0021,face,12)
       puck(tool,nickel,chrome,[s*.018,.111,-.124],[.011,.001,.011],face,12)
       puck(tool,ivory,charge,[s*.018,.111,-.125],[.008,.001,.008],face,10)
      }
     }
   }
 }else if(diver){
   puck(tool,graphite,rubber,[0,-.087,-.159],[.044,.021,.044],face,18)
   puck(tool,nickel,metal,[0,-.087,-.181],[.037,.009,.037],face,18)
   puck(tool,pitch,rubber,[0,-.087,-.191],[.03,.004,.03],face,16)
   puck(tool,copper,metal,[0,-.087,-.196],[.016,.003,.016],face,10)
   for(const s of sides){
     bar(tool,pitch,rubber,[s*.028,-.096,-.167],[s*.108,-.113,-.127],.015)
     bar(tool,pitch,rubber,[s*.108,-.113,-.127],[s*.125,-.096,.008],.015)
     bar(tool,pitch,rubber,[s*.125,-.096,.008],[s*.095,-.076,.092],.014)
     if(!w.compact){
      w.oval(tool,graphite,carbon,[s*.108,-.113,-.127],[.018,.018,.021],undefined,12,5)
      w.oval(tool,pitch,rubber,[s*.125,-.096,.008],[.015,.016,.018],undefined,10,5)
      for(let j=0;j<12;j++){
       const r=(j+1)/14
       puck(tool,j===0||j===11?ore:graphite,j===0||j===11?metal:carbon,[s*(.108+.017*r),-.113+.017*r,-.127+.135*r],[.0166,.0023,.0166],[1.44,.125*s,0],8)
      }
     }
   }
   if(!w.compact){
     w.hoop(tool,graphite,carbon,[0,-.087,-.197],.025,.002,face,24)
     for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      bar(tool,ore,metal,[.016*cos(a),-.087+.016*sin(a),-.194],[.033*cos(a),-.087+.033*sin(a),-.194],.00176)
     }
     puck(tool,graphite,rubber,[0,-.087,-.2],[.011,.002,.011],face,12)
     puck(tool,p.pale,reflector,[0,-.087,-.202],[.004,.003,.004],face,8)
   }
 }else if(race){
   puck(tool,graphite,carbon,[0,.054,.126],[.101,.043,.013],[1.18,0,0],16,.58)
   puck(tool,p.pale,reflector,[0,.071,.162],[.086,.008,.005],face,12,.46)
   for(const s of sides)puck(tool,graphite,carbon,[s*.065,.114,.008],[.024,.013,.056],[.06,0,-s*.44],12,.48)
 }else{
   const q=.132
   puck(tool,p.tone,webbing,[-q,.019,.016],[.044,.023,.056],right,14,.62)
   puck(tool,graphite,carbon,[-q-.021,.019,.018],[.038,.009,.048],right,14,.62)
   for(let j=0;j<3;j++)puck(tool,nickel,metal,[-q-.03,.03-.013*j,.018],[.003,.002,.025],right,8,.35)
   puck(tool,graphite,carbon,[-q,.044,-.052],[.036,.051,.035],face,14,.41)
   puck(tool,nickel,metal,[-q,.044,-.105],[.029,.008,.029],face,14)
   puck(tool,'#183c46',glass,[-q,.044,-.114],[.024,.004,.024],face,14)
   puck(tool,ivory,charge,[-q,.023,-.117],[.005,.004,.005],face,8)
   if(!w.compact){
     w.hoop(tool,ore,carbon,[-q,.044,-.118],.019,.0021,face,20)
     w.hoop(tool,nickel,metal,[-q,.044,-.119],.012,.0013,face,16)
     w.oval(tool,'#113a55',glass,[-q,.044,-.118],[.011,.011,.007],undefined,16,6)
     for(let j=0;j<4;j++)puck(tool,j===3?paint:graphite,carbon,[-q,.044,-.066-.007*j],[.038,.0016,.037],face,14,.432)
     w.bar(tool,nickel,metal,[-q-.021,.068,-.102],[-q+.022,.068,-.102],.0021)
   }
 }
 return {kind,update(t:number,dt:number,pace:number,air:number,power:number,roll:number,flourish:number){
   const b=.01*pace*sin(16*t)+air*.05
   tool.rotation.x=kind===4?-.024*power-.056*flourish:.01*flourish+b*.29
   tool.rotation.z=roll*-.09
 }}
}
