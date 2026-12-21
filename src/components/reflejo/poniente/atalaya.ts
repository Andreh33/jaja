import type {Frame} from '../city/kit';
import {fittings} from './atalaya-garden';
import {foothills} from './atalaya-flora';
import {approach} from './atalaya-paseo';
import {observatory} from './atalaya-observatory';

export function atalaya(frame:Frame):void {
  approach(frame);
  const plaza=frame.at(-195,19.16,-138);
  observatory(plaza);
  const place=plaza.visit('atalaya','La Atalaya','Sierra de Poniente','Busca la rosa al norte de la cúpula y alinea el eclipse.',undefined,0,10.822);
  place.y=plaza.y;
  fittings(frame);
  foothills(frame);
}
