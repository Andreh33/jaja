import {dealer} from './dealer'
import {training} from './training'
import {sports} from './sport'
import {monkey} from './monkey'
import {forestry} from './forestry'
import type {Frame} from '../city/kit'
const shops:Record<string,(f:Frame)=>void>={'autos-rs-montijo':dealer,'autoescuela-agora':training,'05-maquinaria':forestry,monopatinmonkey:monkey,zonasport:sports}
export function merchandise(f:Frame,slug:string){
 shops[slug]?.(f)
}

// Cast metal throughout. The riding school's second casting has a deeper patina.
export function horse(f:Frame,paddock=false){
 const group='orea-'+f.city.parts.length
 const equestrian=f.box(-.032,1.112,0,2.533,2.112,.705,['gold',paddock?'#8a6e53':'#c5965d'],{shape:'orea',group})
 const plate=f.box(0,.026,0,2.609,.056,.816,['steel','#43413a'],{shape:'mould',group})
 const edge=f.trimOn(plate)
 edge.box(0,.039,0,2.608,.012,.819,['gold','#c7a364'])
 for(const x of [-1.238,1.238])for(const z of [-.358,.358])edge.pole(x,.064,z,.032,.018,['gold','#a48242'])
 if(paddock)f.box(-.112,1.309,0,.706,.76,.882,['steel','#fffdf9'],{shape:'orea-saddle',group})
 f.at(0,0,0,paddock?2:0).box(.018,.147,.418,.721,.172,.028,['steel','#28513d'],{text:'OREA CAMP',ink:'#ead49e',group,solid:false})
 const detail=f.trimOn(equestrian).at(0,0,0,paddock?2:0)
 detail.box(.018,.139,.397,.773,.211,.024,['gold','#b58f50'],{shape:'mould'})
}
