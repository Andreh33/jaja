import type {Matrix4} from 'three';
import type {Person} from './rig';

const {sin,cos,min,max,floor}=Math;
const limit=(v:number)=>min(1,max(-1,v));
function ease(v:number){
 const t=min(1,max(0,v));
 return t*t*(3-2*t);
}

// Keep fixation still between short saccades. Sample a shared clock,
// so skipping frames or entering the close LOD never restarts a glance.
export function fixation(seconds:number,seed:number){
 const t=seconds/(1.32+.31*sin(seed))+seed;
 const step=floor(t);
 const a=sin(step*3.41+seed),b=sin((step+1)*3.41+seed);
 return a+(b-a)*ease((t-step-.93)/.07);
}

export function blinkAt(seconds:number,id:number){
 const cycle=3.45+.245*(id%7);
 const t=seconds+id*1.737+.7;
 const index=floor(t/cycle);
 const phase=t-index*cycle-.82-.63*sin(index*3.731+id*1.27);
 return ease(phase/.064)*ease((.205-phase)/.113);
}

// One extra RGBA texel per person. Compare the intended line of sight
// to the actual posed head, so the eyes lead and settle as the neck turns.
export function writeExpression(data:Float32Array,at:number,p:Person,head:Matrix4,seconds:number,mouth:number){
 if(p.stunned){data.fill(0,at,at+4);return}
 const e=head.elements;
 const yaw=Math.atan2(e[8],e[10]);
 const reading=ease((e[9]-.14)/.18);
 const seed=p.id*1.716+.49;
 const gaze=sin(p.yaw+p.look-yaw);
 const quiet=1-.6*min(1,p.talk+mouth);
 const dx=2.7*gaze+.38*p.look+.245*quiet*fixation(seconds,seed);
 const dy=.29*fixation(seconds,seed+7.13)+.32*e[9]-reading;
 const greeting=p.wave??0;
 data[at]=limit(dx*(1-reading)+.31*reading);
 data[at+1]=limit(dy);
 data[at+2]=limit(.61*greeting+mouth*(.42+.26*cos(seconds*4.3+seed))+.13*fixation(seconds,seed+.85));
 data[at+3]=mouth;
}
