import type {Vehicle} from '../city/coachwork'

// All positions are in the same frame used by assembly(): centre of the
// road footprint, front towards +Z. Positive X is the left seat.
export type InteriorPart='bucket'|'bench'|'fascia'|'helm'|'cards'|'rearview'
export type InteriorShape=`${InteriorPart}-${Vehicle}`
export interface Interior {
 model:Vehicle
 side:number
 eye:number
 head:number
 wheel:number
 recline:number
 column:number
 axis:number
 width:number
 brow:number
 roof:number
 base:number
 thread:string
 line:string
}
export function measures(model:Vehicle):Interior{
 const k=model==='kuga',v=model==='school'
 return {
  model, side:k?.442:.4,eye:k?1.314:v?1.169:1.209,head:k?-.299:-.187,
  wheel:k?.941:v?.843:.859,recline:k?.314:.36,column:k?.181:.248,
  axis:k?.182:v?.177:.18,width:k?.796:.76,brow:k?1.066:v?.966:.997,
  roof:k?1.578:v?1.398:1.441,base:k?.497:v?.387:.426,
  thread:k?'#b3322b':v?'#899196':'#bcbaba',line:k?'#5ea1d3':v?'#d22c33':'#ef6739'
 }
}
export type Hull=[number,number,number,number,number,number]
/** Symmetric box mounts in metres. Only these dimensions enter the map
 * or collision simulation. Geometry generation stays in the client. */
export const sockets:Record<InteriorPart,Hull>={
 bucket:[0,.316,.106,.518,.906,.639],
 bench:[0,.262,.074,1.444,.858,.733],
 fascia:[0,.657,.337,1.631,1.224,1.824],
 helm:[0,0,.002,.431,.423,.216],
 cards:[0,.83,-.359,1.831,1.753,3.315],
 rearview:[0,.028,.021,.327,.218,.204]
}
export const isInterior=(name:string):name is InteriorShape=>
 /^(bucket|bench|fascia|helm|cards|rearview)-(school|kuga|occasion)$/.test(name)
