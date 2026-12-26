import { plots } from '../farm/land';
import { strip } from '../vehicles/practice';
import { depot } from '../vehicles/depot-site';

// Keep foliage out of playable plots before a purchase, too. Otherwise a
// neighbour joining the room would change what is visible on the same road.
const plotsBySite = plots.flatMap(p => [...p.centers]);
export function occupiedLand(x:number,z:number,r:number) {
  if(Math.abs(x-strip.x)<=strip.width*.5+r && Math.abs(z-strip.z)<=strip.half+r)return true;
  if(Math.abs(x-depot.x)<=10+r && Math.abs(z-depot.z)<=10+r)return true;
  for(const [u,v] of plotsBySite)if(Math.abs(x-u)<=45+r && Math.abs(z-v)<=30+r)return true;
  return false;
}
