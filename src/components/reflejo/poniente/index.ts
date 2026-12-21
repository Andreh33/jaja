import type {Frame} from '../city/kit';
import {cableStations} from './cable';
import {atalaya} from './atalaya';
import {mountainPass} from './pass';
import {balcony} from './balcony';
import {litoral} from './litoral';
import {poza} from './poza';
import {grotto} from './grotto';
import {flora} from './flora';

export function poniente(frame:Frame):void {
 cableStations(frame);
 atalaya(frame);
 flora(frame);
 mountainPass(frame);
 balcony(frame);
 litoral(frame);
 grotto(frame);
 poza(frame);
}
