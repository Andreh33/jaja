import {Frame,p,sides} from './kit'
import {wheel} from './arcade'
export {showroomCar as car} from '../vehicles/garage'

/** Centred on the painted line, bays perpendicular to the kerb. */
export function parking(f:Frame){
  for(let i=0;i<4;i++){
    const bay=f.at((i-1.5)*2.21,.007,(i===1?.232:i===3?-.073:0),i===2?1:-1)
    const group='bike-'+f.city.parts.length
    const chassis=bay.box(.02447,.61527,0,2.03603,1.21053,.791,['steel','#ffffff'],{shape:'moto-practice',group,map:'esmalte'})
    for(const s of sides)bay.box(.703*s,.328,0,.656,.656,.179,['steel','#ffffff'],{shape:'moto-wheel'})
    const rack=bay.trimOn(chassis)
    rack.box(-.327,.171,.217,.037,.316,.044,p.iron,{rx:-.429,rz:.209})
    rack.box(-.295,.025,.278,.102,.018,.081,p.rubber)
    if(i!==1)bay.box(-.501,.873,-.027,.338,.331,.312,['steel','#ffffff'],{shape:'helmet-road',ry:.247+i*.722,group})
  }
  for(let i=-2;i<=2;i++)f.box(i*2.21,.005,0,.061,.01,2.863,p.ivory,{solid:false})
}
export function liftTruck(f:Frame){
  f.box(0,.65,0,1.89,.59,2.75,p.sun);
  f.box(0,1.13,-.78,1.86,.52,1.24,p.sun);
  f.box(0,1.04,.42,1.42,.29,1.21,p.rubber);
  f.box(0,1.38,-.16,.83,.93,.21,p.iron,{rx:-.25});
  f.box(0,2.64,-.15,1.96,.21,2.71,p.iron);
  f.pole(0,2.89,-1.02,.37,.37,p.light);
  for(const s of sides){
    for(const z of [-.98,.93]) {
      wheel(f.at(.971*s,.462,z),.462,true);
      f.box(.86*s,1.77,z,.116,1.81,.123,p.iron);
    }
    f.box(.646*s,1.93,1.51,.222,3.8,.29,p.iron,{rx:-.07});
    f.box(.605*s,.517,2.477,.245,.147,2.12,p.zinc);
    f.box(.598*s,1.783,1.865,.093,2.69,.097,p.nickel);
  }
  f.box(0,1.386,1.64,1.9,.252,.35,p.sun);
  f.box(0,3.785,1.376,1.46,.209,.265,p.iron);
  f.pole(0,1.49,.94,.612,.112,p.iron,{rx:.747});
}
