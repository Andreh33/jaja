import type * as T from 'three';
import type {Ground, Body} from '../ground';
import type {structures} from '../materials';
import {landscape} from './landscape';
import {rollingStock} from './cableCar';
import {dispatch} from './cableService';

export function cableway(scene:T.Scene,ground:Ground,blocks:ReturnType<typeof structures>){
 const land=landscape(scene,ground,blocks);
 const service=dispatch(ground);
 const cars=rollingStock(scene);
 return {
  update(dt:number,time:number,body:Body,camera:T.PerspectiveCamera,night:number,wet:number){
   land.update(dt,time,body,camera,night,wet);
   service.advance(dt,body);
   cars.update(service.progress,service.opening,time,night,wet,camera,service.enabled);
  },
  peers:service.peers,
  cue:service.cue,
  use:service.use,
  riding:service.riding,
  leave:service.leave,
  dispose(){cars.dispose();land.dispose();}
 };
}
