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
import { driverWall } from './motoring';

function pedestal(s: Workshop, p: Group, x: number, radius: number, color: string) {
  s.tube(p, x, 0.085, 0, radius, 0.17, '#263649', 1, 72);
  s.tube(p, x, 0.11, 0, radius + 0.008, 0.03, s.lamp(color), 1, 40);
  s.tube(p, x, 0.195, 0, radius - 0.05, 0.055, s.metal(steel), 1, 72);
  s.shadow(p, x, 0.009, 0.1, radius * 3.312, radius * 3.248);
  s.light(p, x, 0.011, 0.1, radius * 3.2, radius * 2.35, color, 0.33, 'floor');
  return s.group(p, x, 0.227, 0);
}

export function displays(s: Workshop, p: Group, id: string) {
  switch (id) {
    case 'autoescuela-agora': {
      commercial(s, p, id);
      drivingTest(s, p);
      driverWall(s, p, true);
      break;
    }
    case 'autos-rs-montijo': {
      driverWall(s, p, false);
      const plinth = pedestal(s, p, -0.32, 2.662, '#8cbae5');
      const car = createShowcaseCar('autosrs', s);
      plinth.add(car);
      s.tracking.set(id, car);
      const beams = s.group(car);
      for (const d of [-1, 1]) {
        s.light(beams, 2.397, 0.903, d * 0.838, 1.86, 1.29, '#b9eeff', 0.51);
        s.light(beams, 2.424, 0.903, d * 0.838, 2.661, 0.246, '#f3ffff', 0.513);
        s.light(beams, 3.433, -0.202, d * 0.697, 4.412, 1.146, '#9bdaff', 0.578, 'floor');
      }
      s.turns.push((t) => {
        const a = s.action(id);
        car.rotation.y = -0.652 + 0.17 * Math.sin(t * 0.437) - 0.239 * a;
        beams.visible = a > 0.03 && !car.userData.atWheel;
        beams.scale.setScalar(0.05 + 0.95 * a);
      });
      s.shadow(plinth, 0, 0.013, 0, 6.548, 4.381, 0.98);
      break;
    }
    case 'jdc-gallery':
    case 'los-leones-nuptiae':
    case 'gigantes-street-food':
    case 'my-special-hair':
      boutique(s, p, id);
      break;
    case 'monopatinmonkey':
      mobility(s, p);
      break;
    case 'precios-locos':
      appliances(s, p);
      break;
    case 'toldos-noa':
      terrace(s, p);
      break;
    case 'panelex':
      panels(s, p);
      break;
    case 'f5-arquitectos':
    case 'quality-homes':
    case 'megias-frutas':
    case 'gonzalez-del-viejo':
    case '05-maquinaria':
    case 'zonasport':
      commercial(s, p, id);
      break;
    case 'colegio-santo-tomas':
      classroom(s, p);
      break;
    case 'granja-orea':
      ridingSchool(s, p);
      break;
  }
}
