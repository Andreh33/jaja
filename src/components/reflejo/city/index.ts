import type { City } from './types';
import {Frame} from './kit';
import {quay} from './streets';
import {paving} from './paving';
import {lotsInUse} from './lots';
import {walks} from './walks';
import {boulevard} from './boulevard';
import {harbour} from './harbour';
import {alameda} from './tram';
import {mirador} from './mirador';
import {yards} from './yards';
import {market} from './market';
import {lighthouse} from './lighthouse';
import {studio} from './studio';
export { cranes, craneTravel, type CraneId, type CraneInput } from './cranes';
export type { Part, Place, Surface, SurfaceMap, City } from './types';

export function buildCity(): City {
  const city: City={parts:[],places:[]};
  const frame=new Frame(city);
  paving(frame);
  studio(frame);
  quay(frame);
  frame.at(0,0,33,2).visit('puente','La pasarela','Ribera','Cruza la dársena hasta el faro.',undefined,0,0);
  lighthouse(frame);
  market(frame);
  yards(frame);
  mirador(frame);
  lotsInUse(frame);
  harbour(frame);
  alameda(frame);
  boulevard(frame);
  walks(frame);
  return city;
}
