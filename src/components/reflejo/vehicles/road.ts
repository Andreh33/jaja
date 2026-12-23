import {Casting,type Vec} from './casting'
import {Q,sides} from '../city/kit'
import {bikeSize} from './motorcycles'

// Geometry is authored at road scale in the plane of the wheels, pointing +X.
const pearl='#f5f4ed',indigo='#49215f',blue='#16468a',navy='#202342',rubber='#19191c',
 graphite='#343941',steel='#656b76',dark='#15181c',nickel='#a7abb2',gold='#c4924f',
 red='#c62123',orange='#f4a029',lens='#c2dfeb',coil='#ebbd3e'
const axle:Vec=[Q,0,0]

export function roadWheel(){
 const c=new Casting()
 // Rounded tread with raised shoulders around the forged aluminium rim.
 const section=[[-.077,.219],[-.081,.254],[-.072,.287],[-.052,.314],[-.033,.324],[0,.328],[.033,.324],[.052,.314],[.072,.287],[.081,.254],[.077,.219],[-.077,.219]]
 c.panel(28,section.length-1,(u,v)=>{
  const [z,r]=section[Math.round(v*(section.length-1))]
  const a=4*Q*u
  return [r*Math.cos(a),r*Math.sin(a),z]
 },rubber)
 c.ring([0,0,0],.223,.022,graphite,undefined,25)
 c.pipe([0,0,0],.061,.147,graphite,axle)
 for(const s of sides){
  c.ring([0,0,.063*s],.226,.009,steel,undefined,24)
  c.pipe([0,0,.071*s],.035,.037,nickel,axle)
 }
 c.pipe([0,0,.056],.142,.011,steel,axle,22)
 c.ring([0,0,.059],.135,.011,nickel,undefined,22)
 c.pipe([0,0,.063],.088,.009,graphite,axle,13)
 for(let j=0;j<7;j++){
  const a=j*4*Q/7
  const p=(r:number,z:number,da=0):Vec=>[Math.cos(a+da)*r,Math.sin(a+da)*r,z]
  c.block(p(.134,0,-.061),[.176,.025,.048],graphite,0,[0,0,a-.159])
  c.block(p(.172,.011,.078),[.102,.017,.031],graphite,0,[0,0,a+.548])
  c.pipe(p(.069,.07),.01,.012,nickel,axle,6)
  for(const s of sides)c.pipe(p(.111,.062,.243*s),.007,.003,graphite,axle,5)
 }
 return c.finish()
}

function chassis(c:Casting){
 // Machined, water cooled twin with exposed transmission on the left side.
 c.block([.036,.499,0],[.372,.294,.311],graphite,.055,[0,0,-.122])
 c.block([.127,.615,0],[.266,.201,.341],dark,.041,[0,0,-.296])
 c.block([.173,.71,0],[.271,.056,.354],steel,.022,[0,0,-.296])
 for(let i=0;i<5;i++)c.block([.118+.006*i,.589+.021*i,0],[.271,.01,.356],steel,0,[0,0,-.296])
 c.block([.331,.578,0],[.063,.249,.382],dark,.012,[0,0,.283])
 for(let i=0;i<9;i++)c.block([.33+.007*i,.479+.025*i,0],[.064,.007,.376],steel,0,[0,0,.283])
 for(const s of sides){
  const z=s*.163
  c.pipe([.012,.439,z],.124,.068,graphite,axle,16)
  c.pipe([.012,.439,s*.199],.104,.014,steel,axle,16)
  c.pipe([.012,.439,s*.209],.084,.008,graphite,axle,14)
  c.pipe([-.113,.494,z],.056,.054,dark,axle)
  for(let i=0;i<6;i++)c.pipe([.012+.113*Math.cos(i*Q/1.5),.439+.113*Math.sin(i*Q/1.5),s*.197],.008,.01,nickel,axle,6)
  c.line([[.216,.646,.077*s],[.303,.545,.066*s],[.316,.337,.042*s],[.257,.246,.033*s],[-.147,.257,.031*s]],.025,'#997459',10)
  c.line([[-.069,.366,z],[-.194,.539,z],[-.236,.655,z],[.338,.822,.089*s]],.022,graphite,5)
  c.line([[-.148,.541,z],[-.091,.687,.176*s],[.338,.804,.103*s]],.021,graphite,4)
  c.line([[-.099,.366,z],[-.182,.315,.142*s],[-.689,.326,.119*s]],.032,graphite,4)
  c.line([[-.213,.461,z],[-.463,.371,.114*s],[-.686,.326,.114*s]],.018,graphite,3)
  c.line([[-.194,.527,z],[-.613,.759,.093*s],[-.782,.823,.077*s]],.018,steel,3)
  c.line([[-.267,.571,z],[-.293,.69,.129*s]],.017,graphite,2)
  c.block([-.169,.397,z],[.102,.194,.035],steel,.016,[0,0,-.379])
  c.pipe([-.152,.394,.174*s],.027,.058,nickel,axle)
  c.pipe([-.214,.343,.193*s],.017,.143,rubber,axle,8)
  c.line([[-.164,.544,z],[-.282,.419,.205*s],[-.386,.662,.136*s]],.009,nickel,3)
  c.pipe([-.283,.418,.207*s],.016,.087,graphite,axle)
 }
 // Collector, heat shield and rear can on the side facing the aisle.
 c.line([[-.043,.255,0],[-.231,.219,.119],[-.374,.287,.189],[-.466,.333,.218]],.039,steel,7)
 c.loft([[-.733,.455,.238,.063,.071],[-.708,.449,.231,.081,.074],[-.438,.337,.214,.067,.067],[-.371,.296,.18,.039,.037]],graphite,10,2)
 c.block([-.536,.405,.278],[.277,.081,.018],nickel,.006,[.452,.041,-.414])
 c.pipe([-.721,.466,.236],.046,.048,steel,[0,0,1.169])
 c.pipe([-.741,.475,.236],.037,.028,dark,[0,0,1.169])
 // Chain wraps the sprocket. The shock spring follows the cant of its damper.
 c.pipe([-.707,.328,-.109],.118,.018,steel,axle,18)
 c.pipe([-.707,.328,-.121],.071,.013,graphite,axle)
 c.line([[-.705,.447,-.123],[-.221,.398,-.136]],.009,dark,2)
 c.line([[-.705,.213,-.123],[-.226,.314,-.136]],.009,dark,2)
 c.line([[-.377,.388,0],[-.224,.67,0]],.02,steel,2)
 c.line(Array.from({length:42},(_,i):Vec=>{
  const t=i/41
  return [-.379+.158*t+.042*Math.sin(t*37),.392+t*.26-.024*Math.sin(t*37),.039*Math.cos(t*37)]
 }),.009,coil,44)
}

function stand(c:Casting){
 c.line([[-.229,.321,.118],[-.267,.197,.159],[-.44,.021,.291]],.012,graphite,4)
 c.block([-.431,.019,.286],[.089,.018,.062],dark,0)
}

function tank(c:Casting,pearl:string){
 c.loft([[-.318,.766,0,.007,.04],[-.257,.771,0,.077,.124],[-.144,.802,0,.132,.178],[-.016,.822,0,.153,.212],[.172,.846,0,.153,.212],[.283,.863,0,.1,.152],[.374,.876,0,.042,.071],[.378,.874,0,.004,.005]],pearl,20,3)
 c.pipe([.133,.997,0],.061,.011,steel)
 c.pipe([.133,1.004,0],.044,.009,nickel)
 c.block([.129,1.011,0],[.035,.005,.009],graphite,0)
 c.loft([[-.889,.866,0,.002,.003],[-.807,.856,0,.041,.09],[-.559,.779,0,.067,.139],[-.381,.742,0,.066,.148],[-.234,.756,0,.049,.138],[-.121,.773,0,.003,.022]],navy,14)
 c.loft([[-.835,.884,0,.003,.017],[-.767,.875,0,.051,.097],[-.595,.843,0,.05,.148],[-.524,.825,0,.051,.139],[-.473,.797,0,.033,.131],[-.355,.778,0,.031,.116],[-.223,.791,0,.037,.119],[-.094,.836,0,.019,.109],[-.114,.832,0,.002,.041]],rubber,16,3)
 c.ball([-.843,.852,0],[.045,.032,.091],'#bc1826',[0,0,-.197],10)
 c.line([[-.716,.785,0],[-.886,.707,0],[-.961,.624,0]],.018,dark,4)
 c.block([-.947,.639,0],[.019,.133,.211],graphite,.004,[0,0,-.449])
 c.block([-.963,.641,0],[.011,.114,.199],pearl,0,[0,0,-.449])
 c.block([-.971,.663,.056],[.012,.079,.059],blue,0,[0,0,-.449])
 for(const s of sides){
  c.ball([-.893,.705,.128*s],[.051,.019,.034],orange,[0,0,-.14],8)
  c.loft([[-.812,.856,.081*s,.003,.008],[-.598,.784,.139*s,.029,.019],[-.417,.726,.156*s,.039,.015],[-.279,.768,.134*s,.034,.023],[-.218,.773,.113*s,.002,.007]],pearl,10)
  c.line([[-.772,.826,.111*s],[-.599,.761,.151*s],[-.456,.705,.164*s],[-.289,.735,.151*s]],.009,indigo,6)
  c.line([[-.492,.82,.127*s],[-.357,.796,.09*s],[-.25,.799,.121*s]],.005,steel,5)
  c.loft([[-.211,.729,.132*s,.011,.012],[-.095,.742,.177*s,.056,.016],[.114,.749,.198*s,.091,.022],[.291,.745,.194*s,.103,.015],[.362,.692,.183*s,.058,.015],[.384,.651,.163*s,.004,.004]],blue,11,3)
  c.line([[-.129,.731,.188*s],[.034,.671,.219*s],[.216,.656,.205*s],[.352,.611,.183*s]],.014,indigo,7)
  c.line([[-.006,.686,.221*s],[.179,.712,.226*s],[.312,.719,.202*s]],.01,pearl,6)
  c.line([[-.14,.872,.163*s],[.037,.954,.153*s],[.22,.932,.154*s]],.009,indigo,7)
  c.line([[.167,.869,.211*s],[.289,.868,.169*s],[.339,.842,.151*s]],.011,blue,6)
 }
}

// Arched mudguards retain a constant radial clearance over the tyres.
function mudguard(c:Casting,s:number,pearl:string){
  const x=s*.703
  const f=(t:number,v:number):Vec=>{
   const a=(s>0?.433:.904)+t*(s>0?2.379:1.524)
   const r=.352+.022*Math.sin(v*Math.PI)
   return [x+r*Math.cos(a),.324+r*Math.sin(a),v*.211-.1055]
  }
  c.panel(16,6,f,s>0?pearl:graphite)
  c.panel(16,5,(u,v)=>{const [x,y,z]=f(u,v);return [x,y-.008,z]},dark,true)
  for(const side of sides)c.line(Array.from({length:13},(_,i)=>f(i/12,(1+side)/2)),.011,graphite,14)
}

function bar(c:Casting){
 // Lower front fork legs, an inverted fork with gold anodised crowns.
 for(const s of sides){
  c.line([[.704,.33,.109*s],[.606,.589,.109*s]],.019,nickel,2)
  c.line([[.705,.308,.112*s],[.665,.409,.112*s]],.032,graphite,2)
  c.line([[.615,.555,.108*s],[.464,.933,.108*s]],.028,gold,2)
  for(const y of [.464,.764,.888])c.line([[.66-(y-.46)*.39,y,.11*s],[.648-(y-.46)*.39,y+.031,.11*s]],.031,graphite,1)
  c.pipe([.707,.326,.133*s],.024,.018,nickel,axle,8)
 }
 c.block([.607,.384,.079],[.064,.115,.068],gold,.021,[0,0,-.292])
 for(const y of [.764,.898])c.block([.649-(y-.46)*.39,y,0],[.079,.041,.284],graphite,.011,[0,0,.393])
 c.pipe([.449,.943,0],.046,.169,steel,[0,0,.389])
 c.line([[.398,1.016,-.289],[.399,1.023,-.201],[.443,.98,-.079],[.443,.98,.079],[.399,1.023,.201],[.398,1.016,.289]],.014,steel,9)
 c.block([.52,1.012,0],[.059,.121,.189],dark,.019,[0,0,.642])
 c.block([.491,1.026,0],[.027,.089,.147],lens,.008,[0,0,.642])
 c.loft([[.488,.816,0,.014,.021],[.54,.812,0,.096,.109],[.608,.811,0,.106,.114],[.654,.789,0,.081,.078],[.649,.793,0,.011,.02]],navy,13)
 c.block([.651,.803,0],[.059,.136,.152],'#d4edff',.019,[0,0,.271])
 c.block([.678,.771,0],[.021,.067,.123],graphite,.013,[0,0,.326])
 c.block([.564,.959,0],[.026,.146,.194],graphite,.011,[0,0,.549])
 for(const s of sides){
  c.line([[.477,.943,.111*s],[.511,1.089,.106*s],[.398,1.181,.283*s]],.009,graphite,4)
  c.ball([.384,1.177,.301*s],[.027,.044,.08],graphite,[.089,.288*s,-.144],9)
  c.ball([.368,1.179,.293*s],[.014,.036,.068],lens,[.089,.289*s,-.145],9)
  c.line([[.581,.921,.129*s],[.517,.78,.141*s],[.612,.673,.118*s]],.021,pearl,4)
  c.line([[.675,.783,.074*s],[.661,.853,.084*s],[.613,.883,.121*s]],.014,pearl,4)
  c.ball([.583,.884,.164*s],[.041,.02,.034],orange,undefined,8)
  c.pipe([.397,1.016,.322*s],.019,.147,rubber,axle,9)
  c.pipe([.397,1.016,.245*s],.029,.069,graphite,axle,9)
  c.block([.423,1.026,.247*s],[.019,.013,.028],red,0)
  c.line([[.397,1.034,.21*s],[.464,1.012,.238*s],[.454,1.001,.329*s],[.442,.997,.392*s]],.007,nickel,5)
  c.line([[.413,1.029,.242*s],[.508,.963,.158*s],[.498,.711,.142*s],[.371,.596,.117*s]],.005,dark,7)
 }
}

export function roadMotorcycle(section?:'moto-frame'|'moto-fork'|'moto-stand',paint=pearl){
 const c=new Casting()
 if(!section||section==='moto-frame'){chassis(c);tank(c,paint);mudguard(c,-1,paint)}
 if(!section||section==='moto-fork'){bar(c);mudguard(c,1,paint)}
 if(!section||section==='moto-stand')stand(c)
 const g=c.finish()
 if(!section)return g
 // Restore the drawing's metres, then normalise every moving part in
 // one +Z chassis space. No movement can displace the steering pivot.
 const [x,y,z,w,h,d]=g.userData.hull
 return g.scale(w,h,d).translate(x,y-bikeSize.h*.5,z).rotateY(-Q).scale(1/bikeSize.w,1/bikeSize.h,1/bikeSize.d)
}

// Integral helmet, smoked wrap-around visor and separate chin spoiler.
export function roadHelmet(){
 const c=new Casting()
 const shell=(u:number,v:number,r=0):Vec=>{
  const az=(u*2-1)*Math.PI
  const alt=-.881+2.449*v
  const radius=Math.cos(alt)
  const chin=Math.pow(Math.max(0,Math.cos(az)),2)*Math.pow(1-v,4)
  return [Math.sin(az)*(.159*radius+r),.131+.164*Math.sin(alt)-.01*chin,Math.cos(az)*(.179*radius+r)+.118*chin-.019*v]
 }
 c.panel(28,16,(u,v)=>shell(u,v),pearl)
 c.panel(28,1,(u,v)=>shell(u,.041*v,.002),dark)
 c.panel(18,6,(u,v)=>shell(.233+.534*u,.256+.31*v,.006),dark)
 c.panel(18,6,(u,v)=>shell(.254+.492*u,.269+.267*v,.007),'#243744')
 c.panel(18,1,(u,v)=>shell(.254+.492*u,.482+.021*v,.008),'#597182')
 c.panel(12,2,(u,v)=>shell(.268+.464*u,.53+.039*v,.013),indigo)
 c.panel(16,3,(u,v)=>shell(.161+.678*u,.081+.084*v+.079*Math.cos(u*6.28),.002),blue)
 for(const s of sides){
  c.pipe([.156*s,.139,.008],.029,.026,graphite,[0,0,Q],13)
  c.pipe([.172*s,.139,.008],.018,.008,steel,[0,0,Q],11)
  c.pipe([.178*s,.139,.008],.008,.004,dark,[0,0,Q],6)
  c.panel(9,2,(u,v)=>shell(.5+(.116+.027*v)*s,.601+.33*u,.005),indigo)
  c.panel(8,2,(u,v)=>shell(.5+(.081+.027*v)*s,.586+.268*u,.004),blue)
  c.block([s*.038,.255,.101],[.034,.009,.052],graphite,.004,[.691,0,0])
 }
 c.block([0,.058,.191],[.116,.053,.019],dark,.007,[-.14,0,0])
 for(let i=0;i<3;i++)c.block([0,.046+i*.012,.202],[.089,.005,.006],steel,0)
 c.pipe([0,.012,.018],.101,.022,rubber,undefined,16)
 return c.finish()
}
