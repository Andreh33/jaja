import type {Texture} from 'three'
import type { Avatar } from '../network/client'
import { figurines, glazes } from './catalog'
import { workshop } from './kiln'
import { chassis } from './chassis'
import { skull } from './heads'
import { movement } from './movement'

export { figurines, glazes, type Motion } from './catalog'
export { effects } from './fx'

export function figure(avatar: Avatar, seat: number, compact=false,lumen?:Texture){
 const w=workshop(compact)
 const paint=glazes[avatar.color].color
 const frame=chassis(w,paint,seat,avatar.kind)
 const mechanism=skull(w,frame,paint,avatar.kind)
 const cast=w.fire(1.22,lumen)
 const {animate,pilot,gait}=movement(frame,mechanism,cast,seat)
 animate(0,{speed:0,vy:0,action:0,grounded:true,aim:0,time:0})
 cast.root.name=figurines[avatar.kind].name+' 0'+(seat+1)
 return {root:cast.root,frame,animate,pilot,gait,dispose:cast.dispose}
}
