import {blueprint,keyFob} from '../vehicles/badges'
import {compact} from '../vehicles/q2'
import {roadMotorcycle,roadWheel,roadHelmet} from '../vehicles/road'
import {running} from '../vehicles/trainer'
import {racket,basket,basketball,tennisBall} from '../vehicles/court'
import {electric,eWheel,bicycle,rim,atv,atvWheel} from '../vehicles/mobility'
import {tool} from '../vehicles/parts'
import {isTool} from '../vehicles/equipment'
import {ridingSchool,tack} from '../vehicles/orea'
import {type BufferGeometry,CylinderGeometry,LatheGeometry,Vector2} from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {panelShape} from '../vehicles/shell'

function tyre(){
  const loop=[
    [.334,-.32],[.342,-.458],[.367,-.488],[.413,-.5],[.461,-.467],[.487,-.413],
    [.499,-.337],[.5,-.271],[.493,-.258],[.493,-.237],[.5,-.223],[.5,-.097],[.493,-.081],[.493,-.067],
    [.5,-.057],[.5,.057],[.493,.067],[.493,.081],[.5,.097],[.5,.223],[.493,.237],[.493,.258],[.5,.271],
    [.499,.337],[.487,.413],[.461,.467],[.413,.5],[.367,.488],[.342,.458],[.334,.32],[.334,-.32],
  ];
  return new LatheGeometry(loop.map(([r,y])=>new Vector2(r,y)),36);
}

function alloy(){
  const loop=[
    [0,-.331],[.346,-.321],[.391,-.493],[.5,-.5],[.5,.5],[.391,.493],[.346,.321],[0,.331],
  ];
  return new LatheGeometry(loop.map(([r,y])=>new Vector2(r,y)),32);
}

/** Generated only when the renderer creates an instancing batch. */
export function coachwork(name:string):BufferGeometry|undefined{
  if(Object.hasOwn(compact,name))return compact[name as keyof typeof compact]()
  switch(name){
    case 'stop-sign':return new CylinderGeometry(.5389,.5389,1,8,1,false,Math.PI/8)
    case 'yield-sign':return new CylinderGeometry(.57735,.57735,1,3).scale(1,1,1.1547).translate(0,0,-1/6)
    case 'helmet-road':return roadHelmet()
    case 'fob':return keyFob()
    case 'line-q2':return blueprint(false)
    case 'line-kuga':return blueprint(true)
    case 'moto-practice':return roadMotorcycle()
    case 'moto-wheel':return roadWheel()
    case 'runner':return running()
    case 'lace':return running(false)
    case 'racket':return racket(false)
    case 'padel':return racket(true)
    case 'basket':return basket()
    case 'basketball':return basketball()
    case 'tennis-ball':return tennisBall()
    case 'kick-dual':return electric(true)
    case 'kick-mini':return electric(false)
    case 'kick-wheel':return eWheel()
    case 'mtb':return bicycle()
    case 'mtb-rim':return rim()
    case 'atv':return atv()
    case 'atv-wheel':return atvWheel()
    case 'orea':return ridingSchool()
    case 'orea-saddle':return tack()
    case 'mould':return new RoundedBoxGeometry(1,1,1,1,.147)
    case 'tyre':return tyre();
    case 'alloy':return alloy();
    default:return isTool(name)?tool(name):panelShape(name);
  }
}
