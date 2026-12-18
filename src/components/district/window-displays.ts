import type { Group } from 'three';
import { Workshop, steel } from './studio';
import { panels } from './panels';
import { ridingSchool } from './stable';
import { terrace } from './terrace';
import { boutique } from './interiors';
import { appliances } from './counter';
import { mobility } from './mobility';
import { classroom } from './school';
import { commercial } from './interiors-commercial';

import { createShowcaseCar, drivingTest } from './vehicles';

function pedestal(s: Workshop, p: Group, x: number, radius: number, color: string) {
  s.tube(p,x,.085,0,radius,.17,'#263649',1,72);
  s.tube(p,x,.11,0,radius+.008,.03,s.lamp(color),1,40);
  s.tube(p,x,.195,0,radius-.05,.055,s.metal(steel),1,72);
  s.shadow(p,x,.009,.1,radius*3.312,radius*3.248);
  s.light(p,x,.011,.1,radius*3.2,radius*2.35,color,.33,'floor');
  return s.group(p,x,.227,0);
}

export function displays(s:Workshop,p:Group,id:string) {
  switch(id) {
    case 'autoescuela-agora':{
      commercial(s,p,id);
      drivingTest(s,p);
      break;
    }
    case 'autos-rs-montijo': {
      const plinth=pedestal(s,p,-.32,2.662,'#8cbae5');
      const car=createShowcaseCar('autosrs',s);
      plinth.add(car);
      s.tracking.set(id,car);
      const beams=s.group(car);
      for(const d of [-1,1]) {
        s.light(beams,2.489,.88,d*.747,2.32,1.42,'#b9eeff',.51);
        s.light(beams,2.539,.88,d*.747,3.115,.246,'#f3ffff',.513);
        s.light(beams,3.433,-.202,d*.697,4.412,1.146,'#9bdaff',.578,'floor');
      }
      s.turns.push(t=>{
        const a=s.action(id);
        car.rotation.y=-.652+.17*Math.sin(t*.437)-.239*a;
        beams.visible=a>.03&&!car.userData.atWheel;
        beams.scale.setScalar(.05+.95*a);
      });
      s.shadow(plinth,0,.013,0,6.548,4.381,.98);
      s.shadow(car,0,.013,0,5.48,2.832,.98);
      for(const d of [-1,1]) for(const k of [-1,1]) {
        s.shadow(car,1.451*d,.010,.861*k,1.17,.668,.96);
        s.shadow(car,1.451*d,.012,.861*k,.72,.477,.92);
      }
      break;
    }
    case 'jdc-gallery':
    case 'los-leones-nuptiae':
    case 'gigantes-street-food':
    case 'my-special-hair': boutique(s,p,id);break;
    case 'monopatinmonkey': mobility(s,p); break;
    case 'precios-locos': appliances(s,p); break;
    case 'toldos-noa': terrace(s,p); break;
    case 'panelex': panels(s,p); break;
    case 'f5-arquitectos':
    case 'quality-homes':
    case 'megias-frutas':
    case 'gonzalez-del-viejo':
    case '05-maquinaria':
    case 'zonasport':commercial(s,p,id);break;
    case 'colegio-santo-tomas':classroom(s,p);break;
    case 'granja-orea': ridingSchool(s,p); break;
  }
}
