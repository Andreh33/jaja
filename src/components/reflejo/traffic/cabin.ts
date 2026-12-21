import {Casting,type Vec} from '../vehicles/casting'
import {Q,sides} from '../city/kit'
const seat='#2b2c2d',seam='#514d47',ink='#15181c',nickel='#aaaeb0',tan='#c68965',hair='#342625',cloth='#5a8165'

/** One shared mesh for the dashboard, seats, driver and passenger-side
 * details. The loose poses put both palms on the steering rim in front of the
 * dashboard. Tone variations are supplied per vehicle at render time. */
export function cab(close:boolean,occupied=true){
 const c=new Casting()
 const x=.4
 c.block([0,.297,0],[1.327,.211,3.911],ink,0)
 c.block([0,.631,.581],[1.57,.51,.562],seat,.087)
 c.block([0,.867,.541],[1.53,.129,.484],ink,.032)
 // Raised cowl seals the gap between the scuttle and the windscreen.
 c.block([0,.921,.723],[1.516,.084,.368],ink,.029,[-.108,0,0])
 c.block([0,.951,.784],[1.309,.011,.036],seat,0)
 c.block([x,.94,.442],[.431,.091,.224],ink,.044,[-.091,0,0])
 if(close)for(let k=-13;k<=13;k++){
  c.block([k*.039,.957,.773],[.026,.004,.014],seam,0)
 }
 c.block([x,.901,.345],[.377,.103,.015],ink,.004)
 for(const s of sides){
  c.ring([x+.11*s,.91,.334],.036,.0024,nickel,[0,0,0],16)
  c.line([[x+.11*s,.91,.333],[x+.11*s-.018,.927,.332]],.0022,'#ee694c',1)
 }
 c.block([0,.668,-1.472],[1.43,.457,.353],seat,.069)
 for(const s of sides){
  c.block([.786*s,.589,-.472],[.061,.618,2.638],ink,.025)
  for(const z of [-1.422,-.386]){
   c.block([s*x,.749,z],[.494,.598,.174],seat,.069,[-.186,0,0])
   c.block([s*x,1.103,z-.073],[.289,.233,.164],seat,.066)
  }
  c.block([s*.58,.416,-.086],[.098,.593,3.466],ink,.025)
 }
 c.block([0,.396,-.612],[1.481,.236,1.982],seat,.078)
 const at=(u:number,v:number,t:number):Vec=>[x+u,v,t]
 if(occupied){
 c.ball(at(0,.841,-.171),[.209,.344,.129],cloth,[-.171,0,0],close?14:8)
 c.ball(at(0,1.079,-.181),[.072,.081,.079],tan,undefined,10)
 c.ball(at(0,1.212,-.176),[.102,.139,.111],tan,[-.065,0,0],close?19:10)
 c.ball(at(0,1.275,-.196),[.11,.1,.132],hair,[.102,0,0],close?17:10)
 c.ball(at(0,1.205,-.25),[.112,.105,.065],hair,undefined,10)
 }
 c.ring(at(0,.876,.25),.174,.018,ink,[.369,0,0],close?24:11)
 c.pipe(at(0,.874,.276),.063,.109,seat,[Q+.369,0,0],10)
 for(const s of sides){
  if(occupied){
  c.line([at(.173*s,.997,-.172),at(.214*s,.953,-.119),at(.246*s,.806,.044)],.059,cloth,4)
  c.ball(at(.241*s,.796,.04),[.052,.049,.056],cloth)
  c.line([at(.243*s,.794,.044),at(.201*s,.837,.152),at(.167*s,.92,.253)],.036,tan,4)
  c.ball(at(.159*s,.93,.268),[.038,.052,.041],tan,undefined,10)
  c.line([at(.151*s,.97,.271),at(.14*s,.949,.256)],.013,tan,1)
  c.ball(at(.103*s,1.206,-.189),[.017,.033,.019],tan)
  c.ball(at(.044*s,1.222,-.071),[.044,.027,.009],ink,[0,.36*s,0],12)
  c.ball(at(.047*s,1.231,-.063),[.021,.003,.0015],nickel,[0,.36*s,0],8)
  c.line([at(.084*s,1.226,-.093),at(.101*s,1.224,-.181)],.006,ink,1)
  }
  if(!close)continue
  if(occupied)c.line([at(.194*s,1.008,-.199),at(.105*s,1.056,-.083),at(.055*s,1.03,-.076)],.013,seam,4)
  c.line([at(0,.87,.249),at(.169*s,.906,.261)],.016,seat,1)
  for(const z of [-.375,-1.412]){
   c.line([at(s*.201,.679,z+.074),at(s*.181,.981,z+.029)],.007,seam,1)
   c.line([at(s*.08,1.013,z),at(s*.08,1.056,z)],.009,nickel,1)
  }
 }
 if(occupied){
  c.line([at(-.019,1.227,-.066),at(.019,1.227,-.066)],.005,ink,1)
  c.ball(at(0,1.191,-.067),[.016,.028,.023],tan,undefined,12)
  c.ball(at(0,1.157,-.075),[.028,.004,.007],'#764436')
  c.line([at(.279,1.217,-.359),at(.143,1.044,-.088),at(-.048,.894,-.033),at(-.222,.621,-.153)],.023,ink,11)
 }
 if(close){
  c.block([0,1.307,.311],[.283,.078,.043],seat,.02)
  c.line([[0,1.297,.333],[0,1.374,.272]],.017,ink,1)
  c.block([0,.898,.339],[.258,.139,.043],ink,.012)
  c.block([0,.902,.314],[.231,.112,.009],'#728596',0)
 }
 for(const s of sides){
  const z=s===1?2.112:-2.095,y=s===1?.469:.573
  c.block([0,y,z],[.533,.111,.022],'#c1c6c2',0)
  c.block([s*-.236,y,z+s*.012],[.056,.109,.006],'#193976',0)
  for(let i=0;i<7;i++){
   const k=i===0||i===5?.008:.017
   c.block([s*(-.154+.056*i+(i>3?.026:0)),y,z+s*.013],[k,.066,.005],ink,0)
   if(i%3)c.block([s*(-.147+.056*i+(i>3?.026:0)),y+.023,z+s*.013],[.029,.009,.005],ink,0)
  }
 }
 const g=c.finish(),[cx,cy,cz,w,h,d]=g.userData.hull
 g.scale(w,h,d)
 g.translate(cx,cy,cz)
 return g
}

export function runningGear(close:boolean){
 const c=new Casting(),n=close?28:13
 const sidewall='#202226'
 const ring=[[-.107,.231],[-.107,.284],[-.079,.3378],[.079,.3378],[.107,.284],[.107,.231]]
 for(let j=0;j<ring.length-1;j++){
  const [a,r]=ring[j],[b,h]=ring[j+1]
  c.panel(n,1,(u,v)=>[v?b:a,(v?h:r)*Math.sin(u*4*Q),(v?h:r)*Math.cos(u*4*Q)],j===2?'#191a1c':sidewall)
 }
 c.pipe([0,0,0],.234,.163,'#303238',[0,0,Q],n)
 c.pipe([.085,0,0],.144,.008,'#626265',[0,0,Q],n)
 c.ring([.101,0,0],.226,.009,nickel,[0,Q,0],n)
 c.pipe([.106,0,0],.054,.031,'#adadaf',[0,0,Q],12)
 c.pipe([.124,0,0],.028,.007,ink,[0,0,Q],10)
 for(let i=0;i<5;i++){
  const angle=i*4*Q/5
  const p=(r:number,a:number,x:number):Vec=>[x,r*Math.sin(a),r*Math.cos(a)]
  for(const s of sides){
   const u=angle+s*.143
   c.line([p(.043,angle,.106),p(.142,u,.112),p(.225,u+s*.051,.103)],close?.015:.019,nickel,close?4:2)
  }
  if(close)c.pipe(p(.039,angle+.49,.122),.006,.008,ink,[0,0,Q],6)
 }
 if(close){
  c.ring([.108,0,0],.269,.0027,'#3b3c3e',[0,Q,0],26)
  c.ring([.107,0,0],.249,.0027,'#424347',[0,Q,0],26)
 }
 const g=c.finish(),[cx,cy,cz,w,h,d]=g.userData.hull
 g.scale(w,h,d);g.translate(cx,cy,cz)
 return g
}
