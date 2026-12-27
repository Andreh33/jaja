import type { Place } from '../city';

export type Point = { x: number; z: number };
export type Heading = Point & { yaw: number };
export const plots = [
  { name: 'La Huerta', zone: 'Puebla de la Calzada', price: 22000,
    description: 'Un camino de tierra entre acequias. Cuatro bancales junto a la cocina.',
    centers: [[3470,1890],[3470,1800],[3590,1850],[3230,1890],[3590,1750]] },
  { name: 'El Alto', zone: 'Montijo', price: 26500,
    description: 'A los pies de las lomas. Mirador de madera y un camino de subida.',
    centers: [[3850,-2010],[3740,-1920],[3820,-1830],[3990,-1920],[3850,-1740]] },
  { name: 'La Ribera', zone: 'Barbaño', price: 30000,
    description: 'Porche a la sombra de los álamos. Un sendero para pasear junto al agua.',
    centers: [[5950,3870],[5950,3960],[5960,3700],[5920,4050],[6070,3950]] },
] as const;

// 90 x 60 m plots. The five positions in each area keep two owners who
// bought the same property from occupying the same ground in a room.
export function center(plot: number, seat: number): Point {
  const [x,z] = plots[plot].centers[seat];
  return {x,z};
}
export function at(p: Point, x: number, z: number, yaw = 0): Heading {
  return { x: p.x + x, z: p.z + z, yaw };
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const houseOrigin = (p:Point) => at(p, 3, -18);
export const stable = (p: Point, stall: number) => at(p, -26 + stall * 5, -12, Math.PI);
export const vegetable = (p: Point, bed: number) => at(p, 28 + (bed % 2)*6, -12 + Math.floor(bed / 2)*7);
export const store = (p: Point) => at(p, 29, 4);
export const poolSite = (p:Point) => at(p,31,21);
export const campSite = (p:Point) => at(p,1,9.5);
export const poolGate = (p:Point) => at(p,23.7,21,-Math.PI/2);
export const campGate = (p:Point) => at(p,1,13.3);
export const arena = (breed:number) => at(orea, breed ? 2 : -2, -3, Math.PI);

export function address(plot:number, seat:number, name = plots[plot].name as string): Place {
  return { id:'vega-finca-'+plot+'-'+seat, name, zone: plots[plot].zone,
    ...at(center(plot,seat), 0, 15, .16), hint:'Casa, garaje, dos boxes y huerto' };
}

export function boxDoor(plot:number,seat:number,stall:number):Place {
  const p=center(plot,seat);
  // Halfway along the horse's 10 m route so it stays within reach.
  return {...address(plot,seat),...stable(p,stall),z:p.z-7,yaw:0};
}

export function gardenDoor(plot:number,seat:number):Place {
  return {...address(plot,seat),...at(center(plot,seat),30.98,-9.83)};
}
export const orea: Place = { id:'finca-orea', name:'Granja Orea · Monturas', zone:'Mirador',
  x:-92,z:-45.5,yaw:0,hint:'Prueba a Bruma o a Canelo en el picadero.' };
export const fruit: Place = { id:'vega-finca-fruta', name:'Frutería · Ronda del Valle', zone:'Montijo',
  x:3242.82,z:-956.45,yaw:1.044,hint:'Vende cajas de cuatro o seis hortalizas.' };
export const hardware: Place = { id:'vega-finca-herrajes', name:'González del Viejo · Colón, 24', zone:'Montijo',
  x:3180.99,z:-125.63,yaw:1.24857,hint:'Recoge los herrajes de la cubierta.' };
export const panels: Place = { id:'vega-finca-paneles', name:'Panelex · Carmen Amigo, 62', zone:'Puebla de la Calzada',
  x:2506.87,z:1234.34,yaw:.08889,hint:'Recoge los paneles para la cubierta.' };
