import { Frame, Q, p, sides, trim } from './kit';
import { awning, crate, pergola, shed } from './arcade';
import { bench, orangeTree, planter } from './streets';

// These parcels have their own frontage, entrances and contents. Replacing a
// tenant never moves another plot, the public paths, or any of the spawn points.
export const lots=[
  {id:'C1-1',x:-12.8,z:-44.9,turn:0,kind:'garden'},
  {id:'C1-2',x:12.8,z:-44.9,turn:0,kind:'gazebo'},
  {id:'B3-1',x:-47.2,z:25.48,turn:2,kind:'press'},
  {id:'B3-2',x:-35.4,z:25.48,turn:2,kind:'water'},
  {id:'B4-1',x:-49.2,z:74.78,turn:0,kind:'kiln'},
  {id:'B4-2',x:-37.4,z:74.78,turn:0,kind:'bells'},
  {id:'E4-1',x:80,z:74.78,turn:2,kind:'bags'},
  {id:'E4-2',x:91.8,z:74.78,turn:2,kind:'depot'},
] as const;
export const plotSize=11.8;

export function lotsInUse(city:Frame){
  for(const plot of lots){
    const f=city.at(plot.x,0,plot.z,plot.turn);
    f.pave(0,0,11.77,11.79,p.salt,.094);
    f.pave(0,5.46,11.77,.34,p.teal,.115);
    switch(plot.kind){
      case 'garden': {
        for(const x of sides){
          planter(f.at(x*4.82,0,0,1),9.38,p.petrol);
          bench(f.at(x*3.48,0,0,-x));
          orangeTree(f.at(x*2.39,0,-3.91));
        }
        f.pole(0,.27,0,3.8,.54,p.cream);
        f.pole(0,.59,0,3.41,.2,p.teal);
        f.pole(0,1.05,0,.62,1.07,p.sand);
        f.pole(0,1.73,0,2.14,.28,p.gold);
        f.orb(0,2.23,0,.98,.98,.98,p.aqua);
        break;
      }
      case 'gazebo': {
        pergola(f,9.34,9.49,p.sage);
        for(const s of sides){
          bench(f.at(s*3.59,0,0,-s));
          planter(f.at(s*2.92,0,-4),4.16,p.terracotta);
        }
        f.sign(0,3.17,4.87,4.67,.711,'PÉRGOLA',p.petrol);
        break;
      }
      case 'press': {
        f.visit('imprenta','Imprenta de Mar', 'Mercado','La rueda de la prensa está junto a las bobinas del muelle.',undefined,0,9.64);
        shed(f,10.38,9.51,4.77,p.cream,p.clay);
        f.sign(0,4.35,4.83,6.45,.95,'IMPRENTA DE MAR',p.iron);
        const machine=f.at(-1.44,0,-1.11);
        machine.box(0,.63,0,4.7,1.26,3.1,p.petrol);
        for(const s of sides){
          machine.box(s*1.73,2.03,0,.23,2.78,.74,p.iron);
          machine.pole(s*3.25,.84,-1.88,.97,1.68,p.ivory);
        }
        machine.box(0,3.33,0,4.13,.31,.89,p.gold);
        machine.pole(0,2.58,0,.28,1.48,p.gold);
        machine.box(0,1.94,0,3.16,.27,2.26,p.blue);
        machine.box(.27,1.34,.66,2.62,.12,2.6,p.white);
        machine.pole(0,2.58,.65,1.41,.15,p.iron,{rx:Q});
        machine.pole(0,2.58,.74,1.12,.166,p.brass,{rx:Q});
        machine.pole(-.32,2.93,1.05,.17,.62,p.oak,{rx:Q});
        break;
      }
      case 'water': {
        awning(f.at(0,4.33,-4.73),9.68,6.47,p.sage,9,.093);
        for(const s of sides){
          f.box(s*4.42,2.14,-4.75,.28,4.28,.27,p.teal);
          f.box(s*4.42,1.87,1.63,.24,3.74,.26,p.teal);
          f.box(s*4.41,1.75,-1.81,.26,.22,6.16,p.gold);
          f.pole(s*4.41,1.45,3.84,1.31,2.9,p.terracotta);
        }
        f.pole(0,.42,-.49,5.4,.84,p.teal);
        f.pole(0,.84,-.49,5.82,.16,p.ivory);
        f.pole(0,.93,-.49,5.23,.14,p.sea);
        f.pole(0,1.42,-.49,.52,1.43,p.brass);
        f.pole(0,2.14,-.49,2.46,.21,p.gold);
        f.box(0,2.56,-.49,.83,.83,.83,p.cobalt,{rz:Q*.5,ry:Q*.5});
        break;
      }
      case 'kiln': {
        f.visit('arcilla','Patio de la Arcilla','Ribera','El horno de ladrillo está al lado de las campanas de cerámica.',undefined,0,10.64);
        f.pole(0,2.35,-1.18,7.99,4.7,p.brick);
        f.pole(0,4.58,-1.18,8.29,.29,p.iron);
        f.box(0,4.74,-1.18,7.91,6.5,7.91,p.rust,{shape:'dome'});
        f.pole(0,8.55,-1.18,2.73,5.34,p.brick);
        f.pole(0,11.26,-1.18,3.16,.38,p.cream);
        f.box(0,1.42,2.71,3.84,2.83,.71,p.iron);
        f.box(0,1.31,3.1,2.82,1.55,.14,p.red);
        f.sign(0,3.57,2.86,5.18,.74,'HORNO 01',p.iron,p.gold);
        for(const i of [-1,0,1])f.pole(i*.75,.42,3.88,.69,1.93,p.timber,{rx:Q});
        break;
      }
      case 'bells': {
        pergola(f,9.41,9.32,p.yellow,false);
        for(const z of [-3.27,0,3.27]){
          f.box(0,3.35,z,9.86,.24,.21,p.timber);
          for(let i=-1;i<=1;i++){
            const size=1.5+i*.36;
            f.pole(i*2.71,2.83,z,.07,1.14,p.gold);
            f.box(i*2.71,1.98,z,size,1.51,size,i===0?p.terracotta:p.aqua,{shape:'cone'});
            f.pole(i*2.71,1.23,z,size*1.1,.18,p.brass);
            f.orb(i*2.71,1.04,z,.36,.41,.36,p.oak,trim);
          }
        }
        break;
      }
      case 'bags': {
        shed(f,10.2,9.44,4.26,p.stone,p.steel);
        f.sign(0,4.06,4.8,5.91,.73,'ALMACÉN DE SAL',p.petrol);
        for(const s of sides)for(let i=0;i<7;i++){
          f.orb(2.94*s,Math.floor(i/2)*.62+.51,1.38*(i%2)-.69,2.48,1.05,1.68,p.linen,{ry:.033*i});
        }
        break;
      }
      case 'depot': {
        for(const s of sides){
          f.box(4.52*s,.2,0,.22,.21,9.75,p.zinc);
          for(let i=0;i<5;i++){
            const z=-3.48+i*1.74;
            crate(f.at(2.45*s,0,z),1.68,p.oak);
            if(i%2===0)crate(f.at(2.45*s,1.54,z),1.68,p.timber);
          }
        }
      }
    }
  }
}
