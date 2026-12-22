import * as T from 'three'
import {workshop,H,TAU,metal,chrome,enamel,lamp,rubber,type Kiln} from '../figures/kiln'
import {glove} from '../figures/hand'

type Point=[number,number,number]
const along:Point=[H,0,0],side:Point=[0,0,-H]
const blue='#283542',steel='#727879',brass='#e0aa51',dark='#13171b',walnut='#98522c'
const bead:Point=[0,.035,-.681]
const {sin,cos,min,max,exp,PI}=Math
const smooth=T.MathUtils.smoothstep
const pulse=(t:number,a:number,b:number,c:number,d:number)=>smooth(t,a,b)*(1-smooth(t,c,d))
const grain=(x:number,y:number,z:number)=>{
 const cut=603*y+74*x+9*sin(17*z+63*x)+2*sin(z*31+y*74)
 return .23+.19*sin(cut)+.14*sin(cut*2.7+17*z)
}

// Two separate blued barrels, polished breech rims and a raised, serrated
// centre rib. The hinge below the chambers is the origin of the fore-end.
function foreEnd(w:Kiln,hinge:T.Bone){
 for(const s of [-1,1]){
  const x=s*.0143
  w.lathe(hinge,blue,metal,[x,.018,0],[
   [-.695,0,0],[-.695,.0112,.0112],[-.691,.0117,.0117],
   [-.175,.0126,.0126],[-.082,.0141,.0141],[.044,.0142,.0142],
   [.046,.0134,.0134],[.046,0,0],
  ],along,32)
  w.hoop(hinge,steel,chrome,[x,.018,.046],.0128,.0014,along,24)
  w.puck(hinge,'#0c0a08',rubber,[x,.018,.0464],[.0118,.0005,.0118],along,24)
  w.hoop(hinge,'#565956',metal,[x,.018,-.073],.01425,.00042,along,20)
  w.hoop(hinge,brass,metal,[x,.018,-.068],.01425,.00036,along,20)
  w.puck(hinge,steel,chrome,[s*.029,0,0],[.008,.0018,.008],side,18)
 }
 w.bar(hinge,blue,metal,[0,.029,-.695],[0,.032,.044],.005,.0028,true)
 const steps=w.compact?20:52
 for(let i=0;i<steps;i++){
  const z=-.361+.398*i/steps,y=.0333+.004*z
  w.bar(hinge,'#535653',metal,[-.0045,y,z],[.0045,y,z+.001],.00052)
 }
 w.oval(hinge,brass,lamp,bead,[.0033,.0036,.0032])
 w.inset(hinge,()=>w.lathe(hinge,walnut,enamel,[0,-.008,0],[
  [-.247,0,0],[-.239,.017,.012],[-.221,.023,.016],[-.178,.026,.0165],
  [-.132,.026,.017],[-.078,.026,.018],[-.024,.027,.016],[.012,.025,.014],[.014,0,0],
 ],along,24,.69),'#431d10',grain)
 w.puck(hinge,blue,metal,[0,-.025,-.104],[.007,.002,.049],undefined,14,.71)
}

function stock(w:Kiln,body:T.Bone){
 w.inset(body,()=>w.lathe(body,walnut,enamel,[0,0,0],[
  [.119,0,0],[.121,.022,.021,0,.011],[.14,.02,.023,0,.014],
  [.154,.019,.027,0,.024],[.166,.021,.027,0,.029],[.184,.02,.026,0,.035],
  [.202,.021,.023,0,.035],[.227,.023,.032,0,.038],[.244,.025,.04,0,.036],
  [.275,.027,.043,0,.034],[.31,.028,.052,0,.04],[.406,.029,.065,0,.058],[.406,0,0],
 ],along,26,.76),'#3e1a12',grain)
 w.puck(body,dark,rubber,[0,-.058,.41],[.029,.007,.065],along,24,.68)
 w.puck(body,steel,metal,[0,-.001,.081],[.027,.023,.047],undefined,22,.35)
 w.puck(body,blue,metal,[0,-.011,.032],[.029,.012,.033],undefined,20,.55)
 w.puck(body,blue,metal,[0,.012,.058],[.027,.018,.011],undefined,18,.61)
 w.puck(body,blue,metal,[0,.022,.09],[.013,.002,.036],undefined,18,.42)
 w.oval(body,brass,metal,[0,.024,.073],[.006,.002,.006])
 w.puck(body,blue,metal,[0,.025,.101],[.007,.0025,.015],undefined,16,.47)
 for(let i=0;i<6;i++)w.bar(body,steel,metal,[-.006,.0276,.094+i*.003],[.006,.0276,.094+i*.003],.00039)
 for(const s of [-1,1]){
  // Leaf filigree and small inset pins along the lock plates.
  const x=.0272*s
  w.puck(body,'#454e52',metal,[x,0,.082],[.018,.001,.04],side,20,.56)
  for(const z of [.054,.11])w.puck(body,brass,chrome,[x*1.057,.001,z],[.0036,.001,.0036],side,12)
  w.bar(body,brass,metal,[x*1.048,-.008,.06],[x*1.048,.007,.104],.00055)
  for(let i=0;i<6;i++){
   const y=-.006+i*.0022,z=.064+i*.006
   w.bar(body,brass,metal,[x*1.049,y,z],[x*1.049,y+(i%2?.006:-.004),z+.003],.00085)
  }
  w.bar(body,brass,metal,[s*.011,.0229,.064],[s*.011,.0229,.113],.00064)
 }
 const arc=(t:number):Point=>[0,-.021-.027*sin(t),.1+.034*cos(t)]
 for(let i=0;i<16;i++)w.bar(body,blue,metal,arc(i*PI/16),arc((i+1)*PI/16),.002,.005,true)
 for(const z of [.093,.107])w.bar(body,brass,metal,[0,-.02,z],[0,-.039,z+.005],.0023)
}

function shell(w:Kiln,b:T.Bone){
 w.puck(b,'#ba3020',enamel,[0,0,-.033],[.011,.031,.011],along,20)
 w.puck(b,brass,metal,[0,0,-.007],[.0116,.007,.0116],along,22)
 w.puck(b,'#f3c76e',metal,[0,0,0],[.0124,.001,.0124],along,24)
 w.hoop(b,'#663520',metal,[0,0,.001],.004,.00065,along,14)
 w.puck(b,steel,chrome,[0,0,.0015],[.0033,.0006,.0033],along,12)
}

/** One skinned draw for the gloves, shotgun, flash and both pairs of cases.
 * The parent owns ammunition and timing. Reload accepts normalized progress. */
export function shotgun(camera:T.PerspectiveCamera,mobile:boolean){
 const w=workshop(mobile)
 const body=w.bone(w.rig,'Báscula'),hinge=w.bone(body,'Cañones paralelos')
 stock(w,body);foreEnd(w,hinge)
 const old=[-1,1].map(s=>w.bone(hinge,'Vaina '+s))
 const fresh=[-1,1].map(s=>w.bone(hinge,'Cartucho '+s))
 for(const b of [...old,...fresh])shell(w,b)
 const flash=w.bone(hinge,'Fogonazo')
 w.oval(flash,'#ffecb3',lamp,[0,0,-.059],[.032,.032,.096])
 for(let i=0;i<11;i++){
  const a=TAU*i/11,r=.05+.023*sin(i*1.7)
  const p:Point=[r*cos(a),r*sin(a),-.13+.068*cos(7*i)]
  const b:Point=[.021*cos(a+.83),.021*sin(a+.83),-.028]
  w.sheet(flash,'#ff9739',lamp,[0,0,0],p,b)
  w.sheet(flash,'#ffbd50',lamp,[0,0,0],b,p)
 }
 const left=glove(w,'#546047',-1,2),right=glove(w,'#546047',1,2)
 hinge.add(left.arm);body.add(right.arm)
 const view=w.fire(1.7)
 view.tint.value.set('#767b53')
 view.root.name='Caza · Paralela';view.root.visible=false;view.root.renderOrder=32
 view.root.traverse(node=>{
  if(!(node instanceof T.Mesh))return
  node.layers.set(2);node.castShadow=false;node.frustumCulled=false
  const m=node.material as T.MeshStandardMaterial
  m.defines={...m.defines,FIELD_GAUNTLET:1}
  const previous=m.onBeforeCompile
  m.onBeforeCompile=(shader,renderer)=>{
   previous.call(m,shader,renderer)
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n gl_Position.z=mix(-gl_Position.w,gl_Position.z,.024);')
  }
  m.customProgramCacheKey=()=> 'first-view-04'
 })
 camera.layers.enable(2);camera.add(view.root)
 const turn=new T.Euler(),twist=new T.Quaternion(),reach=new T.Vector3()
 let t=0,timeAfter=2,walk=0,aim=0,phase=0,count=0,loading=false
 function update(dt:number,visible:boolean,walking:boolean,crouched:boolean,reloading:number,sight=0){
  view.root.visible=visible
  if(!visible){timeAfter=2;walk=0;loading=false;count=0;return}
  dt=min(.1,max(0,dt));t+=dt
  if(loading&&!reloading)count=0
  loading=reloading>0
  walk=T.MathUtils.damp(walk,walking?1:0,10,dt)
  aim=T.MathUtils.damp(aim,crouched?1:0,9,dt)
  phase+=dt*(crouched?6.2:9.6)*walk
  const r=T.MathUtils.clamp(reloading,0,1)
  const show=pulse(r,0,.235,.765,1),open=pulse(r,.065,.285,.76,.949)
  const reachLoad=pulse(r,.19,.433,.663,.862)
  const insert=smooth(r,.427,.676),eject=smooth(r,.237,.483)
  const kick=exp(-12*timeAfter)*cos(16*timeAfter)
  const plume=max(.0001,1-15*timeAfter)
  const slim=min(1,camera.aspect),breath=.003*sin(t*2.36),sway=walk*(1-.64*aim)
  const scale=(.8+.2*slim)*(1-.095*show)
  // Raise the rib into view. The brass bead lies on the camera ray at full
  // aim, regardless of portrait scaling, crouch or gait. Keep the recoil.
  const hip=1-sight,tilt=.013,height=scale*(bead[1]*cos(tilt)-bead[2]*sin(tilt))
  body.position.set(((.123-.077*aim-.1*show)*slim+.009*sway*sin(phase))*hip,
    (-.149+.067*aim+.074*show+breath+.005*sway*cos(2*phase))*hip-height*sight+.006*kick,
    -.425-.09*show+.048*kick)
  body.rotation.set((.111-.078*aim)*hip+tilt*sight+.099*kick+.18*open,
   ((.176-.116*aim)*slim-.187*show)*hip,(-.064+.048*aim+.298*show+.02*sway*sin(phase))*hip,'YXZ')
  body.scale.setScalar(scale)
  hinge.rotation.x=-.83*open
  flash.position.set(count%2?.0143:-.0143,.018,-.696)
  flash.rotation.z=count*2.14;flash.scale.setScalar(plume)
  view.pulse.value=.05+.86*plume
  for(let i=0;i<2;i++){
   const s=i?1:-1,b=old[i],c=fresh[i]
   // Spent hulls are expelled as the action opens. On partial reload,
   // leave the unfired cartridge seated and replace only the spent one.
   const spent=i?count>=1:count>=2
   const u=spent?eject:0
   b.position.set(s*(.0143+.123*u),.018+.241*u-.498*u*u,.049+.303*u)
   b.rotation.set(-u*6.2,s*u*4.3,0)
   b.scale.setScalar(spent&&u>=.993?.0001:1)
   c.position.set(s*.0143+.08*(1-insert),.018-.016*(1-insert),.049+.169*(1-insert))
   c.rotation.y=.264*(1-insert)
   c.scale.setScalar(spent?max(.0001,smooth(r,.319,.414)):.0001)
  }
  for(const a of [left,right]){
   const support=a===left,s=support?-1:1
   const handover=support?0:reachLoad
   const {arm,hand,digits}=a
   arm.position.set(s*.037,support?-.026:-.038,support?-.073:.228)
   if(handover){
    reach.copy(fresh[1].position);reach.x+=.035;reach.y-=.036;reach.z+=.081
    arm.position.lerp(reach.applyQuaternion(hinge.quaternion),handover)
   }
   arm.rotation.set(-H,s*1.35,0)
   if(handover)arm.quaternion.premultiply(twist.identity().slerp(hinge.quaternion,handover))
   hand.rotation.set(-.044,s*.191,s*.046)
   twist.setFromEuler(turn.set(support?.275:.169*handover,0,s*(support?.591:.11+.385*handover)))
   arm.quaternion.multiply(twist)
   hand.quaternion.premultiply(twist.invert())
   for(const f of digits){
    f.flex(.19,.79,support?0:plume,0,0)
    f.grip(1-.38*handover)
   }
  }
  timeAfter+=dt
 }
 return {
  update,
  fire(){timeAfter=0;count=min(2,count+1)},
  dispose(){view.dispose()}
 }
}
