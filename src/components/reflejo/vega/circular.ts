import type { Circuit, Trip } from './rush-routes';

// A playable interpretation, not a reconstruction of municipal service.
// Colón to Concepción Arenal, Júcar, Mártires and Ronda del Valle. The
// loop turns at El Molino and returns via the Centro de Salud roundabout.
// Coordinates are road centres except for the low-speed turning lanes.
type Point = [number,number];
const north: Point[] = [
  [3126.36,78.60],[3130.38,59.61],[3133.01,47.33],[3135.12,36.78],[3137.23,26.22],
  [3141.69,4.12],[3145.46,-11.09],[3151.67,-32.35],[3155.04,-42.99],[3163.79,-70.1],
  [3167.09,-80.29],[3175.87,-109.62],[3182.05,-125.22],[3191.08,-151.94],[3200.1,-178.67],
  [3201.95,-184.16],[3210.7,-204.99],[3219.44,-225.82],[3223.99,-234.38],[3241.7,-267.16],
  [3257.25,-293.22],[3266.50,-314.34],[3272.08,-331.76],[3278.38,-351.42],
  [3248.96,-360.20],[3219.55,-368.99],[3190.13,-377.77],[3164.64,-383.76],[3139.92,-389.62],
  [3125.86,-409.74],[3112.58,-429.72],[3094.97,-458.1],[3077.37,-486.48],[3059.76,-514.86],
  [3056.52,-519.55],[3036.98,-551.25],[3017.43,-582.95],[2997.89,-614.65],[2995.27,-618.8],
  [2986.62,-637.68],[3000.85,-654.16],[3027.38,-681.84],[3050.86,-706.28],[3074.35,-730.71],
  [3087.95,-744.95],[3106.24,-769.19],[3128.38,-798.54],[3142.22,-816.95],[3156.05,-835.36],
  [3169.64,-853.42],[3183.23,-871.49],[3191.53,-882.6],[3213.75,-912.05],[3227.17,-929.84],
  [3243.28,-951.25],[3263.24,-977.76],[3268.18,-984.45],[3273.5,-990.25],[3279.34,-995.62],
  [3288.79,-1002.64],[3295.63,-1006.6],[3302.74,-1010.01],[3327.33,-1018.87],
  [3346.59,-1025.7],[3369.89,-1033.97],[3353.75,-1063.92],[3337.60,-1093.88],
  [3321.46,-1123.84],[3305.32,-1153.79],[3289.06,-1185.02],[3275.40,-1211.43],[3261.74,-1237.84],
];
const station:Point[]=[
  [3291.48,-1248.67],[3321.22,-1259.50],[3334.88,-1264.71],
  [3340.33,-1267.55],[3342.16,-1270.15],[3341.31,-1273.48],[3337.16,-1275.99],
  [3330.55,-1277.51],[3310.8,-1280.10],[3298.07,-1281.77],[3268.25,-1285.71],[3238.43,-1289.65],
  [3250.77,-1262.49],[3261.74,-1237.84],
];
const roundabout:Point[]=[
  [3116.13,102.19],[3111.22,106.76],[3108.59,115.71],[3111.68,124.52],
  [3118.05,129.35],[3124.68,130.40],[3131.05,128.46],[3135.21,125.01],
  [3138.72,116.48],[3136.30,106.99],[3132.64,103.09],
];
// The front axle opens up on these turns so the overhang clears the
// railings on the inside. The southbound lane keeps its surveyed centre.
const outbound=north.map(([x,z]):Point=>x===2986.62?[2985.87,-638.12]:x===3369.89?[3369.36,-1034.69]:[x,z]);
export const circularWay=outbound.concat(station,north.slice(0,-1).reverse(),roundabout);
export const circularCalls=[
  {id:'salud',x:3136.6,z:37.1},
  {id:'arenal',x:3273.38,z:-331.33},
  {id:'molino',x:3310.8,z:-1280.1},
] as const;
export type BusCall = {id:typeof circularCalls[number]['id'];time:number;x:number;z:number;yaw:number};
export const dwellSeconds = 10;

// Nominal service time, including local delay if a vehicle had to yield.
export function circularState(trip:Trip,seconds:number) {
  const {calls,period}=trip.track;
  if(!calls || !trip.bus) return;
  const t=((seconds+trip.phase)%period+period)%period;
  const lap=Math.floor((seconds+trip.phase)/period);
  let nearest: BusCall | undefined;
  let age=Infinity;
  for(const stop of calls) {
    const dt=t-stop.time;
    if(Math.abs(dt)<Math.abs(age)){nearest=stop;age=dt}
  }
  if(!nearest) return;
  const door=Math.min(1,Math.max(0,Math.min(age-.3,dwellSeconds-age-.45)/.83));
  return {stop:nearest,age,lap,door:door*door*(3-2*door),t};
}

// Reserve one interval per call. Running times are computed with zero
// velocity at the kerb so interpolating a departure never skips a leaf.
export function dwell(track:Circuit, stops:Map<Circuit['line'][number],BusCall['id']>) {
  track.calls=[];
  let delay=0;
  for(let i=0;i<track.line.length;i++){
    const p=track.line[i];
    p.time+=delay;
    const id=stops.get(p);
    if(!id)continue;
    track.calls.push({id,x:p.x,z:p.z,time:p.time,yaw:p.yaw});
    track.line.splice(++i,0,{...p,time:p.time+dwellSeconds});
    delay+=dwellSeconds;
  }
  track.period+=delay;
}
