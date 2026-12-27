import type {Place} from '../city';
import {at} from './land';

// Fictional public recreation area beside the rural road south of Puebla.
// Both entrances remain public, independent of home ownership or room seat.
export const recreationArea={x:3090,z:1770};
export const municipal:Place={
  id:'vega-piscina-municipal',name:'Piscina municipal',zone:'Puebla de la Calzada',
  ...at(recreationArea,-4.5,0,-Math.PI/2),
  hint:'Entrada libre. Baja por los escalones y nada de una marca azul a la otra.',
};
export const caravan:Place={
  id:'vega-caravana',name:'Caravana de la Vega',zone:'Puebla de la Calzada',
  ...at(recreationArea,-10,-1),
  hint:'Pasa bajo el toldo y entra por los dos escalones. La piscina queda a la derecha.',
};
