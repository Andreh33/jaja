import type { Person } from '../paseantes/rig';

type Walker = { resident: NonNullable<Person['resident']>; scale: number };

// Use an existing walker on each main square's outer loop.
export const plazaWalkers: readonly Walker[] = [
  {resident:'cristian',scale:1.02}, // Montijo
  {resident:'luis',scale:1.029}, // Puebla de la Calzada
];

// Keys refer to one side of a source lane. Use the same pavement clipping,
// pauses and turns as the rest of the pedestrians, with permanent identities
// even when a different set of streets gets streamed in on mobile.
export const avenueWalkers: readonly (Walker & {key:string})[] = [
  {resident:'ivan',scale:1.03,key:'317587/-10962/316709/-8029/-1'}, // Colón
  {resident:'andres',scale:1.02,key:'237318/127172/234426/127447/1'}, // Carmen Amigo
];
