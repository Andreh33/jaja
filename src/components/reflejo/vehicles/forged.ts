import {Casting,type Vec} from './casting'
import {Q,sides,type Frame} from '../city/kit'
import type {Vehicle} from '../city/coachwork'

const TAU=2*Math.PI
const along:Vec=[Q,0,0]
const nickel='#cad2d5',rhodium='#eff3f6',anthracite='#383b40',gray='#7d848a',black='#141820',shadow='#090c0f'
function polar(r:number,a:number,z:number):Vec{return [r*Math.cos(a),r*Math.sin(a),z]}

// The outer face is +Z. This is a shallow casting, mounted with the exact
// same orientation as a door decal. No reflected text, even on the left.
export function forged(model:Vehicle){
 const c=new Casting()
 const compact=model==='occasion',suv=model==='kuga'
 const lip=compact?gray:rhodium
 const seat=compact?'#23262b':suv?'#31353b':'#676e73'
 const bead=(r:number,z:number,r2:number,z2:number,col:string,n=48)=>{
  c.panel(n,1,(u,v)=>polar(v?r2:r,u*TAU,v?z2:z),col,true)
 }
 // Brake disc: vented edge, swept track and centre bell.
 c.pipe([0,0,.006],.154,.012,black,along,40)
 bead(.15,.012,.162,.015,anthracite)
 bead(.15,.001,.162,.002,gray)
 bead(.082,.014,.15,.014,gray)
 bead(.083,.017,.155,.017,'#9b9d9a')
 for(let j=0;j<4;j++)bead(.092+.016*j,.0172,.093+.016*j,.0172,'#777978',36)
 for(let i=0;i<42;i++){
  const a=i*TAU/42
  c.panel(1,1,(u,v)=>polar(.162,(u*.048)+a,.002+.013*v),'#535454')
 }
 for(let i=0;i<19;i++)for(let j=0;j<2;j++){
  const ctr=polar(.118+j*.022,i*TAU/19+j*.073,.0178)
  c.panel(5,1,(u,v)=>[ctr[0]+Math.cos(u*TAU)*.003*v,ctr[1]+Math.sin(u*TAU)*.003*v,ctr[2]],anthracite,true)
 }
 c.pipe([0,0,.022],.088,.014,'#343842',along,32,.944)
 c.pipe([0,0,.032],.069,.016,anthracite,along,32)
 // Rolled bead and the deep bevel cast around the spokes.
 bead(.213,.006,.207,.052,seat)
 bead(.207,.052,.211,.059,gray)
 bead(.211,.059,.214,.061,lip)
 bead(.214,.061,.22,.059,nickel)
 bead(.22,.059,.22,.037,seat)
 // Hex fasteners recessed in scalloped wells.
 bead(.027,.064,.043,.062,lip,32)
 bead(.043,.062,.066,.059,seat,32)
 bead(.066,.059,.072,.054,gray,32)
 bead(.072,.054,.072,.025,anthracite,32)
 for(let i=0;i<5;i++){
  const a=i*TAU/5+.31
  const p=(z:number)=>polar(.0525,a+TAU/10,z)
  c.pipe(p(.060),.012,.006,shadow,along,12,.974)
  c.pipe(p(.063),.008,.005,compact?gray:nickel,along,6,.82)
  c.pipe(p(.0655),.004,.0008,black,along,6)
  // Two swept spokes share a root but have different offsets, tapers and
  // facets. At grazing angles a real undercut catches a thin rim light.
  for(const s of sides){
   const bands=[-.98,-.84,-.59,.66,.9,.98,.84,-.84,-.98]
   const depth=[-.009,-.002,0,.002,0,-.005,-.021,-.021,-.009]
   const paint=[seat,compact?anthracite:gray,compact?'#434752':lip,compact?gray:nickel,seat,seat,black,seat]
   for(let j=0;j<8;j++){
    c.panel(5,1,(u,v)=>{
     const k=j+v
     const r=.055+u*.16
     const offset=compact?.009+.03*u+.018*u*u:suv?.012+.046*u+.011*Math.sin(u*Math.PI):.013+.018*u+.014*u*u
     const width=compact?.012+.009*u:suv?.014+.006*u:.014+.001*u
     const t=a+(s*offset+bands[k]*width)/r
     return polar(r,t,.057+.012*Math.sin(u*Math.PI)+depth[k]+(suv?.003*u:0))
    },paint[j])
   }
  }
 }
 c.pipe([0,0,.064],.034,.007,anthracite,along,32)
 c.pipe([0,0,.067],.031,.003,model==='kuga'?'#112442':shadow,along,32)
 c.ring([0,0,.068],.031,.0016,nickel,[0,0,0],32)
 if(model==='school'){
  c.ring([0,0,.069],.024,.0019,rhodium,[0,0,0],24)
  for(const s of sides){
   c.line([[0,.002,.07],[s*.011,.02,.07]],.0021,rhodium,1)
   c.line([[0,-.003,.07],[s*.009,-.018,.07],[s*.02,.008,.07]],.0022,rhodium,2)
  }
 }else if(compact){
  for(let i=0;i<4;i++)c.ring([.011*(i-1.5),0,.069+i*.0001],.0075,.0013,nickel,[0,0,0],12)
 }else{
  c.ball([0,0,.068],[.029,.012,.003],nickel,[0,0,0],16)
  c.ball([0,0,.0694],[.026,.0094,.002],'#153963',[0,0,0],16)
  c.line([[-.018,-.003,.0716],[-.008,.003,.0716],[-.002,-.002,.0716],[.008,.002,.0716],[.016,.005,.0716]],.0018,rhodium,10)
 }
 const a=1.04
 c.pipe(polar(.193,a,.053),.0048,.023,black,[0,0,a-Q],10)
 c.pipe(polar(.184,a,.053),.0049,.009,nickel,[0,0,a-Q],10)
 return c.finish()
}

export function wheel(f:Frame,r:number,d:number,side:number,model:Vehicle){
 const group='rim-'+f.city.parts.length
 f.pole(0,0,0,r*2,d,['rubber','#27272a'],{rz:Q,shape:'tyre',group})
 const diameter=r*(model==='occasion'?1.39:1.415)
 const rim=f.pole(0,0,0,diameter,d*.948,['steel','#34373b'],{rz:Q,shape:'alloy',group})
 const basis=f.trimOn(rim).at(side*d*.443,0,0,side)
 basis.box(0,0,-.021,diameter,diameter,.072,['steel','#ffffff'],{shape:`alloy-${model}`})
 f.at(0,0,0,side).box(0,0,0,diameter,diameter,d,['steel','#ffffff'],{shape:`caliper-${model}`,group,solid:false})
}
// Separate steering knuckle and calliper. They swing around the hub on
// the steering axis but the brake rotor spins inside the stationary pads.
export function caliper(model:Vehicle){
 const c=new Casting()
 const color=model==='kuga'?'#9b3125':model==='school'?'#727478':'#38393c'
 const highlight=model==='kuga'?'#b84332':model==='school'?'#8f9094':'#4a5056'
 const iron='#131819'
 const bridge=(u:number,v:number,z:number):Vec=>{
  const a=(u-.5)*1.087
  const r=.108+.064*v-.004*Math.cos(u*TAU)
  return [-r*Math.cos(a),r*Math.sin(a),z]
 }
 // Floating saddle, two piston bosses and pad spring.
 for(const [a,b,z,w,hue]of [[0,0,.068,.071,color],[0,.087,.071,.074,highlight],
  [.087,.209,.074,.075,highlight],[.209,.713,.075,.078,color],
  [.713,.989,.078,.073,highlight],[.989,1,.073,.028,color]] as const){
  c.panel(14,3,(u,v)=>bridge(u,a+(b-a)*v,z+(w-z)*v),hue)
 }
 for(const v of sides){
  c.panel(4,3,(u,t)=>bridge(v>0?1:0,u,.033+.038*t),color,v<0)
  c.pipe([-.133,v*.049,.072],.024,.016,color,along,14)
  c.pipe([-.132,v*.053,.081],.01,.003,iron,along,11)
  c.pipe([-.132,v*.053,.083],.006,.003,nickel,along,6)
  c.block([-.145,v*.053,.038],[.034,.021,.061],anthracite,.007)
 }
 c.pipe([-.136,0,.076],.021,.009,highlight,along,15)
 c.line([[-.124,-.054,.084],[-.118,-.031,.083],[-.126,-.021,.084],[-.127,.023,.084],[-.119,.032,.084],[-.124,.054,.084]],.0022,gray,11)
 c.block([-.154,0,.081],[.008,.052,.004],anthracite,.001)
 for(let i=0;i<4;i++)c.block([-.153,-.014+.009*i,.084],[.006,.004,.001],nickel,0,[0,0,.39])
 // Cast backing plate and a flexible hose returning to the upright.
 c.block([-.096,.019,.011],[.118,.077,.022],iron,.009,[0,0,-.224])
 c.line([[-.12,.048,.03],[-.103,.083,.01],[-.071,.098,-.019],[-.013,.052,-.066],[.016,.031,-.072]],.005,black,14)
 const g=c.finish()
 const [x,y,z,w,h,d]=g.userData.hull
 g.scale(w/.441,h/.441,d/.21)
 g.translate(x/.441,y/.441,z/.21)
 return g
}
