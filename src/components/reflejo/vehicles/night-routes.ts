import type { Place } from '../city';

type Point = { x:number; z:number };
type Station = [number, number];
export type NightRoute = {
  name: string;
  start: Place;
  path: Point[];
  gates: number[];
  singleFile?: { from:number; to:number }[];
};

function arrival(id:string, name:string, zone:string, hint:string, a:Point, b:Point): Place {
  return { id, name, zone, hint, x:a.x, z:a.z,
    // Places look down -Z. Vehicles add PI and present their +Z nose.
    yaw: Math.atan2(a.x-b.x,a.z-b.z) };
}

// These stations belong to the drivable graph in valle.json. Keep pairs of
// carriageways separate through the islands. Round only inside each corner,
// well short of the adjoining bends, so the rival never cuts a whole block.
function raceLine(stations: Station[]): Point[] {
  const path: Point[] = [];
  const append = (x:number,z:number) => path.push({x,z});
  append(...stations[0]);
  for (let i=1;i<stations.length-1;i++) {
    const [x,z] = stations[i], [a,b] = stations[i-1], [c,d] = stations[i+1];
    const l=Math.hypot(x-a,z-b), r=Math.hypot(c-x,d-z);
    const ux=(a-x)/l, uz=(b-z)/l, vx=(c-x)/r, vz=(d-z)/r;
    const turn=Math.acos(Math.max(-1,Math.min(1,-ux*vx-uz*vz)));
    if (turn<.067) { append(x,z); continue; }
    const bend=Math.min(5.4,l*.44,r*.44), steps=Math.ceil(2+turn*6);
    for(let j=0;j<=steps;j++) {
      const t=j/steps, u=(1-t)**2*bend, v=t*t*bend;
      append(x+u*ux+v*vx,z+u*uz+v*vz);
    }
  }
  append(...stations[stations.length-1]);
  return path;
}

// Gates are distances along the racing line, not a prescribed turn list.
// Players may choose their own streets between the selected controls.
function controls(path:Point[], distances:number[]) {
  let total=0;
  const gates:number[]=[];
  for(let i=1;i<path.length-1;i++){
    const a=path[i-1], b=path[i];
    total+=Math.hypot(a.x-b.x,a.z-b.z);
    if(gates.length<distances.length && total>=distances[gates.length]) gates.push(i);
  }
  gates.push(path.length-1);
  return gates;
}

// Colón northbound, Concepción Arenal, Júcar and Mártires. Finish in the
// carriageway opposite the local Autos RS entrance on Ronda del Valle, 70.
const colon=raceLine([
  [3135.12,36.78], [3137.23,26.22], [3141.69,4.12], [3145.46,-11.09], [3151.67,-32.35],
  [3155.04,-42.99], [3163.79,-70.1], [3167.09,-80.29], [3175.87,-109.62], [3182.05,-125.22],
  [3191.08,-151.94], [3200.1,-178.67], [3201.95,-184.16], [3210.7,-204.99], [3219.44,-225.82],
  [3223.99,-234.38], [3241.7,-267.16], [3257.25,-293.22], [3266.5,-314.34], [3278.38,-351.42],
  [3248.96,-360.2], [3219.55,-368.99], [3190.13,-377.77], [3164.64,-383.76], [3139.14,-389.76],
  [3125.86,-409.74], [3112.58,-429.72], [3094.97,-458.1], [3077.37,-486.48], [3059.76,-514.86],
  [3056.52,-519.55], [3036.98,-551.25], [3017.43,-582.95], [2997.89,-614.65], [2995.27,-618.8],
  [2986.62,-637.68], [3000.85,-654.16], [3027.38,-681.84], [3046.8,-702.05],
]);

// Calle Lobón to Avenida de la Encina via the EX-209, Avenida de la Puebla
// and Cabrilla. Travel anticlockwise around Europa, Salud and Mujer.
const encina=raceLine([
  [4281.38,-221.55], [4276.71,-192.04], [4272.05,-162.52], [4266.14,-129.77], [4260.23,-97.01],
  [4254.32,-64.26], [4248.41,-31.5], [4242.65,0.41], [4236.89,32.33], [4231.13,64.24],
  [4225.08,98.06], [4217.88,137.89], [4210.68,177.73], [4207.19,197.04], [4200.15,196.56],
  [4186.24,195.7], [4152.56,193.47], [4118.88,191.25], [4085.2,189.02], [4051.52,186.8],
  [4017.84,184.57], [3994.54,183.07], [3971.24,181.57], [3931.57,178.08], [3891.9,174.6],
  [3852.24,171.11], [3812.57,167.62], [3789.36,159.23], [3785.26,151.9], [3779.57,146.94],
  [3773.19,144.88], [3769.97,144.74], [3762.16,148.17], [3755.59,152.34], [3752.42,157.42],
  [3733.11,162.15], [3694.67,160.23], [3656.23,158.31], [3617.79,156.39], [3580.27,153.31],
  [3542.75,150.22], [3505.22,147.14], [3467.7,144.05], [3430.18,140.97], [3420.71,140.22],
  [3389.93,137.99], [3359.14,135.75], [3328.36,133.52], [3291.18,130.66], [3254.01,127.8],
  [3216.84,124.94], [3179.66,122.08], [3155.88,115.37], [3136.3,106.99], [3132.64,103.09],
  [3123.8,100.21], [3116.13,102.19], [3111.22,106.76], [3108.59,115.71], [3111.68,124.52],
  [3113.21,146.64], [3114.74,168.75], [3107.23,203.27], [3104.81,220.32], [3101.02,246.63],
  [3097.24,272.94], [3096.48,276.96], [3091.27,303.53], [3085.29,330.57], [3084.97,331.68],
  [3082.34,340.53], [3073.83,360.3], [3070.13,370.43], [3067.33,383.9], [3064.17,392.42],
  [3057.84,409.58], [3054.92,417.43], [3042.4,449.86], [3035.49,467.59], [3020.86,495.73],
  [3016.57,500.84], [3016.4,507.62], [3018.61,512.67], [3022.52,516.02], [3027.08,517.78],
  [3028.47,517.75], [3035.03,516.36], [3038.82,512.15], [3044.66,509.66], [3051.71,507.04],
  [3062.38,503.54], [3094.15,500.3], [3125.91,497.07], [3157.68,493.83], [3179.59,492.04],
  [3213.97,489.14], [3248.35,486.25], [3282.73,483.35],
]);

export const nightRoutes:NightRoute[]=[
  {
    name:'Colón de noche',
    start:arrival('vega-carrera-colon','Colón de noche','Montijo','Avenida Colón · Meta en Autos RS',colon[0],colon[1]),
    path:colon,
    gates:controls(colon,[185,435,665]),
  },
  {
    name:'De Montijo a Puebla',
    start:arrival('vega-carrera-encina','De Montijo a Puebla','Montijo','Calle Lobón · Meta en la avenida de la Encina',encina[0],encina[1]),
    path:encina,
    gates:controls(encina,[255,565,936,1240,1648,1855]),
    // Merge before the 3.90 m split lanes. Distances in game metres.
    singleFile:[{from:790,to:950},{from:1435,to:1620},{from:1870,to:2035}],
  },
];

// Both starts lie on a straight inside the industrial estate. Each disc
// contains a full block with four open corners, including the return leg.
export const driftZones:{name:string;start:Place;radius:number}[]=[
  {
    name:'Polígono de Montijo', radius:135,
    start:arrival('vega-derrape-herradores','Polígono de Montijo','Montijo','Derrapes · Calle Herradores',
      {x:4628.76,z:-863},{x:4625.6,z:-845.02}),
  },
  {
    name:'Polígono de Puebla', radius:155,
    start:arrival('vega-derrape-guadiana','Polígono de Puebla','Puebla de la Calzada','Derrapes · Zona industrial',
      {x:2494.105,z:1551.71},{x:2477.46,z:1552.95}),
  },
];
