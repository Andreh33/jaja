import * as T from 'three';
import { sea } from '../ground';
import { berths, offset } from './berths';
import { ripples } from './ripples';
import { rig } from './rigging';
import { turn } from './batch';
import { gulls } from './gulls';
import { Frame } from './frame';
import { shoreline, type Scenery } from './land';
import type { Palette } from './sun';
import { trail } from './surf';
import { sloop, trawler } from './vessels';
import { skiff } from './skiff';

export function flotilla(root: T.Group, sun: Palette, context: Scenery) {
  const { build, compact, edges } = context;
  const { x, w, south } = shoreline(edges);
  const contact=ripples(root,sun);
  const shipVelocity=new T.Vector3();
  const visitors = [
    { name:'El salinero', type:0, cx:x + w*.09, cz:south+45, a:w*.68, b:23, period:143, phase:-1.84 },
    { name:'Calima', type:1, cx:x - w*.16, cz:south+91, a:w*.51, b:14, period:164, phase:.47 },
    { name:'Tarde clara', type:2, cx:x + w*.1, cz:south+131, a:w*.64, b:15, period:199, phase:2.08 },
  ];
  const sailing = visitors.map((spec, i) => {
    const mesh=build(spec.name,b=>{
      const f = new Frame(b,0,0,0);
      if (spec.type===0) trawler(f,compact);
      else sloop(f,compact,spec.type===1);
    });
    mesh.userData.mobileHull=true;
    if(spec.type===0)contact.add(mesh,14.5,4.65,.76,false,.91);
    else contact.add(mesh,10.77,3.35,.43,true,.54);
    const wake=trail(root,sun,spec.type===0?14.5:10.77,spec.type===0?4.65:3.35);
    const speed=(i%2===0?1:-1)*turn/spec.period;
    const { a, b, cx, cz, phase }=spec;
    mesh.rotation.order='YXZ';
    return {
      mesh,
      move(t:number,wind:number) {
        const theta=speed*t+phase;
        const sin=Math.sin(theta),cos=Math.cos(theta);
        const vx=-speed*a*sin,vz=speed*b*cos;
        if(i===0)shipVelocity.set(vx,0,vz);
        const power=Math.min(1,Math.hypot(vx,vz)/3.45);
        const rock=Math.sin(1.43*t+phase)*.046+Math.sin(2.27*t+1.6*phase)*.017;
        const y=sea+wind*rock;
        mesh.position.set(cx+a*cos,y,cz+b*sin);
        mesh.rotation.y=-Math.atan2(vz,vx);
        mesh.rotation.x=wind*(.022*Math.sin(t*.86+i)-.012*Math.sin(1.73*t))+(spec.type!==0?.066:0);
        mesh.rotation.z=wind*(.0079*Math.sin(t*1.04+phase)+.004*power);
        const curve=(i%2===0?1:-1)*Math.min(11, a*b*318/Math.pow(a*a*sin*sin+b*b*cos*cos,1.5));
        wake.follow(mesh,power*(i===0?1:.53),curve);
      },
      dispose:wake.dispose,
    };
  });

  const birds=gulls(root,sun,context,sailing[0].mesh,shipVelocity);

  const anchored=berths(edges).map(({name,x,z,yaw,paint},i)=>{
    const quay=new T.Vector3(x,0,z);
    let bind!:ReturnType<typeof rig>;
    const mesh=build('Bote al amarre · '+name, b=>{
      const f=new Frame(b,0,0,0);
      bind=rig(f,skiff(f,paint,i,compact),i,compact);
    });
    contact.add(mesh,4.7,1.55,.52,true,.025);
    mesh.userData.mobileHull=true;
    mesh.rotation.order='YXZ';
    const animate=bind(mesh,yaw,quay);
    const a=Math.sin(yaw),b=Math.cos(yaw);
    return (t:number,wind:number,cam:T.Camera)=>{
      const u=t+i*1.83;
      const surge=.064*Math.cos(u*.57)+.036*Math.sin(u*1.13);
      const drift=offset+.068*Math.sin(u*.75)+.009*wind*Math.sin(u*2.35);
      const heave=wind*(.022*Math.sin(u*1.91)+.009*Math.sin(u*1.36));
      mesh.position.set(x+a*drift+b*surge,sea+heave,z+b*drift-a*surge);
      mesh.rotation.set(.03*wind*Math.sin(u*1.71),yaw+.034*Math.sin(u*.47),.007*wind*Math.sin(u*1.31));
      if(cam.position.distanceToSquared(mesh.position)<(compact?900:3025))animate(u,wind);
    };
  });
  contact.finish();
  return {
    move(time:number,wet:number,cam:T.Camera){
      const wind=1+wet*1.4;
      for(const entry of sailing)entry.move(time,wind);
      for(const move of anchored)move(time,wind,cam);
      contact.move(cam);
      birds.move(time,wet);
    },
    dispose(){birds.dispose();contact.dispose();for(const entry of sailing)entry.dispose();},
  };
}
