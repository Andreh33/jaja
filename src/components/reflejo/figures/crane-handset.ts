import * as T from 'three'
import {H,TAU,workshop,ivory,enamel,metal,rubber,chrome,lamp,glass,carbon} from './kiln'
import type {glove} from './hand'

export type CraneInput={turn:number;lift:number;hold:boolean}
type Glove=ReturnType<typeof glove>
const gold='#f5b52a',edge='#ef8d17',black='#17191c',trim='#393e40',steel='#a99e8e',red='#cd2114'
const clamp=T.MathUtils.clamp
const damping=T.MathUtils.damp

/** Portable two-axis crane remote. All dimensions in metres. The gimbals
 * and wrists share pivot transforms so the palms stay on the grips when
 * turning and lifting at once. One preallocated mesh, no per-frame baking. */
export function craneHandset(parent:T.Group,mobile:boolean){
 const w=workshop(mobile)
 const body=w.bone(w.rig,'Emisora')
 const radius=.094
 const pivots=[w.bone(body,'Giro',-radius,.029),w.bone(body,'Izado',radius,.029)]
 const magnet=w.bone(body,'Electroimán',0,.036,.027)
 const lampOn=w.bone(body,'Testigo',0,.047,-.045)

 w.lathe(body,gold,enamel,[0,0,0],[
  [-.048,0,0],[-.048,.147,.068],[-.041,.156,.074],[-.004,.163,.077],
  [.014,.161,.077],[.024,.154,.073],[.026,.144,.065],[.026,0,0]
 ],undefined,32,.165)
 w.puck(body,black,rubber,[0,-.041,0],[.158,.006,.076],undefined,30,.19)
 w.puck(body,trim,carbon,[0,-.006,0],[.165,.005,.079],undefined,30,.19)
 w.puck(body,edge,enamel,[0,.019,0],[.159,.002,.075],undefined,30,.19)
 w.puck(body,trim,metal,[0,.0265,0],[.144,.0017,.06],undefined,32,.17)

 for(let i=0;i<2;i++){
  const s=i?1:-1,x=s*radius,b=pivots[i]
  for(const z of [-.055,.055]){
   w.puck(body,steel,chrome,[s*.132,.0285,z],[.0035,.0013,.0035],undefined,10)
   w.bar(body,black,rubber,[s*.132-.0018,.0299,z-.0005],[s*.132+.0018,.0299,z+.0005],.00049)
  }
  // Tubular guard rails with rubber elbows and high-visibility sleeves.
  const a=s*.15
  w.bar(body,black,rubber,[a,.015,-.053],[a,.084,-.067],.007)
  w.bar(body,black,rubber,[a,.083,-.067],[a,.085,.043],.007)
  w.bar(body,gold,enamel,[a,.0832,-.048],[a,.0848,.029],.0078)
  w.bar(body,black,rubber,[a,.085,.043],[a,.017,.056],.007)
  w.oval(body,black,rubber,[a,.083,-.067],[.007,.007,.007])
  w.oval(body,black,rubber,[a,.085,.043],[.007,.007,.007])
  w.puck(body,black,rubber,[x,.031,0],[.046,.003,.046],undefined,24)
  w.puck(body,steel,chrome,[x,.033,0],[.041,.002,.041],undefined,24)
  for(let j=0;j<4;j++){
   const y=.009+j*.0057,d=.037-j*.006
   w.puck(b,black,rubber,[0,y,0],[d,.004,d],undefined,19)
  }
  w.puck(b,steel,chrome,[0,.038,0],[.007,.019,.007],undefined,16)
  w.lathe(b,black,rubber,[0,0,0],[
   [.044,0,0],[.044,.021,.021],[.051,.022,.021],[.059,.018,.017],
   [.094,.016,.018],[.116,.019,.02],[.129,.018,.02],[.134,.014,.017],[.134,0,0]
  ],undefined,18,.89)
  for(let j=0;j<7;j++){
   w.puck(b,trim,rubber,[0,.059+j*.0089,0],[.0185,.0012,.0189],undefined,12)
  }
  w.puck(b,gold,enamel,[0,.122,0],[.0198,.003,.0208],undefined,16)
  w.puck(b,trim,metal,[0,.135,0],[.014,.003,.015],undefined,16)
  w.puck(b,i?gold:red,enamel,[0,.139,0],[.011,.003,.011],undefined,16)

  // Axis indicators and ribbed backing.
  for(let j=-2;j<=2;j++){
   const z=.049+j*.0026
   w.bar(body,steel,metal,[x-.02,.029,z],[x+.02,.029,z],.00068)
  }
  for(const side of [-1,1]){
   const u=side*.013
   w.bar(body,ivory,enamel,[x+u,.029,-.05],[x+u-side*.0065,.029,-.055],.001)
   w.bar(body,ivory,enamel,[x+u,.029,-.05],[x+u-side*.0065,.029,-.045],.001)
  }
 }
 w.bar(body,black,rubber,[-.042,.006,-.074],[-.054,.031,-.138],.007)
 w.bar(body,trim,carbon,[-.053,.03,-.138],[-.054,.032,-.143],.0071)

 // Red mushroom switch and the magnetic interlock with a real
 // retracting indicator. No text sprites or world-facing labels.
 w.puck(body,gold,enamel,[0,.031,.027],[.026,.003,.026],undefined,27)
 w.puck(body,black,rubber,[0,.035,.027],[.021,.003,.021],undefined,24)
 w.lathe(magnet,red,enamel,[0,0,0],[
  [0,0,0],[0,.013,.013],[.012,.013,.013],[.013,.018,.018],
  [.015,.021,.021],[.021,.021,.021],[.024,.019,.019],[.026,0,0]
 ],undefined,28)
 w.puck(body,black,rubber,[0,.03,-.034],[.039,.002,.025],undefined,26,.169)
 w.puck(body,'#13252a',glass,[0,.033,-.034],[.037,.001,.022],undefined,26,.23)
 w.puck(body,'#512611',glass,[0,.035,-.045],[.004,.001,.004],undefined,14)
 w.puck(lampOn,'#a8ffe1',lamp,[0,0,0],[.004,.001,.004],undefined,14)
 for(let j=0;j<9;j++){
  const a=(j-4)*TAU/24
  const p=(r:number):[number,number,number]=>[Math.sin(a)*r,.035,-.016-Math.cos(a)*r]
  w.bar(body,j<7?'#c2ffdf':'#fe874e',lamp,p(.028),p(.032),.00087)
 }
 const needle=w.bone(body,'Carga',0,.036,-.018)
 w.bar(needle,gold,lamp,[0,0,0],[0,0,-.026],.00084)
 w.puck(needle,steel,chrome,[0,.001,0],[.0024,.001,.0024],undefined,8)
 const cast=w.fire()
 const mesh=cast.root.getObjectByName('Traje') as T.SkinnedMesh
 mesh.name='Radiocontrol'
 mesh.layers.set(2);mesh.castShadow=false;mesh.frustumCulled=false
 // The controller reuses the already compiled glove program and lighting.
 const source=parent.getObjectByName('Traje') as T.SkinnedMesh
 mesh.material=source.material
 cast.root.visible=false
 parent.add(cast.root)
 const grip=new T.Vector3(),post=new T.Quaternion(),twist=new T.Quaternion(),rot=new T.Euler()
 let reveal=0,turn=0,lift=0,hold=0
 function reset(){
  cast.root.visible=false
  reveal=turn=lift=hold=0
 }
 return {
  reset,
  update(dt:number,time:number,input:CraneInput|undefined,portrait:boolean,x:number,y:number,depth:number,arms:Glove[]){
   if(!input&&reveal===0)return
   reveal=clamp(reveal+dt*(input?3.5:-4.8),0,1)
   if(!reveal){reset();return}
   cast.root.visible=true
   turn=damping(turn,clamp(input?.turn??0,-1,1),13,dt)
   lift=damping(lift,clamp(input?.lift??0,-1,1),13,dt)
   hold=damping(hold,input?.hold?1:0,26,dt)
   const ease=reveal*reveal*(3-2*reveal)
   const scale=Math.min(.912,x/.237,y/.327)
   body.position.set(0,-y*(portrait?.877:.855)+.0023*Math.sin(time*2.7)-(1-ease)*scale*.241,-depth)
   body.rotation.set(.364+.047*lift,.062*turn,-.055*turn+.004*Math.sin(time*2.4),'YXZ')
   body.scale.setScalar(scale)
   pivots[0].rotation.z=-turn*.338
   pivots[1].rotation.x=-lift*.326
   magnet.position.y=.036-.007*hold
   lampOn.position.y=.029+.007*hold
   needle.rotation.y=.716-1.014*hold-.244*Math.abs(lift)-.147*Math.abs(turn)
   for(let i=0;i<2;i++){
    const s=i?1:-1,pivot=pivots[i]
    const {arm,hand,digits}=arms[i]
    grip.set(s*.03603,.08599,.07907).applyQuaternion(pivot.quaternion).add(pivot.position)
    grip.multiplyScalar(scale).applyQuaternion(body.quaternion).add(body.position)
    arm.position.lerp(grip,ease)
    post.copy(body.quaternion).multiply(pivot.quaternion)
    post.multiply(twist.setFromEuler(rot.set(-H,s*1.35,0,'XYZ')))
    arm.quaternion.slerp(post,ease)
    hand.quaternion.slerp(twist.setFromEuler(rot.set(-.04419,s*.19102,s*.04646)),ease)
    arm.scale.lerp(grip.setScalar(scale),ease)
    for(const f of digits)f.grip(ease)
   }
  },
  dispose:cast.dispose
 }
}
