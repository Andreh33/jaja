import { post } from './letterpress';
import { Frame, Q, p, sides, slab } from './kit';
import { portico, draftingRoom, roofStairs } from './drafts';
import { station } from './station';
import { mobile } from './mobile';
import { bench, lamp, orangeTree, umbrella } from './streets';

export function studio(city:Frame){
  const f=city.at(0,0,-3);
  f.business('estudio','Plaza','A la izquierda del taller hay una escalera a la torre del reloj.','f5-arquitectos',0,12);
  city.city.places.push({id:'maqueta',name:'La maqueta',zone:'Plaza',x:4,z:6.42,yaw:0,hint:'Levanta la pasarela desde la mesa y observa qué ha cambiado en la ciudad.'});
  f.pave(0,-7.2,23.4,14.4,p.paving,.084).map='plaza';
  station(f);
  post(f.at(-3.583,0,1.224),'f5-arquitectos','F5 ARQUITECTOS',1.939,.781,p.iron,true);
  slab(f.at(0,7.12,-7.29),23.48,14.66,6,4,p.sand);
  roofStairs(f);
  portico(f);
  draftingRoom(f);
  mobile(f.at(0,0,-4.5));

  const roof=f.at(0,7.12,-7.2);
  for(const s of sides){
    roof.box(s*5.82,.38,-6.98,11.7,.76,.41,p.cream);
    roof.box(s*5.82,.81,-6.98,11.7,.11,.48,p.teal);
  }
  umbrella(roof.at(-5,0,.3),p.yellow);
  orangeTree(roof.at(-9,0,4),false);
  orangeTree(roof.at(9,0,4),false);
  // A wind indicator on a brass mast above the clock.
  roof.pole(0,5.432,6.22,.087,2.912,p.bronzeDark,{group:'veleta'});
  roof.orb(0,6.943,6.22,.222,.222,.222,p.brass);
  const vane=roof.city.parts.length;
  roof.box(0,6.325,6.22,2.422,.063,.078,p.iron);
  roof.box(-1.183,6.325,6.22,.452,.557,.457,p.bronzeDark,{shape:'cone',rz:Q});
  roof.box(.964,6.325,6.22,.593,.412,.068,p.verdigris);
  for(const blade of roof.city.parts.slice(vane)){
    blade.group='veleta';
    roof.animate(blade,0,6.325,6.22,'y',.39,1.08);
  }
  bench(roof.at(6,0,-1,-1));
  // Fruit pots and seating frame the table without obstructing the public axis.
  for(const s of sides){
    orangeTree(city.at(s*10.34,0,-.8));
    lamp(city.at(s*8.15,0,6.1));
    bench(city.at(s*10,0,6,-s));
  }
}
