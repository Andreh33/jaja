import { valleyReady } from '../vega/data';
import { sample, scheduledRoutes, schedules, type Arrival, type Circuit, type Trip } from '../vega/rush-routes';

type Origin = {x:number; z:number; yaw?:number};
export type Streets = ReadonlyMap<number, readonly Trip[]>;

export function streets() {
  const valley = valleyReady();
  return valley && (scheduledRoutes(valley) ?? schedules(valley));
}

// Use the very same right-hand lanes and rounded junctions as the town NPCs.
// Prefer a long loop moving away from the work vehicle, ahead of its nose.
export function escapeRoute(origin:Origin, grid:Streets) {
  const tracks = new Set<Circuit>();
  const x = origin.x + 42*Math.sin(origin.yaw ?? 0);
  const z = origin.z + 42*Math.cos(origin.yaw ?? 0);
  let best = Infinity, route: Trip | undefined;
  for (const trips of grid.values()) for (const {track} of trips) {
    if (tracks.has(track)) continue;
    tracks.add(track);
    for (const p of track.line) {
      const dx = p.x-origin.x, dz = p.z-origin.z;
      const d = Math.hypot(dx,dz);
      if (d<23) continue;
      const facing = (dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/d;
      const score = (origin.yaw===undefined ? Math.abs(d-43) : Math.hypot(x-p.x,z-p.z)) +
        20*(1-facing) + (track.main ? 0 : 11) + Math.max(0,420-track.length)*.06;
      if (score>=best) continue;
      best=score;
      route={id:-90,track,phase:p.time,bus:false};
    }
  }
  return route;
}

// Advance roughly constant metres along the sampled walking route, including
// corners where the normal car schedule slows to a crawl.
export function advance(trip:Trip, t:number, metres:number, out:Arrival) {
  let left = metres;
  while (left>1e-6) {
    const step = Math.min(left,.48);
    t += step/Math.max(.4,sample(trip,t,out).speed);
    left -= step;
  }
  sample(trip,t,out);
  return t;
}
