import {Casting,type Vec} from './casting'
import {profile} from '../../district/vehicles-kit'
// Navy Ruder E from the Zona Sport product gallery. Heel loop, dark
// laces, silver side embroidery, white sculpted foam and red heel slash.
const red='#ed483d',navy='#1e3244',ink='#1b2b3c',lining='#151d22',royal='#283747',
 pearl='#f8f6f5',rubber='#d7dce2',fog='#768b9b',lace='#253041'

const toe=profile([[-1,.05],[-.945,.162],[-.796,.277],[-.619,.301],[-.33,.263],[-.094,.262],[.278,.332],[.602,.36],[.801,.291],[.939,.168],[1,.018]])
const rise=profile([[-1,.297],[-.939,.697],[-.854,.792],[-.607,.743],[-.523,.686],[-.424,.619],[-.297,.702],[-.23,.769],[-.129,.745],[.071,.605],[.241,.471],[.394,.389],[.607,.359],[.873,.292],[.965,.217],[1,.184]])
const sole=profile([[-1,.083],[-.7,.015],[-.404,.014],[-.238,.066],[-.092,.039],[.229,.018],[.579,.015],[.81,.071],[.941,.111],[1,.155]])
const mid=profile([[-1,.211],[-.83,.206],[-.423,.197],[-.231,.201],[-.033,.181],[.263,.141],[.612,.126],[.811,.136],[1,.183]])
const shift=profile([[-1,-.013],[-.513,-.024],[-.171,-.032],[.225,.015],[.587,.039],[1,.091]])
const collar=profile([[-.95,0],[-.867,.583],[-.719,.771],[-.547,.77],[-.363,.673],[-.27,.421],[-.214,0]])

function foot(x:number,v:number,s:number,r=0):Vec{
 const curve=Math.max(0,1-v**3)
 const width=toe(x)*Math.pow(curve,.431)*(.962-.063*Math.sin(v*Math.PI))
 const h=mid(x)+(rise(x)-mid(x))*v
 const offset=x<-.9?.049*Math.sin((x+1)*Math.PI*5)*v:0
 return [x+offset,h,shift(x)+s*(width+r)]
}

function base(c:Casting,detail:boolean){
 const n=detail?43:23
 for(const s of [-1,1]){
  const panel=(x:number,v:number,r=0):Vec=>{
   const a=sole(x),b=mid(x)
   const z=toe(x)*(1.021+.042*Math.sin(Math.PI*v))+.014
   return [x,a+(b-a)*v,shift(x)+s*(z+r)]
  }
  c.panel(n,2,(u,v)=>panel(u*2-1,v*.21),rubber,s<0)
  c.panel(n,5,(u,v)=>panel(u*2-1,.21+.79*v),pearl,s<0)
  c.panel(n,1,(u,v)=>panel(u*2-1,.769+v*.056,.001),fog,s<0)
  c.panel(n,1,(u,v)=>{
   const x=u*2-1,a=panel(x,1),b=foot(x,0,s)
   return [x,a[1]+.002*v,a[2]+(b[2]-a[2])*v]
  },pearl,s<0)
  c.panel(16,3,(u,v)=>{
   const x=-.964+.894*u
   const y=.374+.166*u+.09*v+.146*Math.sin(u*9.36)
   return panel(x,y,.007)
  },rubber,s<0)
  if(detail){
   for(let j=0;j<13;j++){
    const x=-.884+j*.138
    c.block([x,sole(x)-.006,shift(x)+s*toe(x)*.549],[.107,.023,toe(x)*.744],rubber,.008,[0,.171*s,.05])
   }
   for(let j=0;j<24;j++){
    const i=-.831+.068*j
    c.line([panel(i,.277,.002),panel(i-.019,.433,.007),panel(i-.021,.589,.006)],.0025,rubber,2)
   }
  }
 }
 c.panel(n,1,(u,v)=>{const x=u*2-1;return [x,sole(x),shift(x)+(v*2-1)*(toe(x)*1.023+.014)]},rubber)
}

function wrap(c:Casting,s:number,detail:boolean){
 const face=(x:number,v:number,d=.011)=>foot(x,v,s,d)
 // Forged heel cup, stitched toe cap and reinforcement below the eyelets.
 c.panel(detail?24:12,7,(u,v)=>face(-1+1.997*u,.009+.145*v+.087*Math.sin(u*5.19)**2),ink,s<0)
 c.panel(13,5,(u,v)=>{
  const x=-.961+.561*u-.039*v
  return face(x,.077+v*(.682-.447*u)+.079*u,.015)
 },royal,s<0)
 c.panel(16,3,(u,v)=>{
  const x=.467+.531*u
  return face(x,.047+(.137+.747*u*u)*v,.011)
 },ink,s<0)
 c.panel(13,4,(u,v)=>{
  const x=-.306+.69*u+.021*v
  return face(x,.706+.185*v+.064*u,.009)
 },royal,s<0)
 c.panel(13,2,(u,v)=>{
  const x=-.842+.397*u
  return face(x,.829+.104*v-.083*u,.011)
 },navy,s<0)
 // Trace the double outline against the curved side rather than a flat sticker.
 const emblem=[[-.163,.741],[-.054,.744],[.064,.659],[.168,.537],[.229,.39],[.206,.312],[.112,.276],[-.016,.299],[-.061,.308],[-.053,.257],[-.166,.344],[-.204,.455],[-.113,.404],[.006,.399],[.073,.458],[.064,.531],[-.004,.613],[-.122,.681],[-.163,.741]]
 const logo=(k:number)=>emblem.map(([x,v])=>face(-.126+k*x,.461+(v-.472)*k,.012))
 c.line(logo(.781),.006,'#d7e4ea',33,true)
 c.line(logo(.739),.0025,'#8294a8',33,true)
 c.panel(14,1,(u,v)=>face(-.873+.363*u,.589-.297*u+.062*v,.02),red,s<0)
 if(!detail)return
 for(let j=0;j<33;j++){
  const base=j/33
  const p=(u:number)=>face(-.864+u*1.737,.17+.076*Math.sin(u*4.68)**2,.022)
  c.line([p(base),p(base+.018)],.003,fog,1)
 }
 for(let j=0;j<6;j++){
  const x=.331+j*.071
  for(let k=0;k<4;k++){
   const h=.412+k*.119
   const [a,b,d]=face(x+k*.012,h,.003)
   c.ball([a,b,d],[.012,.006,.007],lining,[0,0,.33],6)
  }
 }
 // Alternating thread direction on small panels at the ball of the foot.
 for(let i=0;i<11;i++){
  const x=.327+i*.043
  for(let j=0;j<4;j++){
   const h=.271+j*.109
   c.line([face(x,h,.007),face(x+.016,h+.029,.007)],.0018,'#71808c',1)
  }
 }
}

function laces(c:Casting,detail:boolean){
 for(let j=0;j<6;j++){
  const x=-.244+j*.103
  for(const s of [-1,1]){
   const [u,v,w]=foot(x,.849,s,.011)
   c.ball([u,v,w],[.032,.024,.016],j<1?fog:ink,[0,0,.21],8)
   const dx=.01*s
   const mid=x+.052+dx
   const end=foot(x+.096,.856,-s,.015)
   c.line([[u,v,w+.013*s],[u+.034,v+.019,w-.015*s],[mid,rise(mid)+.007+.004*s,shift(mid)],end],.013,lace,detail?14:7)
  }
 }
 if(!detail)return
 for(const s of [-1,1]){
  c.line([[-.18,.789,.023*s],[-.178,.831,.12*s],[-.109,.827,.184*s],[-.096,.796,.121*s],[-.18,.789,.023*s]],.009,lace,19)
  c.line([[-.164,.791,.021*s],[-.139,.76,.213*s],[-.167,.658,.245*s],[-.118,.611,.258*s]],.009,lace,11)
  c.line([[-.118,.611,.258*s],[-.098,.574,.251*s]],.01,ink,2)
 }
}

export function running(detail=true){
 const c=new Casting()
 const n=detail?40:19
 base(c,detail)
 const neck=(x:number)=>{
  if(x<=-.95||x>=-.214)return 1
  return Math.pow(1-Math.pow(collar(x),1/.431),1/3)
 }
 for(const s of [-1,1]){
  const flip=s<0
  c.panel(n,detail?13:7,(u,v)=>{
   const x=u*2-1
   return foot(x,v*neck(x),s)
  },navy,flip)
  const inside=(x:number,v:number):Vec=>{
   const [,y,z]=foot(x,neck(x),s)
   return [x,y-v*.231,z*(1-v*.14)+v*shift(x)*.14]
  }
  c.panel(19,5,(u,v)=>inside(-.95+.736*u,v),lining,!flip)
  c.line(Array.from({length:22},(_,j)=>inside(-.95+.736*j/21,0)),.033,ink,23)
  wrap(c,s,detail)
 }
 c.panel(16,4,(u,v)=>{
  const x=-.946+.741*u
  return [x,rise(x)-.214,shift(x)+.191*(v*2-1)]
 },lining,true)
 c.ball([-.218,.721,-.015],[.096,.103,.154],royal,[0,0,.263])
 c.block([-.19,.793,-.027],[.115,.009,.138],ink,.005,[0,0,-.309])
 c.block([-.184,.801,-.038],[.04,.013,.081],pearl,.005,[0,0,-.313])
 c.line([[-.926,.556,-.028],[-1.001,.716,-.019],[-.973,.79,-.014],[-.898,.738,-.017]],.017,navy,13)
 c.ball([-.965,.337,-.016],[.071,.183,.111],ink,[0,0,.181])
 c.panel(4,4,(u,v)=>[1.001,.155+.028*v,.091+(u-.5)*.064],pearl,true)
 c.ball([.98,.202,.087],[.024,.027,.061],ink)
 laces(c,detail)
 return c.finish()
}
