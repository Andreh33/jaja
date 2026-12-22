import { extraCars, townCars } from '../src/components/reflejo/traffic/avenues';
import { trafficParts } from '../src/components/reflejo/traffic/route';
import { models } from '../src/components/reflejo/vehicles/custom/catalog';
import { modelIndex } from '../src/components/reflejo/vehicles/traffic-physics';

const slots = [...trafficParts(), ...townCars(), ...extraCars()].map(p => p.traffic!);
export const showroomSlots = models.map((name, i) => {
  const slot = slots.find(s => modelIndex(s) === i);
  if (slot === undefined) throw new Error('Missing service for ' + name);
  return slot;
});
