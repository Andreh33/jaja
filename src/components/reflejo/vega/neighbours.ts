import {molinoLevel} from './molino-bridge';
import {sheltered} from '../weather-contact';
import { grip } from '../paseantes/grip';
import { hits, separate } from '../paseantes/impact';
import { propel } from '../force';
import { validHit } from '../network/street';
import type { Carry, Player } from '../network/types';
import type { CrowdHit } from '../paseantes';
import type { instrument } from '../sound';
import * as T from 'three';
import { bodyAt, type Body, type Ground } from '../ground';
import { wardrobe } from '../paseantes/wardrobe';
import { motion } from '../paseantes/motion';
import { contact } from '../paseantes/contact';
import { traffic, launchSpeed } from '../paseantes/traffic';
import type { Crossings, WallHit } from '../paseantes/crossings';
import { chainReactions, type CrowdContact } from '../paseantes/chain';
import type { Person, Detail } from '../paseantes/rig';
import { valleyReady } from './data';
import { indoors } from './deslinde';
import { avoidCars, streetMeetings, stroll, walkingSpace, walksNear, type Stroll } from './promenade';
import { shoppingBags } from './shopping-bags';
import { portals } from './access';
import { customers, inTraffic, shoppingTrip } from './shopper';
import { plazaBarbano } from './barbano';
import { montijoCentre } from './montijo-palms';
import { avenueWalkers, plazaWalkers } from './vecinos-plaza';
import { plazaReaction } from './cristian';

type Plan = [count: number, speed: number, points: number[], laneOffset?: number];
const { sin, cos, hypot, PI, min, max, atan2 } = Math;
const streetCapacity=18;
const detours=[0,.49,-.49,.91,-.91,1.41,-1.41];
// Meter offsets from the origin of the compiled valley (703200, 4308633).
// Montijo's bandstand, Puebla's fountain, Campo de la Iglesia and Barbaño.
const locations = [
  montijoCentre,
  [2722.25, 876.75],
  [3390, -847],
  plazaBarbano.at,
];

function alongIsland(x: number, z: number) {
  const c = cos(.343), s = sin(.343);
  return [x * c - z * s, z * c + x * s];
}

// Walks are in plaza coordinates. Positive counts describe loops, negative
// counts stagger return trips and a zero is a conversation at two fixed marks.
const walks: Plan[][] = [
  [
    [
      4,
      1.16,
      [
        // Take the plaza side of the market counters on the north-west corner.
        -12.6, -4, -10.2, -4.9, -8.1, -5.7, -7.3, -8.6, -3, -9.5, 4, -9, 10, -7.7, 13.4, -3.3, 13.7, 1.85, 10, 6.52, 5, 8, 1, 9.3, -4.7,
        9, -10, 6.2, -12.4, 2,
      ],
    ],
    [
      3,
      1.31,
      [
        6.68, -2.8, 3.8, -5.7, -2, -6.6, -6.4, -4.8, -7.4, 0, -6.3, 4.1, -3.1, 6.2, 2.1, 6.35, 6.96, 3.4,
        7.53, 0.1,
      ],
    ],
    [-1, 1.23, [-54.9, 6.1, -48.18, 3.8, -41.24, 0.96, -35.42, -0.22, -31.12, -0.54]],
    // Both lanes fit between the stacked chairs and M78's glass screen.
    [-2, 1.1, [-31.4, 19.74, -21.6, 20.25, -13.7, 21.91, -8.4, 22.17, 0, 22.66,
      6.7, 22.43, 10.43, 22.17, 15.95, 22.21], .45],
    // Both directions pass outside the planter's end post. The north
    // walk stays on the square side of the two new entrance steps.
    [-2, 1.34, [19.8, 14.7, 23.4, 9.02, 26.68, 2.06, 29.4, -0.17, 38.3, -3.86, 48.9, -7.6, 55, -9.46]],
    [
      -1,
      1.14,
      [18.3, -7.32, 16.64, -13.65, 17.3, -19.04, 7.6, -19.07, 1.03, -19.23, -4.5, -21.79, -7.36, -36.7],
    ],
    [-1, 1.29, [15.06, 13.13, 18.3, 17.95, 20.9, 24.8, 22.83, 33.2, 24.7, 40.5]],
    [0, 0, [-9.35, -1.23, -9.52, -2.45]],
    [0, 0, [7.85, 17.83, 8.94, 18.18]],
  ],
  [
    [
      4,
      1.19,
      [
        -11, -5, -9, -9, -2, -10.51, 4.56, -9.28, 8.04, -6.01, 9.81, -1.4, 8.65, 4.9, 3.49, 8.71, -2.8, 9.34,
        -8.4, 6.92, -11.24, 2.01,
      ],
    ],
    [
      3,
      1.28,
      [
        6.47, 1.45, 5.47, -3.42, 2.45, -6.11, -3.12, -6.24, -6.43, -3.18, -6.82, 1.61, -4.98, 5.07, -1.19,
        6.52, 4.47, 5.07,
      ],
    ],
    // Round the end of the church wall before approaching Rosario.
    [-1, 1.14, [-56, 6.58, -45, 6.62, -35.79, 6.37, -27.1, 6.4, -22.1, 8.6, -20.6, 12.37, -17.63, 14.55]],
    [
      -2,
      1.28,
      [
        -21.74, 16.05, -20.4, 21.96, -16.6, 24.75, -10.01, 26.7, -3.63, 27.23, 5.29, 26.2, 10.01, 29, 10.8,
        39.21,
      ],
    ],
    [
      -2,
      1.37,
      [
        20.07, -12.3, 24.99, -14.45, 28.24, -11, 29.42, -3.98, 30.99, 4.81, 31.35, 9.2, 38.26, 10.81, 43.89,
        10.32,
      ],
    ],
    [
      -1,
      1.09,
      [
        -17.18, -39.76, -19.32, -26.91, -15.58, -23.32, -8.02, -23.89, 1.94, -23.49, 12, -22.3, 20.66,
        -20.67,
      ],
    ],
    // Take the south side of the two thin posts in Rosario, leaving
    // enough space for a full sidestep towards the bollards.
    [-1, 1.31, [12.2, 15.86, 16.23, 16.53, 21.27, 18.29, 29.49, 19.9,
      33.62, 20.63, 37.5, 20.78, 43.69, 21.30]],
    [0, 0, [0.4, -8.23, 1.62, -8.02]],
    [0, 0, [-8.37, 1.15, -9.23, 1.97]],
    [0, 0, [18.74, 0.44, 18.56, 1.62]],
  ],
  [
    [
      3,
      1.227,
      [
        -31.55, 17.5, -25.66, 20.72, -17.35, 27.56, -8.6, 30.23, 1.61, 25.44, 11.551, 17.247, 17.245, 14.07,
        29.24, 5.9, 25.61, 4.355, 10.384, 13.43, 4.381, 18.86, -2.62, 21.04, -10.65, 23.09, -20.56, 18.55,
        -25.36, 13.09,
      ],
    ],
    [-2, 1.17, [-16.52, 57.6, -8.28, 62.12, -4.91, 65.72, -2.035, 63.69, -6.76, 58.74, -11.41, 52]],
    [
      -1,
      1.18,
      [
        -34.02, 14.37, -35.28, 9.96, -30.01, 2.77, -24.12, -4.32, -18.45, -10.68, -11.87, -15.38, -1.23,
        -21.24, 9.15, -29.65,
      ],
    ],
    [0, 0, [-10.9, 35.18, -9.6, 34.79]],
    [0, 0, [4.31, 15.11, 5.14, 14.25]],
  ],
  [
    [0, 0, [...alongIsland(-4.3, -.92), ...alongIsland(-5.42, -1.12)]],
    [0, 0, [...alongIsland(4.04, 1.17), ...alongIsland(5.31, .76)]],
  ],
];

function sample(town: number, plan: Plan) {
  const [count, speed, path, laneOffset=.55] = plan;
  const knots: T.Vector3[] = [];
  for (let i = 0; i < path.length; i += 2) knots.push(new T.Vector3(path[i], 0, path[i + 1]));
  const curve = new T.CatmullRomCurve3(knots, count > 0);
  const steps = Math.ceil(curve.getLength() * 3.2);
  const line = curve.getSpacedPoints(steps);
  const length = curve.getLength(),
    span = length / (speed || 1);
  const pause = 2.86,
    period = count > 0 ? span : 2 * (span + pause);
  const closed = count > 0;
  const move = new T.Vector3(),
    ahead = new T.Vector3();
  function point(t: number, out: T.Vector3) {
    const k = steps * (closed ? (t + 1) % 1 : max(0, min(1, t)));
    const j = min(Math.floor(k), steps - 1);
    out.lerpVectors(line[j], line[j + 1], k - j);
  }
  function at(seconds: number, person: Person, slot: number) {
    const { body, id } = person;
    if (count === 0) {
      const other = 1 - slot;
      body.x = locations[town][0] + path[slot * 2];
      body.z = locations[town][1] + path[slot * 2 + 1];
      const facing = atan2(path[slot * 2] - path[other * 2], path[slot * 2 + 1] - path[other * 2 + 1]);
      person.yaw = facing + (slot ? 0.142 : -0.142);
      const phrase = sin(seconds * 1.14 + id - slot + 0.6 * cos(seconds * 0.91));
      person.conversation=slot?-phrase:phrase;
      person.talk = min(1, max(0.032, (slot ? -phrase : phrase) * 1.44));
      person.look = facing - person.yaw;
      return;
    }
    const elapsed = (seconds + period * (slot / Math.abs(count) + 0.137)) % period;
    const back = !closed && elapsed >= span + pause;
    const time = back ? elapsed - span - pause : elapsed;
    // A short easing window removes the sudden stop at a turnaround.
    const ramp = 0.51;
    const travel = closed
      ? time
      : time < ramp
        ? (0.5 * time * time) / ramp
        : time > span - ramp
          ? span - ramp - (0.5 * max(0, span - time) ** 2) / ramp
          : time - 0.5 * ramp;
    const t = min(1, travel / (closed ? span : span - ramp));
    const u = back ? 1 - t : t;
    point(u, move);
    point(u + 0.25 / length, ahead);
    const dx = ahead.x - move.x,
      dz = ahead.z - move.z;
    point(u - 0.25 / length, ahead);
    const angle = atan2(ahead.x - move.x - dx, ahead.z - move.z - dz);
    const turnSpan=pause-.72;
    const pivot=closed?0:T.MathUtils.clamp((time-span-.41)/turnSpan,0,1);
    const turn = pivot*pivot*(3-2*pivot);
    const lane = count < -1 ? (back ? -laneOffset : laneOffset) * cos(turn * PI) : 0;
    body.x = locations[town][0] + move.x + cos(angle) * lane;
    body.z = locations[town][1] + move.z - sin(angle) * lane;
    person.yaw = angle + (back ? 1 + turn : turn) * PI;
    // The pair changes lanes during the turn. Match the
    // foot cycle to the derivative of that arc, including the easing.
    const across=count < -1 ? laneOffset*PI*sin(turn*PI)*6*pivot*(1-pivot)/turnSpan : 0;
    const along=speed*span/(span-ramp)*max(0,min(time/ramp,1,(span-time)/ramp));
    person.speed=closed?speed:max(across,along);
    person.look = 0.17 * sin(seconds * 0.661 + id) + 0.43 * sin(seconds * 2.7) * sin(PI * turn);
    person.talk = 0;
  }
  function protect(space:ReturnType<typeof walkingSpace>){
    const [x,z]=locations[town];
    if(!count){
      for(const i of [0,2])space.reserve(x+path[i],z+path[i+1],x+path[i],z+path[i+1]);
      return;
    }
    // Include both lanes of an out-and-back walk. The polyline is the
    // same one used by at(), including the last segment of each loop.
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      space.reserve(x+a.x,z+a.z,x+b.x,z+b.z,count < -1 ? laneOffset : 0);
    }
  }
  return { count, at, protect };
}

export function neighbours(scene: T.Scene, ground: Ground, mobile: boolean, sound?:ReturnType<typeof instrument>) {
  const root = new T.Group();
  root.name = 'Vecinos de las Vegas Bajas';
  // Resolve soles, shadows and walking rigs against the very same treads as the player.
  function localFloor(x: number,z: number){
    const base=ground.extension?.paving?.(x,z)??0;
    if(base>0)return base;
    if(z< -764){
      const a=x-locations[2][0],b=z-locations[2][1];
      if(b>50)return b>57?.05:.028;
      return (a< -29&&b<5)||b<0?.036:.071;
    }
    return .024;
  }
  root.visible = false;
  scene.add(root);
  const cast: Person[] = [];
  const roles: { town: number; slot: number; route: ReturnType<typeof sample>; allowance: number }[] = [];
  for (const [town, plans] of walks.entries())
    for (const p of plans) {
      const route = sample(town, p);
      const count = route.count === 0 ? 2 : Math.abs(route.count);
      for (let slot = 0; slot < count; slot++) {
        const id = cast.length;
        const walker = !slot && p === plans[0] ? plazaWalkers[town] : undefined;
        const person: Person = {
          id,
          body: bodyAt(),
          resident: walker?.resident,
          scale: walker?.scale ?? 0.991 + 0.076 * sin(id * 2.849),
          yaw: 0,
          speed: 0,
          distance: 0,
          talk: 0,
          look: 0,
          stunned: false,
        };
        route.at(0, person, slot);
        person.body.y = localFloor(person.body.x, person.body.z);
        cast.push(person);
        roles.push({ town, slot, route, allowance: route.count > 0 ? 0.74 : route.count < 0 ? 0.31 : 0.21 });
      }
    }
  // Street slots share the same skin, pose texture and three draw calls as the
  // main plazas. Do not allocate a character per street in the cadastral map.
  const avenueStart=cast.length, shopperStart=avenueStart+avenueWalkers.length;
  const streetStart = shopperStart+customers.length, capacity = mobile ? 11 : streetCapacity;
  const avenueRoutes = new Map<number, Stroll>();
  let visits: (ReturnType<typeof shoppingTrip>|undefined)[]=[];
  const routes = new Map<number, Stroll>();
  const cars = traffic(ground,p=>{if(!grasp.carries(p))sound?.voices?.react(p,'danger')});
  let crossing: Crossings | undefined;
  const bags = shoppingBags(root, capacity+customers.length);
  let centerX = Infinity, centerZ = Infinity;
  for (let i = 0; i < avenueWalkers.length+capacity+customers.length; i++) {
    const id = cast.length;
    const walker = avenueWalkers[i];
    cast.push({
      id, body: bodyAt(), resident:walker?.resident, scale: walker?.scale ?? .994 + .081 * sin(id * 2.849),
      yaw: 0, speed: 0, distance: 0, talk: 0, look: 0, stunned: false,
    });
  }
  // Street slots are on continuous paving and the four main plazas have a
  // local height sampler for each ankle and its contact shadow.
  const paving: Ground = Object.create(ground);
  let streetHeight: number | undefined;
  paving.footHeight = (x, z) => streetHeight ?? localFloor(x, z);
  // Queries use Ground's own sequence counter, shared by every collider.
  // A second copy can silently skip a wall in a fall or during recovery.
  paving.ray = ground.ray.bind(ground);
  paving.local = ground.local.bind(ground);
  paving.safe = ground.safe.bind(ground);
  paving.recover = ground.recover.bind(ground);
  paving.reconcile = ground.reconcile.bind(ground);
  const sun = mobile
    ? scene.children.find((o): o is T.DirectionalLight => o instanceof T.DirectionalLight && o.castShadow)
    : undefined;
  const clothing = wardrobe(cast, root, undefined, !!sun);
  const shadow = contact(paving, root, cast.length, sun);
  const figures = cast.map((p) => motion(paving, p));
  const resident=cast.find(p=>p.resident==='cristian')!;
  const reaction=plazaReaction(root,ground,resident);
  const active:Person[]=[], falling:Person[]=[];
  const received=new Map<number,{time:number;hit:CrowdHit}>();
  const returning=new Uint8Array(cast.length);
  const companion=new Int16Array(cast.length).fill(-1);
  for(const person of cast){
    person.streetwear=!person.resident;
    const role=roles[person.id];
    if(role&&role.route.count===0)companion[person.id]=person.id+(role.slot?-1:1);
  }
  let notify:((hit:CrowdHit)=>void)|undefined,authority:((car:number)=>boolean)|undefined;
  let report:((carId:number)=>void)|undefined;
  const chain=chainReactions(ground,active,(p):boolean=>grasp.carries(p),launch,()=>crossing);
  const grasp=grip(ground,active,chain.fling,256,findWalker);
  function findWalker(id:number,h:Carry) {
    if(id>=streetStart+streetCapacity||hypot(h.x-viewer.x,h.z-viewer.z)>far+9)return;
    if(id<streetStart)return cast[id];
    // Streamed slot numbers can differ across desktop and phone. Bind once
    // by position and keep that binding through the subsequent throw.
    let nearest=Infinity, person:Person|undefined;
    for(const q of active){
      if(q.id<streetStart)continue;
      const d=hypot(q.body.x-h.x,q.body.z-h.z);
      if(d<nearest){nearest=d;person=q}
    }
    return person??cast[id];
  }
  function pose(p:Person){
    if(!p.stunned){
      streetHeight=p.body.y;
      figures[p.id].update(0,last*.001,0);
      if(p===resident&&p.hostile)reaction.pose(figures[p.id].rig);
    }
    return figures[p.id].rig;
  }
  function launch(p:Person,v:T.Vector3,at:T.Vector3,local=true,wall?:WallHit,contact?:CrowdContact){
    if(grasp.person===p)grasp.clear();
    if(local&&!contact)propel(v);
    v.clampLength(0,39.9);
    returning[p.id]=1;
    pose(p);
    figures[p.id].launch(v,at,wall,contact);
    const {x,y,z}=p.body;
    if(local&&notify)notify({id:256+p.id,x,y,z,yaw:atan2(sin(p.yaw),cos(p.yaw)),vx:v.x,vy:v.y,vz:v.z,dx:at.x-x,dy:at.y-y,dz:at.z-z});
    if(sound?.enabled&&at.distanceToSquared(viewer)<400)sound.emit('vault',at,.57,.86);
  }
  function carStrike(p:Person,v:T.Vector3,at:T.Vector3,speed:number,vehicleId?:number){
    if(grasp.carries(p))return;
    if(vehicleId!==undefined)report?.(vehicleId);
    sound?.voices?.react(p,speed?'impact':'escape');
    launch(p,v,at,true,speed>launchSpeed?crossing?.wall:undefined);
  }
  const interaction=hits(ground,active,pose,(p,velocity,point)=>{
    launch(p,velocity,point);
    if(p===resident)reaction.provoke();
  });
  function remoteHit(h:CrowdHit){
    if(disposed||!root.visible||!validHit(h)||h.id<256||hypot(h.x-viewer.x,h.z-viewer.z)>far+9)return false;
    const id=h.id-256;
    if(id>=streetStart+streetCapacity)return false;
    const previous=received.get(id);
    if(previous&&last-previous.time<450){
      const a=previous.hit;
      if(a.x===h.x&&a.y===h.y&&a.z===h.z&&a.vx===h.vx&&a.vy===h.vy&&a.vz===h.vz&&a.dx===h.dx&&a.dy===h.dy&&a.dz===h.dz)return false;
    }
    const p=grasp.mirrored(h.id)??findWalker(id,h);
    if(!p)return false;
    received.set(id,{time:last,hit:{...h}});
    if(!p.stunned||hypot(p.body.x-h.x,p.body.y-h.y,p.body.z-h.z)>.8){
      Object.assign(p.body,bodyAt(h.x,h.z,h.y));p.yaw=h.yaw;
      streetHeight=p.body.y;
      p.speed=p.look=p.talk=0;figures[p.id].reset();
    }
    cars.suppress(p,last*.001);
    launch(p,new T.Vector3(h.vx,h.vy,h.vz),new T.Vector3(h.x+h.dx,h.y+h.dy,h.z+h.dz),false);
    return true;
  }
  function reset(){
    reaction.reset();
    grasp.reset();chain.reset();cars.reset();centerX=centerZ=Infinity;
    returning.fill(0);received.clear();lateral.fill(0);
    for(const p of cast)if(p.stunned)figures[p.id].reset();
    active.length=0;seen.fill(0);tracked.fill(0);waited.fill(0);
  }
  const view = new T.Matrix4(),
    frustum = new T.Frustum(),
    sphere = new T.Sphere(new T.Vector3(), 1.19);
  const viewer = new T.Vector3();
  const far = mobile ? 57 : 86;
  const seen = new Float64Array(cast.length);
  // A neighbour just outside the image may still be taking a step.
  // Its last position is independent from the LOD's last drawn pose.
  const tracked = new Float64Array(cast.length);
  const lateral = new Float32Array(cast.length);
  const waited = new Float64Array(cast.length);
  const levels = new Int8Array(cast.length).fill(-1);
  function populate(now:number) {
    const data = valleyReady();
    if (!data || !ground.extension || hypot(viewer.x - centerX, viewer.z - centerZ) < 11) return;
    if(!visits.length){
      const doors=portals(data);
      visits=customers.map(id=>{
        const shop=doors.find(door=>door.id===id);
        return shop&&shoppingTrip(shop);
      });
    }
    centerX = viewer.x;
    centerZ = viewer.z;
    const streets = walksNear(data, ground, viewer, far);
    for (const [i,walker] of avenueWalkers.entries()) {
      const id = avenueStart+i;
      const index = streets.findIndex(p=>p.key===walker.key);
      if (index >= 0) avenueRoutes.set(id, streets.splice(index,1)[0]);
      else if (avenueRoutes.delete(id)) clothing.show(id,-1);
    }
    const space=walkingSpace();
    for(const p of avenueRoutes.values())space.claim(p);
    for(const {town,route,slot} of roles){
      const [x,z]=locations[town];
      if(!slot&&hypot(viewer.x-x,viewer.z-z)<far+119)route.protect(space);
    }
    // Trace the real trip from pavement to counter on a scratch body.
    // Shop entrances have priority even while their visitor is indoors.
    const probe={...cast[0],body:bodyAt()};
    for(const visit of visits){
      if(!visit||hypot(viewer.x-visit.shop.x,viewer.z-visit.shop.z)>far+64)continue;
      const steps=Math.ceil(visit.duration*visit.pace/.32);
      for(let j=0;j<=steps;j++){
        const {x,z}=probe.body;
        visit.at(j/steps*visit.duration-visit.offset,probe);
        if(j)space.reserve(x,z,probe.body.x,probe.body.z,.04);
      }
    }
    const nearby=new Set<string>();
    for(const [id,path] of routes){
      const {x,z}=cast[id].body;
      if(tracked[id]>0&&now>=tracked[id]&&now-tracked[id]<380&&hypot(viewer.x-x,viewer.z-z)<29)
        nearby.add(path.key);
    }
    const chosen = streetMeetings(streets, viewer, capacity-avenueRoutes.size, routes, space, nearby);
    const keep = new Set(chosen.map(p => p.key));
    for (const [id, route] of routes) {
      if (keep.delete(route.key)||cast[id].stunned||grasp.carries(cast[id])) continue;
      routes.delete(id);
      clothing.show(id, -1);
      levels[id] = -1;
      tracked[id] = seen[id] = lateral[id] = waited[id] = returning[id] = 0;
    }
    let slot = streetStart;
    for (const path of chosen) {
      if (!keep.delete(path.key)) continue;
      while (routes.has(slot)) slot++;
      if(slot<cast.length)routes.set(slot++, path);
    }
    // Streamed neighbours need not occupy adjacent slots. Establish the
    // partner once per refresh so each can look at the other's eye level.
    companion.fill(-1,streetStart);
    for(const [id,p] of routes){
      if(!p.meeting||!p.key.endsWith('/meet'))continue;
      const key=p.key.slice(0,-4)+'reply';
      for(const [other,q] of routes)if(q.key===key){
        companion[id]=other;companion[other]=id;break;
      }
    }
  }
  let lastPortrait = -1;
  let last = 0,
    disposed = false;
  function update(epochMs: number, camera: T.Camera, peers:readonly Player[]=[],target?:Body|null,wet=0,night=0) {
    if (disposed || !Number.isFinite(epochMs)) return;
    reaction.hide();
    camera.updateMatrixWorld();
    viewer.setFromMatrixPosition(camera.matrixWorld);
    root.visible = viewer.x > 350 && viewer.y >= -.72 && !!ground.extension;
    if (!root.visible) {active.length=0;grasp.reset();reaction.reset();return;}
    populate(epochMs);
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(view);
    // Choose a single close-up by angular size, including camera zoom.
    const portraitReach=(mobile?3.1:4.7)*camera.projectionMatrix.elements[5]/1.28;
    let portrait=-1,nearest=Infinity;
    for(const p of cast)if(p.resident){
      sphere.center.set(p.body.x,p.body.y+1.5+(ground.extension?.relativeRise?.(p.body.x,p.body.z)??0),p.body.z);
      const gap=sphere.center.distanceTo(viewer)/p.scale;
      if(gap<nearest&&gap<portraitReach*(lastPortrait===p.id?1.19:1)&&frustum.intersectsSphere(sphere)){
        nearest=gap;
        portrait=p.id;
      }
    }
    lastPortrait=portrait;
    const dt = min(0.12, max(0.001, (epochMs - last) * 0.001));
    const seconds = epochMs * 0.001;
    last = epochMs;
    cars.sample(dt,crossing?.ambient);
    grasp.update(camera,dt);
    grasp.mirror(peers,dt);
    cars.collide(dt,seconds,active,carStrike,authority);
    chain.begin(dt);
    active.length=falling.length=0;
    // Float32 shadow cache times need a small local epoch, not Unix time.
    shadow.begin(dt, seconds % 4096);
    bags.begin();
    for (const person of cast) {
      const { id, body } = person;
      const path = id < shopperStart ? avenueRoutes.get(id) : routes.get(id);
      const px = body.x, pz = body.z, py=body.y;
      const role = roles[id];
      const visit=visits[id-shopperStart];
      let purchase:string|undefined;
      if(person.stunned||grasp.carries(person)){
        if(person===resident&&grasp.carries(person))reaction.reset();
        const fig=figures[id];
        const d=hypot(body.x-viewer.x,body.z-viewer.z);
        streetHeight=person.stunned?undefined:body.y;
        const level:Detail=d<14?0:d<29?1:2;
        fig.update(dt,seconds,level);
        if(person.stunned)falling.push(person);
        active.push(person);
        if(d<=far){
          clothing.pose(person,fig.rig,seconds,wet>0&&sheltered(ground,body.x,body.y,body.z));
          clothing.show(id,level,portrait===id);
          shadow.draw(person,fig.rig,d);
          if(sound?.enabled&&fig.thump>1&&d<21)sound.emit('vault',new T.Vector3(body.x,body.y,body.z),.33,.68);
        }else clothing.show(id,-1);
        levels[id]=level;tracked[id]=seen[id]=0;
        continue;
      }
      const chasing=person===resident&&reaction.update(dt,target,cars.cars);
      if(chasing){
        lateral[id]=0;
      } else if (path) {
        stroll(path, seconds - waited[id], person);
        const deck=Math.abs(path.dz)>.65?molinoLevel(body.x,body.z):undefined;
        const level=ground.extension?.paving?.(body.x,body.z)??0;
        body.y=deck??(path.key.startsWith('market/') && level>0 ? level : max(body.y,level));
      } else if(visit){
        const {shop}=visit;
        if(Math.abs(viewer.x-shop.x)>far+11||Math.abs(viewer.z-shop.z)>far+11){
          clothing.show(id,-1);continue;
        }
        purchase=visit.at(seconds-waited[id],person);
      } else {
        if (!role) { clothing.show(id,-1); continue; }
        const [cx, cz] = locations[role.town];
        if (Math.abs(viewer.x - cx) > far + 63 || Math.abs(viewer.z - cz) > far + 72) {
          clothing.show(id, -1);
          continue;
        }
        role.route.at(seconds - waited[id], person, role.slot);
        if(!role.route.count)person.speed=0;
        body.y = localFloor(body.x, body.z);
      }
      if(returning[id]&&!chasing){
        // The fall solver ends at the landing point. Rejoin the normal walk
        // on foot while visible, steering round kerbs, vehicles and walls.
        // Keep shop purchases paused until the customer reaches the counter.
        const tx=body.x-px,tz=body.z-pz,gap=hypot(tx,tz);
        if(gap<.15||hypot(px-viewer.x,pz-viewer.z)>far+2){
          returning[id]=0;
        }else{
          if(visit){waited[id]+=dt;purchase=undefined;}
          const pace=min(2.42,gap/dt),heading=atan2(-tx,-tz);
          const side=id%2?1:-1;
          person.speed=person.talk=person.look=0;
          lateral[id]=0;
          for(const angle of detours){
            const yaw=heading+side*angle;
            body.x=px-pace*dt*sin(yaw);body.z=pz-pace*dt*cos(yaw);
            body.y=ground.footHeight(body.x,body.z,py);
            if(Math.abs(body.y-py)>.29||!ground.safe(body)||inTraffic(body,cars.cars))continue;
            person.speed=pace;person.yaw=yaw;
            break;
          }
          if(!person.speed){body.x=px;body.z=pz;body.y=py;}
        }
      }
      const dx = body.x - viewer.x,
        dz = body.z - viewer.z;
      const d = hypot(dx, dz);
      if (d > far) {
        clothing.show(id, -1);
        continue;
      }
      person.bag=!!(purchase||path?.bag);
      const partner=cast[companion[id]];
      person.lookUp=partner&&!partner.stunned?
        atan2(1.58*(partner.scale-person.scale),path?1.47:1.2):0;
      const side = dx * cos(person.yaw) - dz * sin(person.yaw);
      const near = d < 2.8 && Math.abs(viewer.y-body.y) < 2.51;
      const away = near
        ? (Math.abs(side) < 0.16 ? (lateral[id] < 0 ? -1 : 1) : Math.sign(side)) *
          max(0, min(path ? .54 : visit ? .333 : role.allowance, 0.85 - Math.abs(side))) *
          (1 - T.MathUtils.smoothstep(d, 0.66, 2.38))
        : 0;
      const predicted = returning[id]?0:avoidCars(body, cars.cars, person.yaw, person.speed);
      const dodge=visit?T.MathUtils.clamp(predicted,-.326,.326):predicted;
      const lastSide=lateral[id];
      if(!returning[id]){
        // A person giving the player room takes a short step. Only a
        // vehicle merits a sudden jump clear of the normal walking pace.
        const change=((dodge || away)-lastSide)*(1-Math.exp(-dt*(dodge?13:7.6)));
        lateral[id]+=dodge?change:T.MathUtils.clamp(change,-1.03*dt,1.03*dt);
      }
      const x = body.x, z = body.z;
      const recent = tracked[id]>0&&epochMs-tracked[id]<220&&epochMs>tracked[id];
      tracked[id]=epochMs;
      if (Math.abs(lateral[id]) > .001) {
        // Sweep from the last valid position. A thin fence cannot be jumped
        // by a full-width sidestep on a slow frame.
        const tx = x + cos(person.yaw) * lateral[id], tz = z - sin(person.yaw) * lateral[id];
        const x0 = recent ? px : x, z0 = recent ? pz : z;
        const steps = max(1, Math.ceil(hypot(tx - x0, tz - z0) / .23));
        for (let k = 1; k <= steps; k++) {
          body.x = x0 + (tx - x0) * k / steps;
          body.z = z0 + (tz - z0) * k / steps;
          // A passer-by yielding to traffic must not duck through an
          // open front door. Customers keep their own indoor routes.
          if (ground.safe(body) && !(path?.frontage && indoors(path.frontage,body.x,body.z,.32))) continue;
          // Stop at the last free point on the sweep. Returning directly
          // to the centreline would slide the soles across a whole kerb.
          body.x = x0 + (tx - x0)*(k-1)/steps;
          body.z = z0 + (tz - z0)*(k-1)/steps;
          lateral[id]=(body.x-x)*cos(person.yaw)-(body.z-z)*sin(person.yaw);
          if(recent&&k===1){waited[id]+=dt;person.speed=0}
          break;
        }
      }
      // When both sides of a narrow pavement are blocked, wait for the car.
      // Holding the walk clock here avoids a jump through the other side.
      let clear=ground.safe(body);
      let free=clear&&!(visit&&inTraffic(body,cars.cars));
      if (recent && !free) {
        body.x = px;
        body.z = pz;
        body.y = py;
        person.speed = 0;
        waited[id] += dt;
        clear=ground.safe(body);
        free=clear&&!(visit&&inTraffic(body,cars.cars));
      }
      if(recent&&!chasing&&!returning[id]&&(Math.abs(lastSide)>.001||Math.abs(lateral[id])>.001)){
        person.speed=min(3.2,hypot(body.x-px,body.z-pz)/dt);
      }
      if (near&&!chasing) {
        const forward = dx * sin(person.yaw) + dz * cos(person.yaw);
        if (forward > -.4) {
          // A conversation holds attention. Only one partner at a time
          // glances away briefly when someone passes by.
          const interest=partner ? .16+.69*max(0,-(person.conversation??0))**2 : 1;
          person.look+=T.MathUtils.clamp(atan2(side,forward),-.82,.82)*interest;
          const up=T.MathUtils.clamp(atan2(viewer.y-body.y-1.58*person.scale,max(.61,d)),-.27,.28);
          person.lookUp+=(up-person.lookUp)*interest;
          if (path && !path.meeting && id % 4 === 1) person.talk = .31 * (1 + sin(seconds * 3.7));
        }
      } else if (dodge) person.look -= Math.sign(dodge) * .54;
      if(d<37&&clear)active.push(person);
      sphere.center.set(body.x, body.y + 0.96 + (ground.extension?.relativeRise?.(body.x,body.z)??0), body.z);
      if (
        (near && hypot(body.x - viewer.x, body.z - viewer.z) < 0.24) ||
        !frustum.intersectsSphere(sphere) || !free
      ) {
        clothing.show(id, -1);
        continue;
      }
      const close = (mobile ? 7 : 11) + (levels[id] === 0 ? 1.66 : 0);
      const mid = (mobile ? 19 : 31) + (levels[id] === 1 ? 2.54 : 0);
      const range = sphere.center.distanceTo(viewer);
      const level: Detail = range < close || portrait===id ? 0 : range < mid ? 1 : 2;
      const age = (epochMs - seen[id]) * 0.001;
      const figure = figures[id];
      streetHeight = visit||returning[id]||path?body.y:undefined;
      if (age > 0.38 || age < 0) figure.reset();
      if (chasing || level !== levels[id] || level < 2 || age > 0.055 || age < 0) {
        figure.update(age > 0.38 || age <= 0 ? dt : age, seconds, level);
        if(chasing)reaction.pose(figure.rig);
        levels[id] = level;
        seen[id] = epochMs;
        clothing.pose(person, figure.rig, seconds,wet>0&&sheltered(ground,body.x,body.y,body.z));
      }
      clothing.show(id, level, portrait===id);
      if ((purchase||path?.bag) && d < 36) bags.draw(person, figure.rig, seconds,purchase);
      shadow.draw(person, figure.rig, d);
    }
    separate(falling,figures,dt);
    chain.flush();
    shadow.end();
    bags.end();
    clothing.update(wet,night);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    grasp.reset();active.length=falling.length=0;received.clear();
    notify=authority=report=undefined;
    root.removeFromParent();
    clothing.dispose();
    bags.dispose();
    shadow.dispose();
    reaction.dispose();
  }
  return { update, people:active, dispose, grasp, reset, remoteHit, onThrown:chain.onThrown, ...interaction,
   onBat:reaction.onBat,onStrike:reaction.onStrike,unmask:reaction.provoke,stopPursuit:reaction.reset,
   road(service:Crossings){crossing=service;},
   onHit(fn:typeof notify,owns:typeof authority,onCrash?:typeof report){notify=fn;authority=owns;report=onCrash;}
  };
}
