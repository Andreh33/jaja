import type { Ground } from '../ground';
import type { Person } from '../paseantes/rig';
import type { Car } from '../paseantes/traffic';
import { field, sector, marketPlot, onMarket, type Lane, type Valley } from './data';
import { enGlorieta } from './glorietas';
import { exteriorSpans, parcelsNear, type Parcel } from './deslinde';
import { cabezas, parkWalk } from './adoquines';
import { furnitureAhead } from './furniture';
import { isBarbano } from './atlas';

const { abs, sin, cos, hypot, min, max, PI, atan2 } = Math;
type Point = { x: number; z: number };
export type Stroll = Point & {
  key: string; dx: number; dz: number; length: number; yaw: number; side: number;
  phase: number; speed: number; pause: number; bag: boolean; y: number; rank: number;
  meeting?:boolean; frontage?:Parcel[];
};
type Range = [number, number];
const wide = /Avenida|Ronda|Paseo|Bulevar/;
const square = /Plaza de España|Calle Mayor/;
const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

// Clip a straight path against an oriented rectangle dilated by the width of
// the pedestrian. Work in metres on the path rather than sampling footfalls.
// Short columns and narrow walls therefore cannot fall between two probes.
function clip(
  spans: Range[], x: number, z: number, dx: number, dz: number,
  u: number, v: number, a: number, b: number, w: number, d: number,
) {
  const rx = x - u, rz = z - v;
  const t = rx * a + rz * b, s = rz * a - rx * b;
  const across = a * dx + b * dz || 1e-12, along = a * dz - b * dx || 1e-12;
  const p = (-w - t) / across, q = (w - t) / across;
  const m = (-d - s) / along, n = (d - s) / along;
  const start = max(min(p, q), min(m, n)), stop = min(max(p, q), max(m, n));
  if (start >= stop || stop < 0) return;
  for (let i = spans.length - 1; i >= 0; i--) {
    const [l, r] = spans[i];
    if (r <= start || l >= stop) continue;
    spans.splice(i, 1);
    if (start - l > 3.8) spans.push([l, start]);
    if (r - stop > 3.8) spans.push([stop, r]);
  }
}

function path(
  ground: Ground, roads: Lane[], key: string, seed: number, row: Lane | undefined, side: number,
  x: number, z: number, dx: number, dz: number, length: number, pavement: number,
  busy: boolean, shopper: boolean, data?: Valley,
): Stroll | undefined {
  // The full path can extend into the next tile before its walls mount.
  // Leave shoulder room both along the route and around each turn.
  const frontage = data ? parcelsNear(data,x,z,x+dx*length,z+dz*length,2) : undefined;
  const spans: Range[] = frontage ?
    exteriorSpans(frontage,{x,z,dx,dz},.81,length-.81,-.42,.42,.42) :
    [[.81, length - .81]];
  if (!spans.length) return;
  const mx = x + dx * length * .5, mz = z + dz * length * .5;
  if(row && parkWalk(row)){
    const park=cabezas, half=park.length*.5;
    clip(spans,x,z,dx,dz,park.x+half*park.dx,park.z+half*park.dz,
      park.dx,park.dz,half+.42,park.r+.42);
    if(!spans.length)return;
  }
  for (const other of roads) {
    if (other === row || other[5] > 1) continue;
    const [a, b, u, v, w] = other;
    const m = (a + u) * .005, n = (b + v) * .005;
    if (abs(mx - m) > 52 || abs(mz - n) > 52) continue;
    const size = hypot(u - a, v - b);
    if (!size) continue;
    clip(spans, x, z, dx, dz, m, n, (u - a) / size, (v - b) / size,
      size * .005 + min(1.65, w * .0031) + .36, w * .005 + .41);
    if (!spans.length) return;
  }
  // The workshop attendant stands beside the left garage door.
  clip(spans, x, z, dx, dz, 3043.8, -706.57, 1, 0, .97, .97);
  // The crossing deck and the stone parking pads project 17–39 mm above
  // their pavements. A fixed-height walking route cannot step through them.
  const floor = row ? pavement+.005 : .136;
  const reach=length*.5+1.5;
  for (const item of ground.local(mx, mz, reach)) {
    if (item.dead || item.part.solid === false || item.part.automobile ||
        item.box.max.y <= floor || item.box.min.y > 1.97) continue;
    const h = item.hull;
    const gap = item.part.group === 'vega-casa' ? .42 : .44;
    clip(spans, x, z, dx, dz, h.centerX, h.centerZ, h.u, h.v, h.across + gap, h.along + gap);
    if (!spans.length) return;
  }
  furnitureAhead(ground,mx,mz,reach,(px,pz,yaw,w,d)=>{
    clip(spans,x,z,dx,dz,px,pz,cos(yaw),-sin(yaw),w*.5+.44,d*.5+.44);
  });
  let a = 0, size = 0;
  for (const [left, right] of spans) {
    if (right - left <= size || right - left < (busy ? 4.65 : 7.3)) continue;
    const m = (left + right) * .5;
    if (ground.extension?.blocked(x + dx * m, z + dz * m, pavement)) continue;
    if (enGlorieta(x + dx * m, z + dz * m) || enGlorieta(x + dx * left, z + dz * left) ||
        enGlorieta(x + dx * right, z + dz * right)) continue;
    size = right - left;
    a = left;
  }
  if (!size) return;
  const jogger = !shopper && size > 19 && seed % 13 === 6;
  return {
    key, x: x + a * dx, z: z + a * dz, dx, dz, length: size, y: pavement, frontage,
    yaw: atan2(-dx, -dz), side, phase: (seed % 14753) / 14753,
    speed: jogger ? 2.67 : .91 + .067 * ((seed >>> 6) % 10),
    pause: (jogger ? .91 : shopper ? 4.61 : 1.75) + (seed % 27) * .093,
    bag: shopper && seed % 3 !== 2, rank: shopper ? 10 : busy ? 5 : 0,
  };
}

// Paths only exist in the viewer's streamed area. Their phase and look
// directions come from the source lane, independent of tile loading order.
export function walksNear(data: Valley, ground: Ground, at: Point, radius: number) {
  const result: Stroll[] = [];
  if (at.x < 350) return result;
  const roads: Lane[] = [];
  const pad = radius + 58;
  for (let i = field(at.x - pad); i <= field(at.x + pad); i++)
    for (let j = field(at.z - pad); j <= field(at.z + pad); j++) {
      const tile = data.tiles[sector(i, j)];
      if (tile) for (const lane of tile[1]) if (lane[5] !== 3) roads.push(lane);
    }
  for (const road of roads) {
    const [a, b, u, v, w, kind, i, town, quiet] = road;
    if (town > 1 || quiet || (i < 0 && kind !== 2) || kind === 1) continue;
    const mx = (a + u) * .005, mz = (b + v) * .005;
    if ((mx - at.x) ** 2 + (mz - at.z) ** 2 > (radius + 18) ** 2 || onMarket(mx, mz)) continue;
    const length = hypot(u - a, v - b) * .01;
    if (length < 8 || enGlorieta(mx, mz) ||
        data.plazas.some(({ at: [x,z] }) => (x - mx) ** 2 + (z - mz) ** 2 < 38 * 38)) continue;
    const seed = (Math.imul(a ^ v, 723717) ^ Math.imul(b ^ u, 139073)) >>> 0;
    const name = data.names[i] ?? '';
    const avenue = wide.test(name);
    const shop = data.places.some(([, , x, z, , , branch]) => branch && (mx - x) ** 2 + (mz - z) ** 2 < 28 ** 2);
    const busy = kind === 2 || shop || avenue || (isBarbano(mx, mz) && square.test(name));
    if (!busy && seed % 5 > 1) continue;
    const dx = (u - a) * .01 / length, dz = (v - b) * .01 / length;
    // At Teide and Castelar the plaza still owns the lower stone apron.
    // Keep that support where the street lookup gives way to the plaza.
    const pavement = kind === 2 && ground.extension?.paving?.(mx,mz) === .029 ? .029 : .075;
    for (const side of [-1, 1]) {
      // Stay between the line of avenue trees and the kerb, or just outside
      // the line of the lamp standards on narrow streets.
      const key = [a,b,u,v,side].join('/');
      let route: Stroll | undefined;
      const gaps = kind === 2 ? parkWalk(road) ? [1.07,.72,.54] : [.54] :
        avenue ? [.71] : busy ? [1.09, .53, .28] : [.88];
      for (const gap of gaps) {
        const offset = side * (kind === 2 ? gap : w * .005 + gap);
        route = path(ground, roads, key, (seed + 202349 * (1 + side)) >>> 0, road, side,
          a * .01 - offset * dz, b * .01 + offset * dx, dx, dz, length,
          pavement, busy, shop, data);
        if (route) break;
      }
      if (route) {
        result.push(route);
        if (!busy || kind === 2) break;
      }
    }
  }
  const [x,z] = marketPlot.at;
  if (abs(at.x - x) < radius + 58 && abs(at.z - z) < radius + 38) {
    // The accessible zebra runs between the parking rows, with a second
    // raised arcade along the glazed entrance.
    for (const side of [-1, 1]) {
      const across = path(ground, [], 'market/' + side, side > 0 ? 12004 : 8247, undefined, side,
        x - 53, z + .68 * side, 1, 0, 60.2, .083, true, true);
      const front = path(ground, [], 'arcade/' + side, side > 0 ? 15331 : 27101, undefined, side,
        x + 8.86 + .61 * side, z - 12, 0, 1, 23.8, .109, true, true);
      if (across) result.push(across);
      if (front) result.push(front);
    }
  }
  const distance = (p: Stroll) => {
    const rx = at.x - p.x, rz = at.z - p.z, t = max(0, min(p.length, rx * p.dx + rz * p.dz));
    return hypot(rx - p.dx * t, rz - p.dz * t) - p.rank;
  };
  result.sort((a, b) => distance(a) - distance(b));
  return result;
}

// Reserve the moving person's entire path, not their current position.
// The final traveller at a corner turns early instead of walking through
// their neighbour. Built only when the street slots stream in.
export function walkingSpace(){
  type Strip = Point & {dx:number;dz:number;half:number;gap:number;key?:string};
  const taken:Strip[]=[];
  function reserve(x:number,z:number,u:number,v:number,extra=0,key?:string){
    const length=hypot(u-x,v-z);
    taken.push({x:(x+u)*.5,z:(z+v)*.5,dx:length?(u-x)/length:1,dz:length?(v-z)/length:0,
      half:length*.5,gap:.84+extra,key});
  }
  function claim(p:Stroll){
    const run=p.meeting?0:p.length;
    reserve(p.x,p.z,p.x+run*p.dx,p.z+run*p.dz,0,p.meeting?p.key.slice(0,p.key.lastIndexOf('/')):p.key);
  }
  function fit(path:Stroll){
    const {x,z,dx,dz,length}=path;
    const range:Range[]=[[0,length]];
    const mx=x+length*.5*dx,mz=z+length*.5*dz;
    for(const strip of taken){
      const reach=length*.5+strip.half+2*strip.gap;
      if(abs(mx-strip.x)>reach||abs(mz-strip.z)>reach||strip.key===path.key)continue;
      clip(range,x,z,dx,dz,strip.x,strip.z,strip.dx,strip.dz,strip.half+strip.gap,strip.gap);
      if(!range.length)return;
    }
    let best=0,start=0;
    for(const [a,b] of range)if(b-a>best){best=b-a;start=a}
    if(best===length)return path;
    return {...path,x:x+dx*start,z:z+dz*start,length:best};
  }
  return {reserve,claim,fit};
}

// Use two of the existing street slots, both on the same validated stretch
// of pavement. A continuing route keeps its original marks when tiles reload.
export function streetMeetings(paths:Stroll[],at:Point,capacity:number,previous:ReadonlyMap<number,Stroll>,
  space=walkingSpace(),nearby?:ReadonlySet<string>){
  const chosen:Stroll[]=[];
  const kept=new Map(Array.from(previous.values(),p=>[p.key,p]));
  for(const p of previous.values())space.claim(p);
  let pairs=0;
  // Changing the order of the nearest roads must not turn a visible
  // walker into a stationary pair, nor replace half of a conversation.
  const retained=new Set<string>();
  if(nearby?.size)for(const {key} of paths){
    if(chosen.length>=capacity)break;
    const walker=kept.get(key),a=kept.get(key+'/meet'),b=kept.get(key+'/reply');
    if(walker&&nearby.has(key)){
      chosen.push(walker);
      retained.add(key);
    }else if(a&&b&&chosen.length+2<=capacity&&(nearby.has(a.key)||nearby.has(b.key))){
      chosen.push(a,b);
      retained.add(key);
      pairs++;
    }
  }
  for(const candidate of paths){
    if(chosen.length>=capacity)break;
    if(retained.has(candidate.key))continue;
    const path=kept.get(candidate.key)??space.fit(candidate);
    if(!path)continue;
    // Keep distinct keys for a walker and for the two people meeting on
    // that path. Otherwise a single spare slot can leave one of them frozen.
    const lead=path.key+'/meet',mate=path.key+'/reply';
    const existing=kept.get(lead),other=kept.get(mate);
    if(pairs<2&&chosen.length+2<=capacity&&path.speed<2&&path.length>5&&
       !path.key.startsWith('market/')&&!path.key.startsWith('arcade/')){
      if(existing&&other&&hypot(at.x-existing.x,at.z-existing.z)<34){
        chosen.push(existing,other);pairs++;
        continue;
      }
      const projection=(at.x-path.x)*path.dx+(at.z-path.z)*path.dz;
      const center=max(1.42,min(path.length-1.42,projection+(projection<path.length/2?6:-6)));
      const x=path.x+center*path.dx,z=path.z+center*path.dz;
      if(hypot(x-at.x,z-at.z)<30&&!chosen.some(p=>p.meeting&&hypot(x-p.x,z-p.z)<10)){
        for(const side of [-1,1])chosen.push({...path,key:side<0?lead:mate,meeting:true,
          x:x+side*.735*path.dx,z:z+side*.735*path.dz,
          yaw:path.yaw+(side>0?PI:0)+side*.13,bag:side<0&&path.bag});
        space.claim(chosen[chosen.length-2]);space.claim(chosen[chosen.length-1]);
        pairs++;continue;
      }
    }
    chosen.push(path);
    space.claim(path);
  }
  return chosen;
}

// Ease feet to a stop before turning to inspect a window. Start from different
// points in the cycle so a whole block never turns or stops at once.
export function stroll(p: Stroll, seconds: number, person: Person) {
  if(p.meeting){
    person.body.x=p.x;person.body.z=p.z;person.body.y=p.y;
    person.speed=person.talk=0;
    person.yaw=p.yaw;
    const reply=p.key.endsWith('/reply');
    const turn=seconds+p.phase*27;
    person.conversation=(reply?-1:1)*sin(1.09*turn+.59*sin(turn*.76));
    person.look=(reply?-.13:.13)+.063*sin(seconds*.71+person.id);
    return;
  }
  person.conversation=undefined;
  const ramp = .55;
  const span = p.length / p.speed + ramp;
  const half = span + p.pause;
  const elapsed = (seconds + 2 * half * p.phase) % (2 * half);
  const back = elapsed >= half;
  const t = back ? elapsed - half : elapsed;
  const u = min(t, span);
  const distance = p.speed * (u < ramp ? .5 * u * u / ramp :
    u > span - ramp ? span - ramp - .5 * (span - u) ** 2 / ramp : u - .5 * ramp);
  const along = back ? p.length - distance : distance;
  const turn = smooth((t - span - .12) / .77) * .5 +
    smooth((t - half + .92) / .78) * .5;
  person.body.x = p.x + p.dx * along;
  person.body.z = p.z + p.dz * along;
  person.body.y = p.y;
  person.speed = p.speed * max(0, min(1, u / ramp, (span - u) / ramp));
  person.yaw = p.yaw + (back ? PI : 0) + (back ? p.side : -p.side) * PI * turn;
  person.look = .157 * sin(seconds * .8 + p.phase * 42) + .063 * sin(seconds * 1.31) +
    .38 * sin(turn * PI * 2) * (back ? p.side : -p.side);
  person.talk = 0;
}

// Predict the nearest approach of a moving car in its own frame. Keep the
// walker clear of the swept flank instead of stepping through parked cars.
export function avoidCars(p: Point, cars: readonly Car[], yaw: number, pace: number) {
  let shift = 0;
  for (const car of cars) {
    if (!car.active || abs(car.y) > 2) continue;
    const x = p.x - car.x, z = p.z - car.z;
    if (x*x + z*z > 42*42) continue;
    if (car.vx*car.vx + car.vz*car.vz > 5.5**2 && x*sin(yaw)+z*cos(yaw)<0) continue;
    const a = sin(car.yaw), b = cos(car.yaw);
    const vx = car.vx + sin(yaw) * pace, vz = car.vz + cos(yaw) * pace;
    const t = max(0, min(.82, (x * vx + z * vz) / (vx * vx + vz * vz || 1)));
    const rx = x - vx*t, rz = z - vz*t;
    const across = rx*b - rz*a;
    if (abs(across) > car.width * .5 + .81 || abs(rx*a + rz*b) > car.length * .5 + .92) continue;
    const side = (cos(yaw - car.yaw) * across >= 0 ? 1 : -1);
    shift = side * max(abs(shift), min(1.52, car.width * .5 + .8 - abs(across)));
  }
  return shift;
}
