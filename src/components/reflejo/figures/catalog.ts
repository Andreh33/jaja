import type {Placement} from './performance'
export const figurines = [
  {name:'Duna', detail:'Rally · visera y cuero curtido.'},
  {name:'Marea', detail:'Inmersión · doble botella.'},
  {name:'Cumbre', detail:'Rescate · frontal de montaña.'},
  {name:'Asfalto', detail:'Pista · fibra de carbono.'},
  {name:'Sonda', detail:'Reconocimiento · óptica lateral.'},
] as const

export const glazes = [
  {name:'Bermellón',color:'#f64831'},
  {name:'Turquesa',color:'#14c6ba'},
  {name:'Miel',color:'#ffad20'},
  {name:'Cobalto',color:'#2955e3'},
  {name:'Lila',color:'#a281fb'},
  {name:'Pistacho',color:'#adc94b'},
  {name:'Azahar',color:'#fff4d8'},
  {name:'Frambuesa',color:'#ee4788'},
] as const

export type Motion={
  posture?:import('../posture').Posture
  speed:number
  forward?: number
  strafe?: number
  swimming?: boolean
  wet?: number
  bank?: number
  placement?: Placement
  grounded:boolean
  vy:number
  aim:number
  action:number
  time:number
}
