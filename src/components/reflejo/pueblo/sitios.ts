import type {Place} from '../city';

const {cos,sin,atan2,hypot}=Math;
export type XZ={x:number;z:number};
export const gap=(a:XZ,b:XZ)=>hypot(a.x-b.x,a.z-b.z);
export type Role='pregunton'|'abuela'|'viajera'|'fiestero'|'pescadera'|'carnicero';
export type Persona=XZ&{y:number;yaw:number;role:Role;host?:string};
export type Rank=Persona&{role:'viajera'|'fiestero';zone:string;stand:Place;destinations:Place[]};
function waypoint(key:string,name:string,x:number,z:number,yaw:number,zone:string,hint:string,y=0):Place{
 return {id:'vega-pueblo-'+key,name,zone,hint,x,z,yaw,y};
}
const puebla='Puebla de la Calzada',montijo='Montijo';
// Taxi destinations sit on the survey centreline, never on a station platform.
const halt=waypoint('molino','Montijo-El Molino',3305.25,-1280.85,1.44,montijo,'Calle Confederación');
const station=waypoint('estacion','Estación de Montijo',5017.13,-1277.99,-2.9,montijo,'Carretera Estación',.142);
const home=waypoint('plaza','Plaza de España',2744.63,882.82,-3.11,puebla,'Junto a la parada');
const casino=waypoint('casino','El Casino',2744.09,866.4,0,puebla,'Plaza de España');
const club=waypoint('sala','Discoteca',3286.38,-375.9,-.31,montijo,'Concepción Arenal');
const post=waypoint('correos','Correos de Puebla',2606.1,1012.5,-1.674,puebla,'Al lado de la oficina');
const square=waypoint('concejo','Plaza de España',3454.47,-685.87,1.98,montijo,'Calle Concejo');
const cab='Acércate con un turismo y detente para recoger a la clienta';
export const ranks:Rank[]=[
 {role:'viajera',x:2739.92,y:.029,z:884.91,yaw:1.55,zone:puebla,destinations:[post,club,halt],
  stand:waypoint('taxi-puebla','Taxi · Puebla',2741.84,884.78,1.61,puebla,cab,.024)},
 {role:'viajera',x:3453.75,y:.072,z:-682.94,yaw:3.13,zone:montijo,destinations:[halt,station,home],
  stand:waypoint('taxi-montijo','Taxi · Montijo',3454.63,-684.57,3.09,montijo,cab,.07)},
 {role:'fiestero',x:3283.15,y:.075,z:-378.57,yaw:1.42,zone:montijo,destinations:[square,casino,post],
  stand:waypoint('taxi-sala','El último de la discoteca',3284.98,-378.45,1.46,montijo,'Concepción Arenal · Para con tu coche al lado del noctámbulo',.077)},
 {role:'viajera',x:3305.68,y:.114,z:-1283.99,yaw:-.21,zone:montijo,destinations:[station,square,club],
  stand:waypoint('taxi-molino','Taxi · El Molino',3305.52,-1282.08,-.13,montijo,cab,.06)},
];
export const elders:Persona[]=[
 {role:'pregunton',x:2731.45,y:.626,z:879.57,yaw:-2.75},
 {role:'pregunton',x:3478.31,y:.072,z:-683.9,yaw:-3.02},
];
// Match the exact pivots of the two applied facades in carrasco.ts. The
// named groups are masked when their walls break. Theatre and plaza balconies
// are permanent architecture in puebla.ts and montijo.ts.
function balcon(x:number,y:number,z:number,yaw:number,u:number,v:number,host?:string):Persona{
 return {role:'abuela',x:x+cos(yaw)*u+sin(yaw)*v,y,z:z-sin(yaw)*u+cos(yaw)*v,yaw,host};
}
const east=atan2(-20.15,1.72),bay=(hypot(20.15,1.72)-1.024)/6;
const theatre=atan2(1.57,-13.959);
export const balconies:Persona[]=[
 balcon(2722.25-16.5235,4.217,876.75+27.873,theatre,-4.63,.526),
 balcon(2722.25-16.5235,4.217,876.75+27.873,theatre,5.742,.526),
 balcon(3469.19+31.43,3.652,-675.32-17.595,east,bay*1.5,.397),
 balcon(3469.19+31.43,3.652,-675.32-17.595,east,-bay*.5,.397),
 balcon(3494.495,3.565,-872.13,1.96272749,3.211,.29,'Linderos · Bravo Murillo · casa de balcones'),
 balcon(2956.045,3.566,750.075,1.6583989695,-1.714,.33,'Linderos · Vasco Núñez de Balboa · balcones'),
];
export const rincones:Place[]=[
 ...ranks.map(r=>r.stand),
 waypoint('familia','¿Tú de quién eres?',2731.29,876.59,3.087,puebla,'Charla con el vecino de la fuente',.626),
 waypoint('abuelas','Las vecinas del teatro',2710.31,897.33,Math.PI,puebla,'Mira al balcón, que ya te han visto'),
];
