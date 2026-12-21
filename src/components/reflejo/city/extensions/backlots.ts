import { Frame, Q, p, sides } from '../kit';
import { liftTruck, parking } from '../vehicles';

export function yards(f:Frame) {
  const east=f.at(84,0,-86);
  const surface=east.pave(0,0,10.56,6.897,p.asphalt,.067);
  surface.map='calzada';
  const lines=east.trimOn(surface,'medium');
  for(let i=-2;i<=2;i++){
    lines.box(2.21*i,.073,0,.108,.008,3.376,p.cornice,{map:'losa',shape:'wornPaint'});
    lines.box(2.21*i,.074,1.677,.469,.006,.136,p.cornice,{map:'losa',shape:'wornPaint'});
  }
  lines.box(0,.073,-1.701,8.911,.011,.133,p.cornice,{map:'losa',shape:'wornPaint'});
  parking(east.at(0,.061,0));
  const service=f.at(-86.5,0,-146);
  const asphalt=service.pave(0,-1.769,14.068,9.521,p.curb,.051);
  asphalt.map='adoquin';
  const curb=service.trimOn(asphalt,'medium');
  curb.box(0,.056,-4.132,11.284,.009,.113,p.ochre,{map:'losa'});
  for(const s of sides){
    curb.box(s*5.641,.057,-1.617,.097,.011,4.954,p.ochre,{map:'losa'});
    curb.box(s*.063,.059,-1.514,.067,.007,4.754,p.ochre,{map:'losa'});
    liftTruck(service.at(2.493*s,.05,0));
  }
  for(let i=-7;i<=7;i++){
    curb.box(i*.582,.059,-4.572,.105,.006,.768,i%2?p.dark:p.yellow,{map:'losa',ry:Q*.5});
  }
}