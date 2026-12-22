import {interior} from '../vehicles/gangway'
import {isInterior} from '../vehicles/interior'
import {forged,caliper} from '../vehicles/forged'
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
  const tyre=new LatheGeometry(loop.map(([r,y])=>new Vector2(r,y)),48)
  const uv=tyre.getAttribute('uv')
  const rows=[0,5,21,52,94,117,127,150,155,167,174,211,217,227,233,279,285,295,301,338,345,357,362,385,395,418,460,491,507,512,512]
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+.125,rows[i%loop.length]/512)
  return tyre
}

function alloy(){
  const loop=[
    [0,-.064],[.42,-.082],[.432,-.251],[.474,-.398],[.5,-.388],[.5,.388],[.474,.398],[.432,.251],[.42,.082],[0,.064],
  ];
  return new LatheGeometry(loop.map(([r,y])=>new Vector2(r,y)),32);
}

/** Generated only when the renderer creates an instancing batch. */
export function coachwork(name:string):BufferGeometry|undefined{
  if(isInterior(name))return interior(name)
  if(Object.hasOwn(compact,name))return compact[name as keyof typeof compact]()
  switch(name){
    case 'stop-sign':return new CylinderGeometry(.5389,.5389,1,8,1,false,Math.PI/8)
    case 'yield-sign':return new CylinderGeometry(.57735,.57735,1,3).scale(1,1,1.1547).translate(0,0,-1/6)
    case 'helmet-road':return roadHelmet()
    case 'fob':return keyFob()
    case 'line-q2':return blueprint(false)
    case 'line-kuga':return blueprint(true)
    case 'moto-practice':return roadMotorcycle()
    case 'moto-frame':case 'moto-fork':case 'moto-stand':return roadMotorcycle(name)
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
    case 'alloy-school':return forged('school')
    case 'alloy-kuga':return forged('kuga')
    case 'alloy-occasion':return forged('occasion')
    case 'caliper-school':return caliper('school')
    case 'caliper-kuga':return caliper('kuga')
    case 'caliper-occasion':return caliper('occasion')
    case 'tyre':return tyre();
    case 'alloy':return alloy();
    default:return isTool(name)?tool(name):panelShape(name);
  }
}
