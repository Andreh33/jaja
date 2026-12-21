import { production } from './rollform';
import { Frame, p, sides, type Paint } from './kit';
import { exhibit, marquee, post } from './letterpress';
import { crate, shed } from './arcade';
import { liftTruck } from './vehicles';
import { stroke } from './masonry';

const blue:Paint=['steel','#202f5e'];
const navy:Paint=['steel','#182240'];
const orange:Paint=['steel','#df7f34'];
const pale:Paint=['steel','#b2b8c2'];
const foam:Paint=['lime','#dacba5'];
const id='panelex';

// A cut through a sandwich panel: the polyurethane foam is left visible at
// both ends. Two folded steel faces, a top cap and a return at the cut edge.
function sample(f:Frame,index:number){
  const skin=[p.ivory,blue,p.terracotta][index];
  const slab=f.box(0,0,0,.276,4.236,3.349,foam);
  const a=f.trimOn(slab,'medium');
  for(const s of sides){
    a.box(s*.131,0,0,.046,4.249,3.381,skin,{map:'acero'});
    a.box(s*.135,0,0,.117,4.262,3.335,skin,{map:'acero',shape:'comb'});
    a.box(s*.131,2.117,0,.078,.073,3.381,p.zinc);
    a.box(s*.132,-2.131,0,.092,.047,3.379,skin);
  }
  a.box(0,.841,1.681,.214,.337,.027,p.paper);
}

function beam(f:Frame,w:number,paint:Paint){
  const girder=f.box(0,0,0,w,.417,.093,paint);
  const flanges=f.trimOn(girder);
  for(const i of sides){
    flanges.box(0,.207*i,0,w,.058,.371,paint);
    flanges.box(i*(w*.5-.188),0,0,.06,.424,.419,paint);
  }
}

function bay(f:Frame,s:number,outer:Frame){
  const skin=f.box(0,3.496,.269,2.769,6.937,.174,blue);
  const edge=f.trimOn(skin);
  for(let i=0;i<4;i++)edge.box(0,.893+i*1.728,.372,2.744,1.711,.079,i%2?blue:navy,{map:'esmalte'});
  edge.box(0,.349,.383,2.752,.697,.149,p.curb);
  edge.box(-s*1.23,3.57,.428,.121,6.862,.079,orange);
  for(let i=0;i<4;i++)edge.box(s*(.971-.166*i),4.617,.465,.104,3.636,.083,p.nickel,{rz:s*.183});
  const direction=f.sign(0,5.966,.523,2.191,.964,s<0?'01':'02',blue,p.white);
  const margin=f.trimOn(direction);
  margin.box(0,5.319,.572,2.084,.093,.041,orange);
  // The outer cladding stays visible past the entrance post and the gantry.
  exhibit(outer.at(0,2.157,.367),id,s===1?1:0,2.222,1.346,navy);
  const corner=f.box(1.461*s,.496,.687,.478,.977,.439,orange);
  const hazard=f.trimOn(corner);
  for(const i of [-1,0,1])hazard.box(1.461*s,.497+i*.267,.913,.477,.123,.051,navy,{rz:.218*s});
}

function factory(f:Frame,s:number){
  const d=23.05,w=17.92,mid=d*.5;
  const skin:Paint=s===1?['steel','#8a4044']:['steel','#555f66'];
  shed(f,w,d,7.23,p.zinc,skin,true);
  // Raised transverse seams and two rows of self-drilling fasteners match
  // the exposed roof profiles in the sample rack downstairs.
  const pitch=Math.atan(2.4/w);
  for(const i of sides){
    for(let j=0;j<7;j++){
      const progress=(j+.5)/7,x=(1-progress)*w*.5*i;
      const seam=f.box(x,7.23+1.2*progress+.251,0,w/14/Math.cos(pitch),.063,d+.968,skin,
        {rz:-i*pitch,shape:'joints',map:'acero',solid:false});
      const screw=f.trimOn(seam,'near');
      for(let k=0;k<8;k++)screw.pole(x,7.23+1.2*progress+.282,(k-3.5)*(d+.93)/7,.039,.037,p.nickel);
    }
  }
  production(f.at(-s*4.774,0,0),s>0);
  f.pave(0,0,w,d,p.stone,.082);
  const front=f.at(0,0,mid);
  marquee(front.at(0,6.479,.532),id,'PANELEX',5.321,2.789,navy,false);
  const housing=front.box(0,6.359,.013,17.963,2.093,.361,blue);
  const rails=front.trimOn(housing);
  rails.box(0,7.369,.202,18.188,.24,.723,navy);
  rails.box(0,7.567,.166,18.289,.136,.766,orange);
  rails.box(0,5.601,.232,17.939,.102,.164,orange);
  for(const i of sides){
    const roll=front.box(i*5.849,5.829,.764,6.13,.223,1.993,navy,{rx:.081});
    const edge=front.trimOn(roll);
    edge.box(i*5.849,5.763,1.756,6.13,.116,.122,orange);
    edge.box(i*5.849,5.662,1.553,6.03,.037,.091,p.light);
    for(let j=0;j<5;j++)edge.box(i*(2.909+1.417*j),5.734,.803,.066,.131,1.774,p.zinc,{rx:.092});
    const shirt=front.box(5.581*i,3.222,-.086,.199,5.375,.454,navy);
    const guides=front.trimOn(shirt);
    guides.box(5.509*i,3.222,.184,.078,5.361,.116,orange);
    guides.box(5.091*i,5.45,.564,.098,2.092,.106,p.lead,{rx:.717});
    for(let j=0;j<4;j++)rails.box(i*(3.478+j*1.438),6.549,.209,1.416,.944,.048,pale,{shape:'louver'});
    if(i===-s)bay(front.at(7.493*i,0,-.093),s,front.at(7.501*s,0,0));
    else{
      const cover=front.box(7.501*i,3.426,-.025,2.714,6.861,.356,blue);
      const flash=front.trimOn(cover);
      for(let j=-2;j<=2;j++)flash.box(i*7.493+.409*j,3.521,.178,.211,6.171,.096,j===-2?orange:navy);
      front.sign(i*7.492,3.854,.294,2.567,.7,s<0?'CARGA':'FÁBRICA',navy,p.ivory);
    }
    const beam=front.box(4.451*i,5.09,0,2.937,.432,.201,p.zinc);
    front.trimOn(beam).box(4.455*i,5.079,.119,2.921,.401,.079,pale,{shape:'louver'});
  }
  for(const z of [-10.12,-4.88,0,4.88,10.12]){
    const stack=f.at(0,0,z);
    const support=stack.box(s*8.95,3.55,0,.72,7.33,.44,blue);
    const pillar=stack.trimOn(support);
    pillar.box(s*9.351,3.531,0,.102,7.34,.619,navy);
    pillar.box(s*8.528,3.531,0,.123,7.34,.615,blue);
    pillar.box(s*9.382,.449,0,.168,.897,.919,orange);
    beam(stack.at(0,6.878,0),17.746,blue);
    stack.box(0,6.572,0,4.71,.21,.42,p.light);
    if(z!==0){
      const shoe=stack.box(s*4.411,.271,0,3.211,.401,3.827,p.ironBlue);
      const base=stack.trimOn(shoe);
      for(const i of sides)base.box(s*4.411,.437,i*1.533,3.368,.122,.18,orange);
      for(let i=-1;i<=1;i++)sample(stack.at(s*(4.41+i*.761),2.564,0),i+1);
    }
  }
  f.box(-s*8.95,6.13,0,.71,1.16,d+.23,p.glass);
  f.box(-s*8.95,5.42,0,.73,.32,d+.34,navy);
  f.box(-s*8.95,4.72,-6.36,1.32,.33,2.31,orange);
  const rear=f.at(-s*6.168,0,-mid);
  exhibit(rear.at(0,2.321,.308),id,s===-1?2:3,2.641,1.819,navy);
  rear.sign(0,3.889,.237,4.107,.606,s===-1?'CUBIERTA':'FACHADA',blue,p.ivory);
  for(const i of sides){
    const clad=f.at(i*(w*.5+.09),0,0,i);
    const shell=clad.box(0,3.196,.036,d-.239,6.359,.161,pale);
    const ribs=clad.trimOn(shell,'medium');
    ribs.box(0,.519,.139,d-.244,1.03,.098,navy);
    ribs.box(0,1.073,.143,d-.243,.091,.086,orange);
    for(let k=-2;k<=2;k++){
      ribs.box(k*4.513,3.763,.137,4.451,5.311,.123,pale,{shape:'pickets'});
      ribs.box(k*4.511,5.349,.187,4.437,1.051,.109,p.sea,{opaque:true});
      ribs.box(k*4.511,4.869,.227,4.441,.072,.155,p.iron);
    }
  }
}

export function panelFactory(f:Frame){
  f.business('pliegue','Naves','Sube entre las dos naves para ver los paneles de cubierta de cerca.',id,0,10.41);
  for(const s of sides)factory(f.at(s*11.83,0,-11.525),s);
  post(f.at(-3.772,0,2.567),id,'PANELEX',2.021,1.487,navy,true);
  // A gantry ties both entrances together. Its truss clears the open route
  // to the roof, with enough space behind for the first stair at the kerb.
  for(const s of sides){
    const c=f.at(3.783*s,0,.534);
    c.box(0,3.737,0,.281,7.532,.402,navy);
    const cap=c.box(0,7.368,0,1.715,.439,.548,navy);
    const detail=c.trimOn(cap);
    stroke(detail,-s*.079,6.027,s*1.032,7.139,0,.202,.298,blue);
    c.box(0,3.091,.287,.239,5.121,.173,orange);
  }
  beam(f.at(0,7.462,.611),8.06,navy);
  beam(f.at(0,5.893,.611),8.06,navy);
  for(let i=-4;i<=4;i++)f.box(i*.811,6.591,.607,.108,1.696,.147,orange,{rz:i%2?.472:-.472});
  marquee(f.at(0,6.742,.978),id,'PANELEX',4.457,2.31,navy,false);
  f.sign(0,5.237,.866,5.881,.611,'PANEL SÁNDWICH',blue,p.white);
  for(let i=0;i<24;i++){
    const h=(i+1)*.302;
    const step=f.box(0,h/2,.72-i*.66,4.51,h,.66,i%6===0?orange:p.salt,{tread:.302});
    const lip=f.trimOn(step,'near');
    lip.box(0,h-.006,.994-i*.66,4.391,.018,.071,navy);
    for(const s of sides)lip.box(s*2.087,h+.018,.717-i*.66,.14,.054,.657,blue);
  }
  f.box(0,7.107,-16.57,4.54,.278,4.14,p.brass);
  for(const x of sides){
    f.box(x*2.613,7.237,-16.57,.76,.19,3.65,orange,{rz:x*.134,tread:.102});
    f.box(x*4.92,8.48,-18.34,9.64,.115,.131,blue);
    for(const i of [1,4,8])f.box(i*x,7.89,-18.34,.13,1.27,.13,p.iron);
    for(const i of [0,4,8,12,16,20,23])f.box(2.154*x,.826+i*.302,.721-i*.66,.066,1.083,.062,navy);
    f.box(2.154*x,4.764,-6.871,.087,.089,16.978,orange,{rx:.429});
  }
  liftTruck(f.at(-11.49,0,-4));
  for(let i=-1;i<=1;i++)crate(f.at(-12+i*1.41,0,2.44));
}
