import { gardens } from './garden';
import { rooms } from './rooms';
import { colonnade, vault, forum } from './hall';
import { drum, lightwell } from './lantern';
import { porticoFront, cupolaCorners } from './loggia';
import { sidesAndRear } from './order';
import { Frame, sides } from '../kit';
import { grounds, threshold, marbleStairs, gallery, vaultPosts } from './stairs';
import { north, outer, sideDoor } from './layout';

export function council(world:Frame) {
  const hall=world.at(0,0,-103);
  grounds(hall);
  threshold(hall.at(0,0,-1),17.22,6,3.126,true);
  threshold(hall.at(0,0,north,2),5.099,6,2.638);
  for(const s of sides)threshold(hall.at(s*outer,0,sideDoor,s),5.09,6,2.638);
  marbleStairs(hall);
  gallery(hall);
  vaultPosts(hall);
  sidesAndRear(hall);
  porticoFront(hall);
  cupolaCorners(hall);
  lightwell(hall);
  drum(hall);
  colonnade(hall);
  vault(hall);
  forum(hall);
  rooms(hall);
  gardens(hall);
  hall.visit('ayuntamiento','Ayuntamiento Latech','Plaza Mayor',
    'Sube la escalinata de mármol hacia el balcón o sigue bajo ella hasta el salón de plenos.',undefined,0,21.88);
}
