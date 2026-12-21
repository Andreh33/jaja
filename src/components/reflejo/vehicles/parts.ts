import {Workshop} from '../../district/studio'
import {Joinery} from '../../district/interiors-shared'
import {bolt,grip,engine,cowl,hood,guide} from '../../district/machinery-parts'
import {normalize,Casting,type Vec} from './casting'
import type {Tool} from './equipment'

const orange='#fc530c', red='#d54112',iron='#34383b', black='#1e2224',nickel='#acb4b6',alloy='#6d7476',badge='#f1eddb'
const Q=Math.PI/2, z:Vec=[Q,0,0],x:Vec=[0,0,Q]

function starter(c:Joinery){
 cowl(c)
 for(const [x,y] of [[.348,.788],[.994,.782],[.363,.257],[.944,.237]]){
  c.pipe([x,y,.557],.013,.111,nickel,c.brass,z)
  bolt(c,x,y,.619,.023)
 }
}

function saw(name:'motor'|'brake'|'guard'|'starter'|'bar'|'chainsaw'){
 const s=new Workshop()
 const j=new Joinery(s,'120-mark')
 const jobs={motor:engine,brake:grip,guard:hood,starter,bar:guide}
 if(name==='chainsaw')for(const job of Object.values(jobs))job(j)
 else jobs[name](j)
 // The moving District model uses two material slots. In Reflejo every
 // mechanical subassembly is a single, independently replaceable shell.
 const matte=j.batch(j.matte)
 const metal=j.batch(j.brass)
 const vertex=matte.position.length/3
 for(const i of metal.indices)matte.indices.push(i+vertex)
 for(const key of ['position','normal','color','uv'] as const)for(const v of metal[key])matte[key].push(v)
 const geo=normalize(matte.geometry(j.matte))
 s.dispose()
 return geo
}

function spark(c:Casting,at:Vec,r=.013){
 c.pipe(at,r,.009,alloy,z,8)
 c.pipe([at[0],at[1],at[2]+.006],r*.617,.006,black,z,6)
}

function tillerEngine(){
 const c=new Casting()
 // OHV cylinder, fins and raised filler cap.
 c.block([0,.447,0],[.433,.064,.378],iron,.018)
 c.block([.023,.531,0],[.254,.149,.253],alloy,.029)
 for(let i=0;i<6;i++)c.block([-.067,.479+.026*i,.002],[.193,.014,.261],i%2?nickel:alloy,.004)
 c.block([-.154,.549,0],[.035,.152,.206],iron,.012,[0,0,-.089])
 c.block([.147,.581,-.046],[.161,.173,.154],black,.018)
 c.block([.147,.633,-.053],[.167,.044,.159],iron,.008)
 c.block([.018,.699,0],[.344,.116,.271],red,.052)
 c.block([.018,.755,0],[.332,.096,.264],orange,.054)
 c.block([.017,.726,0],[.351,.007,.277],iron,.003)
 c.pipe([.099,.813,0],.039,.028,black,[0,0,0],20)
 for(let i=0;i<10;i++){
  const a=i*Math.PI*.2
  c.block([.099+.039*Math.cos(a),.815,.039*Math.sin(a)],[.008,.021,.008],iron,.002)
 }
 c.pipe([.042,.56,.163],.113,.079,alloy,z,32)
 c.pipe([.042,.56,.207],.107,.049,orange,z,32,.929)
 c.pipe([.042,.56,.232],.042,.009,black,z,24)
 c.pipe([.042,.56,.238],.031,.006,nickel,z,20)
 for(let i=0;i<24;i++){
  const a=i*Q/6
  c.block([.042+.071*Math.sin(a),.56+.071*Math.cos(a),.231],[.011,.047,.013],black,.004,[0,0,-a+.275])
 }
 for(const i of [-1,1])for(const j of [-1,1])spark(c,[.042+i*.082,.562+j*.082,.207],.009)
 c.line([[.026,.627,.172],[.104,.665,.198],[.157,.664,.197]],.011,black)
 c.block([.184,.654,.199],[.073,.028,.03],black,.012,[0,0,-.299])
 c.block([-.061,.774,.135],[.137,.036,.007],badge,.003)
 return c.finish()
}

function tillerFrame(){
 const c=new Casting()
 c.block([0,.374,0],[.412,.067,.856],orange,.021)
 c.block([0,.419,0],[.254,.093,.23],red,.016)
 for(const s of [-1,1]){
  c.block([s*.252,.346,0],[.128,.054,.858],orange,.016,[0,0,-s*.411])
  c.block([s*.302,.299,0],[.019,.067,.863],red,.008)
  c.block([s*.221,.39,0],[.061,.014,.865],orange,.005,[0,0,-s*.217])
  c.block([-.28,.436,.059*s],[.211,.047,.029],iron,.008,[0,0,-.334])
  c.block([.239,.365,.035*s],[.236,.031,.023],black,.007,[0,0,-.924])
  c.line([[-.259,.441,.093*s],[-.424,.589,.139*s],[-.57,.807,.179*s],[-.702,.932,.311*s],[-.889,.931,.312*s]],.016,red)
  c.line([[-.884,.931,.312*s],[-.911,.945,.314*s],[-1.056,.972,.318*s]],.027,black)
  c.line([[-.881,.922,.311*s],[-.922,.874,.312*s],[-1.025,.909,.314*s]],.008,iron)
  c.line([[-.88,.925,.311*s],[-.739,.767,.217*s],[-.414,.624,.09*s],[-.112,.608,.138*s]],.005,black)
  for(let i=0;i<6;i++)c.block([-.944-i*.017,.95+i*.003,.312*s],[.005,.047,.054],iron,.002,[0,0,-.18])
 }
 c.block([-.556,.785,0],[.193,.059,.364],red,.012,[0,0,-.88])
 c.block([-.708,.938,0],[.052,.049,.671],iron,.009)
 c.block([-.663,.919,0],[.081,.046,.262],orange,.012,[0,0,-.279])
 c.pipe([-.451,.214,0],.016,.428,iron,[0,0,.151])
 c.block([-.448,.035,0],[.103,.029,.047],iron,.009)
 c.pipe([.371,.128,0],.118,.073,black,z,28)
 c.pipe([.371,.128,0],.08,.087,alloy,z,22)
 c.pipe([.371,.128,0],.024,.107,orange,z)
 c.line([[.25,.331,.033],[.316,.234,.044],[.37,.127,.046]],.018,iron)
 c.line([[.246,.427,0],[.346,.438,0],[.409,.531,0],[.474,.587,0]],.019,black)
 c.block([.469,.597,0],[.037,.048,.314],black,.014)
 return c.finish()
}

function rotors(){
 const c=new Casting()
 c.pipe([0,.173,0],.042,.804,iron,z,12)
 for(const s of [-1,1]){
  c.pipe([0,.173,s*.404],.152,.019,alloy,z,21)
  c.pipe([0,.173,s*.414],.058,.019,iron,z,16)
  c.ring([0,.173,s*.419],.131,.007,iron)
  for(let i=0;i<3;i++){
   const h=s*(.103+i*.121)
   c.pipe([0,.173,h],.064,.022,iron,z,8)
   for(let j=0;j<4;j++){
    const a=Q*j+i*.45
    c.block([.101*Math.sin(a),.173+.101*Math.cos(a),h],[.055,.137,.018],iron,.007,[0,0,-a])
    c.block([.151*Math.sin(a),.173+.151*Math.cos(a),h-.042*s],[.05,.024,.094],alloy,.007,[0,0,-a+.292])
   }
  }
 }
 return c.finish()
}

function cutter(){
 const c=new Casting()
 const yellow='#ffb91e'
 c.block([0,.107,0],[.243,.154,.156],black,.061)
 c.block([0,.159,0],[.247,.111,.166],yellow,.051)
 c.block([.087,.077,0],[.092,.099,.163],iron,.029)
 c.block([-.095,.111,0],[.114,.114,.154],yellow,.033)
 c.block([.203,.049,0],[.273,.055,.098],iron,.022)
 c.line([[.079,.148,0],[.194,.153,0],[.287,.125,0],[.317,.067,0],[.277,.046,0]],.026,black)
 c.line([[.109,.117,0],[.147,.106,0],[.199,.116,0]],.014,yellow)
 c.line([[.007,.102,.069],[-.009,.193,.094],[-.029,.227,.072],[-.038,.232,-.077],[-.017,.18,-.099],[-.016,.047,-.078]],.018,black)
 c.block([-.133,.148,0],[.018,.192,.218],iron,.008,[0,0,.223])
 c.block([-.461,.075,0],[.641,.017,.05],alloy,.006)
 c.block([-.461,.082,0],[.619,.006,.02],black,.003)
 for(let i=0;i<27;i++)c.block([-.177-i*.022,.069,0],[.009,.018,.118],nickel,0,[0,.157,0])
 for(let i=0;i<6;i++)c.block([.033+.008*i,.172,.081],[.004,.044,.008],iron,.002,[0,0,.121])
 c.block([-.056,.129,.079],[.064,.019,.008],black,.002)
 c.line([[.286,.051,0],[.354,.032,.011],[.392,.083,.012],[.391,.163,0],[.337,.203,0]],.005,black)
 return c.finish()
}

function brush(){
 const c=new Casting()
 c.block([.032,.094,0],[.21,.17,.176],orange,.034)
 c.block([.051,.176,.002],[.163,.057,.167],red,.027)
 c.block([.018,.027,0],[.201,.049,.177],badge,.021)
 c.pipe([.071,.114,.083],.074,.042,black,z,20)
 c.pipe([.071,.114,.105],.045,.011,iron,z,18)
 c.pipe([-.075,.106,0],.068,.119,black,x)
 c.pipe([-.782,.106,0],.016,1.396,nickel,x)
 for(let i=0;i<6;i++)c.block([-.008+i*.011,.155,.086],[.006,.052,.006],iron,.002)
 c.block([-.521,.114,0],[.133,.059,.071],red,.013)
 for(const s of [-1,1]){
  c.line([[-.522,.126,0],[-.528,.142,s*.185],[-.538,.203,s*.256],[-.552,.293,s*.28]],.014,alloy)
  c.line([[-.545,.24,s*.268],[-.566,.369,s*.289]],.023,black)
 }
 c.pipe([-1.212,.106,0],.031,.057,black,x)
 c.block([-1.343,.078,0],[.165,.026,.354],orange,.014)
 c.block([-1.307,.043,0],[.063,.059,.354],red,.011)
 c.pipe([-1.506,.106,0],.043,.089,alloy,x)
 c.pipe([-1.518,.054,0],.039,.106,iron)
 c.pipe([-1.531,.017,0],.121,.024,black,[0,0,0],22)
 c.line([[-.562,.317,.275],[-.5,.233,.233],[-.454,.195,.112],[-.331,.14,.012],[.044,.151,.078]],.005,black)
 return c.finish()
}

export function tool(name:Tool){
 switch(name){
  case 'tiller-frame':return tillerFrame()
  case 'tiller-rotor':return rotors()
  case 'tiller-engine':return tillerEngine()
  case 'trimmer':return cutter()
  case 'brush':return brush()
  default:return saw(name)
 }
}
