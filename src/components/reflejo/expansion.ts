import {poniente} from './poniente';
import {undergroundStation} from './station';
import {buildCity} from './city';
import {Frame} from './city/kit';
import {parcours} from './city/parcours';

// Append districts in a stable order so publishing a new neighbourhood
// never changes the IDs of existing businesses or movable vehicles.
export function district(){
 const city=buildCity();
 const frame=new Frame(city);
 parcours(frame);
 poniente(frame);
 undergroundStation(frame);
 return city;
}
