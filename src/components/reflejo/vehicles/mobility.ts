import { Casting,type Vec } from './casting'
const Q=Math.PI/2, z:Vec=[Q,0,0],x:Vec=[0,0,Q]
const iron='#30343a',carbon='#15181c',rubber='#242426',alloy='#808690',nickel='#c2c8ce',dark='#0e1012'
const red='#e23424',amber='#efab23',ivory='#eaf3f8',lime='#b5e830'
const sides=[-1,1]
const TAU=Math.PI*2

function mudguard(c:Casting,center:number,y:number,r:number,side:number){
 for(const lip of [false,true])c.panel(17,7,(u,v)=>{
  const a=(u-.5)*2.21-side*.296,b=(v-.5)*2
  const rad=r+.024-.014*b**4-.017*+lip
  return [center+Math.sin(a)*rad,y+Math.cos(a)*rad,b*.054]
 },iron,!lip)
 for(const s of sides)c.line(Array.from({length:10},(_,i):Vec=>{
  const a=(i/9-.5)*2.21-side*.296
  return [center+Math.sin(a)*(r+.008),y+Math.cos(a)*(r+.008),s*.051]
 }),.006,carbon,12)
}

export function eWheel(){
 const c=new Casting()
 const tyre=[
  [.092,-.041],[.107,-.048],[.118,-.046],[.13,-.039],[.137,-.021],[.139,0],[.137,.021],
  [.13,.039],[.118,.046],[.107,.048],[.092,.041],
 ]
 c.panel(28,tyre.length-1,(u,v)=>{
  const [radius,d]=tyre[Math.round(v*(tyre.length-1))]
  return [Math.cos(TAU*u)*radius,Math.sin(TAU*u)*radius,d]
 },rubber)
 for(const s of sides){
  c.ring([0,0,.048*s],.109,.002,iron,[0,0,0],24)
  c.pipe([0,0,.041*s],.092,.011,iron,z,24)
  c.pipe([0,0,.05*s],.072,.009,dark,z,24)
  c.ring([0,0,.057*s],.059,.004,alloy,[0,0,0],20)
  for(let i=0;i<8;i++){
   const a=TAU*i/8
   c.block([.044*Math.sin(a),.044*Math.cos(a),s*.055],[.01,.047,.005],alloy,0,[0,0,-a+.317])
  }
 }
 c.pipe([0,0,0],.028,.168,carbon,z)
 c.pipe([0,0,0],.016,.179,nickel,z,6)
 for(let i=0;i<24;i++){
  const a=i/24*TAU
  c.block([.138*Math.sin(a),.138*Math.cos(a),0],[.009,.006,.062],iron,0,[0,.36,-a])
 }
 return c.finish()
}

function spring(c:Casting,base:Vec,axis:Vec){
 const [x,y,z]=base
 const [a,b]=axis
 const len=Math.hypot(a,b)
 c.line([[x,y,z],[x+a,y+b,z]],.011,nickel,2)
 const turns=Array.from({length:37},(_,i):Vec=>{
  const t=i/36,phase=t*TAU*6
  return [x+a*t-b*Math.cos(phase)*.021/len,y+b*t+a*Math.cos(phase)*.021/len,z+Math.sin(phase)*.021]
 })
 c.line(turns,.004,alloy,36)
}

export function electric(sport:boolean){
 const c=new Casting()
 const pigment=sport?amber:red
 const mid=sport?.173:.145
 const axle=.514
 c.block([-.014,mid,0],[.697,.103,.222],carbon,.027)
 c.block([-.019,mid+.056,0],[.664,.012,.207],rubber,.006)
 c.block([-.017,mid+.065,0],[.619,.009,.155],iron,.002)
 c.line([[.239,mid+.014,0],[.356,mid+.041,0],[.442,.383,0],[.47,.422,0]],.057,carbon)
 c.line([[-.296,mid+.021,0],[-.387,mid+.067,0],[-.452,.319,0]],.044,iron)
 c.block([-.432,.305,0],[.194,.036,.152],rubber,.011,[0,0,-.441])
 for(let i=0;i<19;i++)c.block([-.303+.032*i,mid+.071,0],[.014,.005,.154],carbon,0,[0,-.383,0])
 for(const s of sides){
  c.block([-.03,mid,.11*s],[.613,.019,.009],pigment,.004)
  c.block([-.051,mid+.02,.11*s],[.421,.006,.009],sport?alloy:'#2cbc9d',0)
  c.block([-.328,mid+.006,.111*s],[.046,.029,.008],red,.003)
  c.block([.274,mid+.006,.111*s],[.047,.029,.008],ivory,.003)
  for(let i=0;i<4;i++)c.pipe([-.251+.14*i,mid-.014,.113*s],.005,.008,nickel,z,6)
  // Two forks, moving swingarm, brake line, and opposing shocks.
  c.line([[.509,.139,s*.07],[.403,.202,.069*s],[.437,.299,.061*s],[.484,.359,.061*s]],.021,pigment)
  c.line([[-.512,.139,s*.069],[-.418,.139,s*.069],[-.341,.197,s*.086]],.021,pigment)
  c.pipe([-.351,.187,s*.089],.024,.027,iron,z,9)
  c.pipe([.407,.202,s*.073],.021,.034,alloy,z,9)
  c.line([[-.312,mid+.037,s*.088],[-.37,.251,.082*s],[-.457,.338,.084*s],[-.532,.339,.067*s]],.014,pigment)
  c.line([[.473,.342,s*.037],[.482,.418,s*.043],[.461,.481,s*.044]],.022,iron)
  if(sport)c.line([[.45,.463,s*.038],[.394,.773,s*.033],[.321,1.176,s*.029]],.021,iron)
 }
 spring(c,[-.449,.145,.041],[.064,.106,0])
 spring(c,[.411,.241,.001],[.053,.107,0])
 mudguard(c,axle,.139,.139,1)
 mudguard(c,-axle,.139,.139,-1)
 c.block([-.596,.273,0],[.04,.027,.093],red,.006,[0,0,.68])
 c.line([[-.171,mid,-.097],[-.246,.026,-.197],[-.284,.012,-.219]],.007,iron)
 c.block([-.28,.011,-.223],[.051,.012,.022],iron,.005)
 c.line([[.467,.403,0],[.423,.661,0],[.385,.861,0],[.325,1.171,0]],sport?.029:.034,carbon)
 c.block([.397,.825,.033],[.024,.299,.004],alloy,0,[0,0,.177])
 c.block([.436,.559,0],[.092,.077,.098],carbon,.017,[0,0,.158])
 c.pipe([.448,.544,.001],.052,.035,pigment,[0,0,.178])
 c.block([.468,.476,0],[.089,.091,.119],iron,.016,[0,0,.159])
 c.block([.506,.479,0],[.042,.059,.147],carbon,.014,[0,0,.069])
 for(const s of sides)c.pipe([.533,.478,s*.037],.02,.024,ivory,x,14)
 c.line([[.328,1.145,.021],[.286,1.102,.132],[.386,.902,.101],[.461,.725,.055],[.414,.529,.041],[.417,.217,.078]],.005,carbon,19)
 c.line([[.327,1.153,-.203],[.223,1.064,-.09],[.288,.88,-.031],[.384,.789,-.038],[.416,.535,-.067]],.005,iron,14)
 c.pipe([.321,1.18,0],.062,.071,carbon,[0,0,.169])
 c.block([.307,1.222,.003],[.121,.056,.117],carbon,.011,[0,0,-.172])
 c.block([.307,1.252,.003],[.083,.007,.084],'#334758',.003,[0,0,-.172])
 c.block([.306,1.26,.003],[.026,.005,.042],ivory,0,[0,0,-.172])
 for(const s of sides){
  c.line([[.329,1.187,.003],[.325,1.191,s*.114],[.323,1.237,.176*s],[.311,1.252,s*.289]],.016,pigment,9)
  c.line([[.32,1.246,.205*s],[.31,1.253,.318*s]],.027,rubber,3)
  c.pipe([.31,1.253,s*.326],.028,.012,pigment,z)
  c.pipe([.323,1.244,.193*s],.034,.022,iron,z)
  c.line([[.329,1.246,.19*s],[.397,1.217,.197*s],[.391,1.22,.29*s]],.008,alloy)
 }
 return c.finish()
}


export function rim(){
 const c=new Casting()
 c.ring([0,0,0],.337,.031,rubber,[0,0,0],44)
 c.ring([0,0,0],.301,.014,iron,[0,0,0],40)
 c.pipe([0,0,0],.021,.118,iron,z)
 c.pipe([0,0,.042],.073,.009,alloy,z,20)
 c.pipe([0,0,.048],.06,.009,iron,z,20)
 c.pipe([0,0,-.044],.056,.023,alloy,z,20)
 c.pipe([0,0,0],.011,.133,nickel,z)
 for(let i=0;i<26;i++){
  const a=TAU*i/26
  c.line([[.016*Math.sin(a-.567),.016*Math.cos(a-.567),i%2?.029:-.029],[.304*Math.sin(a),.304*Math.cos(a),0]],.00193,alloy,1)
 }
 for(let i=0;i<42;i++){
  const a=TAU*i/42
  c.block([.367*Math.sin(a),.367*Math.cos(a),0],[.017,.009,.047],iron,0,[0,.301,-a])
 }
 return c.finish()
}

export function bicycle(){
 const c=new Casting()
 const head:Vec=[.439,.864,0],rear:Vec=[-.558,.37,0],pedals:Vec=[-.114,.331,0],seat:Vec=[-.211,.786,0]
 for(const s of sides){
  const chain:Vec=[rear[0],rear[1],s*.06]
  c.line([chain,[-.393,.543,s*.044],seat],.017,red,4)
  c.line([chain,[-.407,.36,s*.05],[pedals[0],pedals[1],s*.03]],.016,red,4)
  c.line([[.556,.369,s*.057],[.492,.637,s*.057]],.026,carbon,1)
  c.line([[.492,.637,s*.057],[.47,.763,s*.058]],.019,nickel,1)
  c.line([[.47,.763,s*.058],[.454,.796,s*.032],head],.021,carbon,5)
  c.block([.514,.559,s*.079],[.018,.117,.009],ivory,0,[0,0,.243])
  c.line([[.402,.99,0],[.393,1.017,.173*s],[.362,1.021,.299*s]],.012,iron,5)
  c.pipe([.354,1.022,.308*s],.021,.117,rubber,z)
  c.line([[.377,1.022,.218*s],[.429,1.003,.217*s],[.436,1.001,s*.301]],.006,iron)
  c.line([[.418,1.011,.217*s],[.471,.986,s*.092],[.485,.892,s*.081],[.447,.776,s*.053]],.004,iron)
  c.line([[pedals[0],pedals[1],s*.059],[pedals[0]+s*.11,pedals[1]+s*.116,s*.077]],.012,iron,1)
  c.block([pedals[0]+s*.11,pedals[1]+s*.116,s*.12],[.067,.023,.091],iron,.003)
 }
 c.line([pedals,[-.203,.732,0],seat],.027,red,4)
 c.line([seat,[.135,.851,0],head],.024,red,4)
 c.line([head,[.421,.777,0],[.092,.497,0],pedals],.041,red,6)
 c.line([[.213,.593,.039],[.367,.724,.039]],.012,ivory,2)
 c.line([[.104,.529,-.039],[.319,.707,-.039]],.011,ivory,2)
 c.line([[.446,.765,0],[.427,.895,0]],.037,red,2)
 c.line([[.42,.879,0],[.415,.951,0],[.401,.991,0]],.019,carbon,4)
 c.line([seat,[-.241,.924,0]],.017,carbon,1)
 c.block([-.24,.953,0],[.246,.067,.141],carbon,.031)
 c.ball([-.218,.962,0],[.148,.024,.069],rubber,[0,0,.034])
 c.ring([pedals[0],pedals[1],-.042],.089,.008,alloy)
 c.pipe([pedals[0],pedals[1],0],.058,.096,carbon,z,14)
 c.line([[-.558,.419,-.054],[-.107,.429,-.061]],.005,iron,1)
 c.line([[-.558,.316,-.054],[-.114,.242,-.061]],.005,iron,1)
 c.line([[-.187,.335,-.017],[-.311,.005,-.169]],.007,carbon,1)
 return c.finish()
}

export function atvWheel(){
 const c=new Casting()
 c.pipe([0,0,0],.183,.149,carbon,z,26)
 c.ring([0,0,0],.145,.065,rubber,[0,0,0],24)
 for(const s of sides){
  c.ring([0,0,s*.062],.155,.031,rubber,[0,0,0],24)
  c.ring([0,0,s*.083],.121,.014,lime,[0,0,0],20)
  c.pipe([0,0,s*.079],.098,.023,iron,z,18)
  c.pipe([0,0,s*.09],.051,.026,carbon,z,8)
  for(let i=0;i<6;i++)c.pipe([.041*Math.sin(TAU*i/6),.041*Math.cos(TAU*i/6),s*.105],.007,.009,alloy,z,6)
  for(let i=0;i<21;i++){
   const a=TAU*i/21
   c.block([.199*Math.sin(a),.199*Math.cos(a),s*.048],[.033,.043,.098],rubber,0,[0,s*.506,-a])
  }
 }
 return c.finish()
}

export function atv(){
 const c=new Casting()
 const slate='#686f76'
 c.block([0,.233,0],[.818,.146,.347],carbon,.034)
 c.block([-.028,.431,0],[.466,.323,.321],iron,.047)
 c.block([-.111,.592,0],[.636,.14,.278],rubber,.064,[0,0,-.074])
 c.block([.208,.537,0],[.247,.247,.409],slate,.041,[0,0,-.347])
 c.block([.429,.543,0],[.295,.129,.483],iron,.027,[0,0,.126])
 c.block([.537,.463,0],[.109,.194,.317],carbon,.037,[0,0,.031])
 c.pipe([-.419,.309,0],.041,.712,iron,z)
 c.pipe([.414,.309,0],.041,.712,iron,z)
 c.pipe([0,.34,.199],.087,.073,iron,z)
 c.pipe([0,.34,.241],.066,.021,alloy,z)
 c.pipe([-.505,.404,-.196],.042,.336,alloy,x)
 c.pipe([-.664,.405,-.196],.032,.04,carbon,x)
 c.line([[.248,.646,0],[.218,.773,0],[.168,.84,0]],.027,iron)
 c.block([.215,.779,0],[.163,.126,.214],slate,.036,[0,0,-.448])
 for(const s of sides){
  c.block([-.401,.498,.257*s],[.421,.083,.32],slate,.024,[0,0,-.097])
  c.block([-.311,.443,.201*s],[.249,.14,.135],iron,.024,[0,0,-.326])
  c.block([.398,.511,.319*s],[.393,.097,.192],slate,.025,[0,0,.091])
  c.block([.471,.559,.245*s],[.267,.091,.134],slate,.022,[0,0,.193])
  c.block([.501,.524,.179*s],[.181,.061,.121],ivory,.018,[0,0,.194])
  c.block([-.053,.239,.246*s],[.487,.051,.294],carbon,.014)
  c.line([[.196,.239,.139*s],[.134,.221,.374*s],[-.21,.222,.388*s],[-.296,.363,.369*s]],.016,iron)
  c.line([[.154,.331,s*.138],[.263,.313,s*.281],[.414,.218,s*.329]],.022,lime)
  c.line([[-.156,.335,s*.147],[-.309,.309,s*.225],[-.419,.216,s*.321]],.022,lime)
  c.line([[-.432,.582,s*.126],[-.639,.58,s*.211],[-.641,.58,.004]],.018,iron)
  c.line([[.21,.806,0],[.162,.847,s*.157],[.107,.862,.281*s]],.012,iron)
  c.pipe([.102,.86,.297*s],.023,.139,carbon,z)
  c.line([[.439,.299,.133*s],[.654,.341,.196*s],[.645,.374,0]],.012,alloy)
  c.block([-.572,.511,.201*s],[.067,.049,.12],red,.018)
  for(let i=0;i<5;i++)c.block([-.113+i*.043,.365,.171*s],[.013,.064,.009],alloy,.002,[0,0,-.486])
  c.block([.251,.532,.21*s],[.21,.039,.011],lime,.002,[0,0,.146])
 }
 spring(c,[-.428,.226,.003],[.066,.264,0])
 spring(c,[.431,.224,.003],[-.075,.184,0])
 c.block([.561,.419,0],[.108,.049,.272],lime,.012,[0,0,.084])
 c.block([.556,.458,0],[.093,.034,.269],iron,.012,[0,0,.037])
 return c.finish()
}
