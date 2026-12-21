import type {Chassis} from './chassis'
import type {Avatar} from '../network/client'
import {MathUtils} from 'three'

const {lerp}=MathUtils
const {sin,cos}=Math
const sigmoid=(t:number)=>MathUtils.smoothstep(t,0,1)
const envelope=(t:number,start:number,hold:number,end:number)=>sigmoid((t-start)/.43)*(1-sigmoid((t-hold)/(end-hold)))

/**
 * A short character study, triggered by a greeting or by putting the controls down.
 * Time is local to the pose. Backing out blends into whatever the player is doing now.
 */
export function mannerisms(kind:Avatar['kind'],c:Chassis,seat:number){
 let quiet=0,sceneTime=0,play=0,greetTime=0,lastWeight=0
 const {chest,head,arms,hips}=c
 const reach=(index:number,amount:number,x:number,z:number,elbow:number,twist:number,wrist:number)=>{
   const a=arms[index]
   a.arm.rotation.x=lerp(a.arm.rotation.x,x,amount)
   a.arm.rotation.z=lerp(a.arm.rotation.z,z,amount)
   a.elbow.rotation.x=lerp(a.elbow.rotation.x,elbow,amount)
   a.elbow.rotation.y=lerp(a.elbow.rotation.y,twist,amount)
   a.hand.rotation.z=lerp(a.hand.rotation.z,wrist,amount)
 }

 function advance(dt:number,idle:boolean,greeting:boolean,free:number){
   quiet=idle?quiet+dt:0
   if(quiet>4.75+seat*.52){
     sceneTime=(quiet-4.75-seat*.52)%12.7
     play=envelope(sceneTime,0,2.77,3.54)
   }else{
     play*=Math.exp(-dt*12.7)
   }
   if(greeting){
     if(lastWeight<.06)greetTime=0
     greetTime+=dt
   }
   lastWeight=MathUtils.damp(lastWeight,greeting?1:0,13,dt)
   const g=lastWeight*free
   const u=play*(1-g)*free
   const t=sceneTime
   const wave=greetTime*8.6
   const sweep=sin(t*3.1)
   let mechanics=0
   switch(kind){
    case 0:{
     // Duna follows a track in the air with one finger.
     const trace=Math.min(1,Math.max(0,(t-.36)/2.14))*Math.PI*2
     head.rotation.x+=(-.22+.12*cos(trace))*u-.09*g
     head.rotation.y-=.32*sin(trace)*u
     head.rotation.z-=.18*g
     chest.rotation.y-=.18*sin(trace)*u
     reach(1,u,1.08+.31*cos(trace),.02+.46*sin(trace),.47,.66,.2)
     reach(1,g,.62,1.59+.19*sin(wave),1.25,1.07+.33*sin(wave+.78),.37*sin(wave-.63))
     mechanics=(.5-.5*cos(trace))*u+g*.61
     break
    }
    case 1:{
     // Marea checks both pressure seals with short arm circles.
     const turns=t*5.7
     head.rotation.x+=-.25*u+g*.09
     head.rotation.z+=.14*u*sin(turns)+g*.15*sin(wave*.52)
     chest.rotation.z+=.095*u*sin(turns)+g*.072*sin(wave*.52)
     for(const i of [0,1]){
       const s=i*2-1
       reach(i,u,.74+.32*s*sin(turns),s*.26,.56+.42*s*cos(turns),s*.44,s*.12)
       reach(i,g,.14+s*.19*sin(wave),s*(1.79+.18*s*cos(wave)),.84,.94*s,.24*s*sin(wave+.41))
     }
     mechanics=(1-sigmoid((t-1.87)/.54))*u+g*.89
     break
    }
    case 2:{
     // Cumbre tests balance and opens both arms.
     const tilt=sweep*(1-sigmoid((t-1.84)/.57))*u
     chest.rotation.z+=tilt*.23+.22*g*sin(wave*.42)
     head.rotation.z+=tilt*.15
     head.rotation.y+=tilt*.23
     for(const i of [0,1]){
       const s=i*2-1
       reach(i,u,.04,s*1.52-tilt*.31,.07,.29*s,-tilt*.12)
       reach(i,g,.08,s*1.65+.37*sin(wave*.42),.19,.67*s,.31*cos(wave*.42))
     }
     mechanics=tilt
     break
    }
    case 3:{
     // Asfalto stretches and finishes the greeting with a shallow bow.
     const bow=g*envelope(greetTime,.19,.81,1.32)
     head.rotation.z+=.22*u*sin(t*4.8+.48)
     chest.rotation.z+=.12*u*sin(t*4.8)
     chest.rotation.x-=.33*bow
     chest.position.z-=.067*bow
     head.rotation.x-=.21*bow
     reach(0,u,-.11,-.29+.18*sweep,.19,0,0)
     reach(1,u,-.11,.29+.18*sweep,.19,0,0)
     reach(0,g,-.62,-.69,.13,-.41,.03)
     reach(1,g,.59,-.34,1.36,.71,-.24)
     mechanics=sin(t*4.8)*u+g*.59
     break
    }
    case 4:{
     // Sonda scans the horizon in three stops and then salutes.
     const scan=1-sigmoid((t-.97)/.31)-sigmoid((t-1.94)/.31)
     head.rotation.y+=.58*scan*u
     head.rotation.x+=.105*u*cos(t*3.31)
     chest.rotation.y+=.21*scan*u
     reach(0,u,.63,-.44,.63,-.31,0)
     reach(1,u,1.32,.08,1.45,.52,.08)
     head.rotation.z+=.18*g
     reach(0,g,-.41,-.22,.19,-.09,.12)
     reach(1,g,1.27,.13,1.54,.56,.14+.14*sin(wave))
     mechanics=(.65+.35*cos(t*7.2))*u+g*.76
    }
   }
   // The belt buckle follows the chest ever so slightly without disturbing the planted feet.
   hips.rotation.y=chest.rotation.y*.035
   return mechanics
 }

 return advance
}
