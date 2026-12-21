import type {Vehicle} from '../city/coachwork'
import {CabinMaker} from './coach'
import {steering} from './helm'
import {bucket,doors,mirror} from './upholstery'
import {fascia} from './fascia'
import {sockets,measures,type InteriorPart,type InteriorShape} from './interior'

export function interior(name:InteriorShape){
 const c=new CabinMaker()
 const [part,model]=name.split('-') as [InteriorPart,Vehicle]
 const d=measures(model)
 switch(part){
  case 'bucket':bucket(c,d);break
  case 'bench':bucket(c,d,true);break
  case 'helm':steering(c,d);break
  case 'cards':doors(c,d);break
  case 'rearview':mirror(c);break
  case 'fascia':fascia(c,d);break
 }
 return c.finish(sockets[part],model==='school'?0:model==='kuga'?2:4)
}
