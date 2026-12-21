import * as T from 'three';
import { sea } from '../ground';
import { turn } from './batch';
import { gulls } from './gulls';
import { Frame } from './frame';
import { shoreline, type Scenery } from './land';
import type { Palette } from './sun';
import { trail } from './surf';
import { skiff, sloop, trawler } from './vessels';

export function flotilla(root: T.Group, sun: Palette, context: Scenery) {
  const { build, compact, edges } = context;
  const { x, w, west, z, south, north } = shoreline(edges);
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

  const birds=gulls(root,sun,context,sailing[0].mesh);

  // Independent moorings keep the skiffs out of the shipping lanes and off the same phase.
  const stations = [
    [x-8,north-19,.12,0x126870], [x+29,north-14,.035,0x965039],
    [west-16,z-13,1.45,0x34716b], [west-25,z+24,1.62,0xcac89d],
    [west-11,south-2,1.63,0x1f5666],
  ];
  const anchored=stations.map(([x,z,yaw,color],i)=>{
    const mesh=build('Bote al pairo '+(i+1), b=>skiff(new Frame(b,0,0,0),color));
    mesh.rotation.order='YXZ';
    return (t:number,wind:number)=>{
      const u=t+i*1.83;
      mesh.position.set(x+Math.cos(u*.28)*.18,sea+.038*wind*Math.sin(u*1.91),z+.12*Math.sin(u*.39));
      mesh.rotation.set(.039*wind*Math.sin(u*1.71),yaw+.08*Math.sin(u*.28),.018*wind*Math.sin(u*1.31));
    };
  });
  return {
    move(time:number,wet:number){
      const wind=1+wet*1.4;
      for(const entry of sailing)entry.move(time,wind);
      for(const move of anchored)move(time,wind);
      birds.move(time,wet);
    },
    dispose(){birds.dispose();for(const entry of sailing)entry.dispose();},
  };
}
