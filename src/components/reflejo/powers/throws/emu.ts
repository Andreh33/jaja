import * as T from 'three'
import {Cast,random,cos,sin,max,tau,type Vec} from './kit'

/** Striding emu, +Z forward. Separate neck, beak, tibias, hocks and toes. */
export function avian(){
 const root=new T.Group()
 root.name='Granja Orea · Emú'
 const r=random(193)
 const body=new Cast()
 body.oval('#47382d',[0,.03,0],[.345,.435,.684],[-.186,0,0],24)
 body.oval('#6c5642',[0,.081,.249],[.307,.415,.43],[-.186,0,0],18)
 const mantle=['#463325','#785736','#9c7951','#4a3524','#61472f','#8f7455']
 // A double layer of narrow trailing feathers around the flanks and rump.
 for(let i=0;i<152;i++){
  const a=i*2.399963, v=r()*1.71-.88
  const side=Math.sqrt(1-v*v)
  const x=.317*cos(a)*side,y=.04+.409*sin(a)*side+v*.108,z=v*.65
  const factor=.8+r()*.4
  const col=mantle[Math.floor(r()*mantle.length)]
  const end:Vec=[x*1.14,y-.068-r()*.102,z-.183*factor]
  body.tube(col,[x*.94,y+.036,z+.076],end,.046*factor,.005,5)
  if(i%3===0)body.tube('#c3a37c',[x*1.074,y-.019,z-.017],end,.009,.002,4)
 }
 const torso=body.mesh('Manto de plumas')
 torso.position.y=1.066
 root.add(torso)
 const neck=new Cast()
 const nodes:Vec[]=[[0,-.045,0],[0,.145,.12],[0,.292,.217],[0,.518,.233],[0,.659,.267],[0,.756,.356]]
 const radii=[.178,.144,.101,.082,.077,.081]
 for(let i=1;i<nodes.length;i++){
  neck.tube(i<3?'#3e3224':'#254343',nodes[i-1],nodes[i],radii[i-1],radii[i],14)
  neck.oval(i<2?'#443322':'#223837',nodes[i],[radii[i],radii[i],radii[i]])
 }
 for(let i=0;i<41;i++){
  const t=r(),a=i*2.399
  const x=.092*cos(a),z=.196+.081*t+.095*sin(a)
  neck.tube(i%3===0?'#344344':'#202621',[x,.284+.362*t,z],[x*1.22,.161+.334*t,z-.061],.016,.002,4)
 }
 for(const s of [-1,1]){
  neck.oval('#497b79',[s*.059,.546,.269],[.026,.144,.047],[-.135,0,0])
  neck.oval('#2f5e61',[s*.048,.407,.277],[.031,.106,.049],[.106,0,0])
 }
 const neckPose=neck.mesh('Cuello')
 neckPose.position.set(0,.15,.37)
 torso.add(neckPose)
 const head=new Cast()
 head.oval('#24231d',[0,0,0],[.111,.118,.165],[-.08,0,0],16)
 head.oval('#31291f',[0,.061,-.03],[.107,.097,.138],undefined,14)
 for(let i=0;i<32;i++){
  const a=r()*tau,x=.102*cos(a)
  head.tube(i%2?'#3e3524':'#1f221d',[x*.9,.061,.099*sin(a)],[x,.11+r()*.055,-.066+.096*sin(a)],.014,.001,4)
 }
 for(const s of [-1,1]){
  head.oval('#996c43',[s*.098,.031,.042],[.021,.046,.048])
  head.oval('#d18c32',[s*.11,.037,.053],[.019,.032,.029])
  head.oval('#121110',[s*.121,.037,.058],[.014,.023,.022])
  head.oval('#fff3c9',[s*.133,.047,.061],[.004,.006,.005])
  head.tube('#201e19',[s*.107,.068,.084],[s*.089,.082,-.024],.012,.02)
  head.oval('#6d6a53',[s*.071,-.014,.089],[.025,.028,.052])
 }
 head.tube('#52422d',[0,-.001,.096],[0,-.04,.297],.062,.009,14)
 head.tube('#a08a60',[0,.037,.125],[0,-.036,.291],.022,.004,9)
 head.oval('#161716',[0,-.047,.182],[.044,.012,.114],[.12,0,0])
 for(const s of [-1,1])head.oval('#151513',[s*.026,.022,.146],[.009,.008,.021],[.2,0,0])
 const face=head.mesh('Cabeza y pico')
 face.position.copy(new T.Vector3(...nodes[5]))
 neckPose.add(face)
 const jaw=new Cast()
 jaw.tube('#765334',[0,0,0],[0,.011,.179],.036,.009)
 const mouth=jaw.mesh('Mandíbula')
 mouth.position.set(0,-.066,.099)
 face.add(mouth)
 const legs=[-1,1].map(s=>{
  const upper=new Cast(),lower=new Cast()
  upper.oval('#4a3428',[0,-.084,.018],[.128,.237,.153],[.32,0,0],12)
  upper.tube('#584732',[0,-.126,0],[0,-.395,-.145],.063,.033)
  upper.oval('#675543',[0,-.397,-.146],[.042,.046,.038])
  const thigh=upper.mesh('Muslo del emú '+s)
  thigh.position.set(.165*s,-.224,.035)
  lower.tube('#92816a',[0,0,0],[0,-.406,.137],.031,.024)
  for(let i=0;i<11;i++){
   const h=i/12
   lower.tube('#5b523e',[0,-.39*h,.135*h],[0,-.39*h-.006,.135*h+.002],.032-h*.005)
  }
  for(const toe of [-1,0,1]){
   const end:Vec=[toe*.076,-.416,.31-.036*Math.abs(toe)]
   lower.tube('#86745d',[0,-.408,.147],end,.026,.012)
   lower.tube('#302823',end,[end[0]*1.18,-.432,end[2]+.051],.014,.002)
  }
  const shin=lower.mesh('Tarso de tres dedos '+s)
  shin.position.set(0,-.397,-.146)
  thigh.add(shin);torso.add(thigh)
  return {s,thigh,shin}
 })
 return {root,move(t:number,flight:number,bump:number){
  const step=t*14.1
  const run=1-bump
  torso.position.y=1.066+.047*Math.abs(sin(step))*run-.099*bump+flight*.036
  torso.rotation.set(.012+.031*cos(step*2)*run+.31*bump,0,.032*cos(step)*run)
  neckPose.rotation.x=.107+.116*sin(step*2+.49)*run+.99*bump
  face.rotation.x=-.062+.068*cos(step*2)-.76*bump
  face.rotation.y=.108*sin(t*4.6)*(1-bump)
  mouth.rotation.x=.039+.56*bump+.052*max(0,sin(t*12))
  for(const {s,thigh,shin} of legs){
   thigh.rotation.x=s*cos(step)*.619*run-.2*flight-.17*bump
   shin.rotation.x=max(0,s*sin(step))*.79*run+.31*flight-.29*bump
  }
 }}
}
