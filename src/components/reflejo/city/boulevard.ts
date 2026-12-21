import { vaultedLoggia } from './arcades';
import {Frame, p, sides} from './kit';
import { awning, crate } from './arcade';
import { theatre } from './cinema';
import { kiosk } from './kiosk';
import { bench, cypress, lamp, orangeTree, planter, umbrella } from './streets';

// The winter garden at the western end of the breakwater is a shallow
// cloister. Unlike the large shops, every opening is walkable.
function bathhouse(f:Frame) {
  f.visit('banos','Baños de Poniente','Ribera','El paseo cubierto rodea un patio de palmeras y mosaicos.',undefined,0,7.5);
  f.pave(0,-6.2,42.71,14.4,p.aqua,.093);
  f.pave(0,-6.2,36.64,9.97,p.salt,.116);
  f.pave(0,-6.2,31.29,5.34,p.teal,.145);
  f.pave(0,-6.2,30.71,4.76,p.mirror,.165);
  for(const s of sides){
    const c=f.at(0,0,-6.2+s*5.93);
    for(let i=-5;i<=5;i++){
      const x=i*4;
      if(i===0&&s===1){
        c.box(x+2,3.88,0,4,.46,1.76,p.sand);
        c.box(x+2,4.24,0,4,.32,3.16,p.clay);
        continue;
      }
      c.pole(x,.44,0,.91,.89,p.teal);
      c.pole(x,2.1,0,.49,2.81,p.chalk);
      c.pole(x,3.54,0,.87,.31,p.gold);
      if(i!==5){
        c.box(x+2,3.88,0,4,.46,1.76,p.sand);
        c.box(x+2,4.24,0,4,.32,3.16,p.clay);
      }
    }
    f.box(s*20,3.89,-6.2,1.76,.46,11.86,p.sand);
    f.box(s*20,4.24,-6.2,3.16,.32,11.86,p.clay);
    f.pole(s*20,2.1,-6.2,.72,4.2,p.teal);
    f.box(s*17.64,4.55,-6.2,6.37,5.65,7.23,p.teal,{shape:'dome'});
    f.pole(s*17.64,4.28,-6.2,6.48,.65,p.sand);
    f.orb(s*17.64,7.42,-6.2,.71,.71,.71,p.brass);
    f.box(s*16,3.88,-6.2,1.47,.46,11.86,p.cream);
    palm(f.at(s*11.31,0,-6.2),7.52);
    for(const x of [3.7,7.98,15.87])bench(f.at(s*x,0,-10));
  }
  f.sign(0,3.96,1.42,10.38,.95,'BAÑOS DE PONIENTE');
}

function palm(f:Frame,h:number){
  const planter=f.pole(0,.249,0,1.916,.51,p.stone);
  const ring=f.trimOn(planter);
  ring.pole(0,.522,0,2.024,.175,p.cornice);
  ring.pole(0,.62,0,1.792,.025,p.walnut);
  const wood=f.pole(0,h/2,0,.429,h,p.timber);
  const stem=f.trimOn(wood);
  for(let i=0;i<24;i++)stem.pole(0,.69+i*(h-.85)/24,0,.512-.001*i,.127,i%3?p.timber:p.oak,{rx:Math.sin(i*1.82)*.14});
  f.orb(0,h+.075,0,5.51,3.54,5.51,p.weed,{foliage:'palm'});
}

export function boulevard(city:Frame){
  bathhouse(city.at(-92,0,68.81,2));
  theatre(city.at(92,0,53.35,2));
  vaultedLoggia(city.at(-104.41,0,-21.38,2),p.cream,0);
  vaultedLoggia(city.at(-80.24,0,-21.38,2),p.ochre,1);
  vaultedLoggia(city.at(-45.78,0,-20.3,2),p.pink,2);
  vaultedLoggia(city.at(45.75,0,-20.98,2),p.cream,3);
  for (const s of sides){
    kiosk(city.at(s*14.63,0,22.51),s===1?1:0);
    cypress(city.at(17.31*s,0,-3.11),8.56);
    cypress(city.at(18.91*s,0,-9.6),9.74);
    cypress(city.at(17.84*s,0,-17.41),8.42);
    bench(city.at(12.54*s,0,-22.54,-s));
    palm(city.at(12.54*s,0,-25.72),8.84);
    lamp(city.at(6.32*s,0,-26.11));
    orangeTree(city.at(7.43*s,0,-20.64),false);
    cypress(city.at(s*32.3,0,-22.13),9.91);
    cypress(city.at(s*58.77,0,-22.13),8.69);
    palm(city.at(s*31.12,0,58.17),6.82);
    palm(city.at(s*54.74,0,58.17),8.43);
    for(const z of [-8,31,77,97]){
      const corner=city.at(s*114.94,0,z);
      cypress(corner,7.71);
      cypress(corner.at(0,0,5),9.04);
    }
    for(const x of [38.95,45.68,52.61])cypress(city.at(s*x,0,-67.81),8.44+(x%3));
  }
  for(const x of [-111.2,-79,-60.6,-40.74,31.31,58.4,79,103.1])lamp(city.at(x,0,-27.14));
  for (const x of [-19.6,19.6]){
    lamp(city.at(x,0,18.52));
    bench(city.at(x+Math.sign(x)*.924,0,23.33,-Math.sign(x)));
    planter(city.at(x,0,27.87,1),3.67,p.salt);
  }
  for(const s of sides){
    for(const x of [9.07,18.63])cypress(city.at(x*s,0,-38.49),7.31);
    planter(city.at(6.6*s,0,-44.18,1),7.34,p.teal);
    palm(city.at(s*7.61,0,67.92),7.22);
    palm(city.at(s*7.61,0,81.79),8.51);
    umbrella(city.at(s*9.46,0,75.2),p.yellow);
  }
  // Spice stalls at the west entrance to the imprinting court.
  const west=city.at(-57.34,0,28.88);
  awning(west.at(0,3.61,-7.12),6.38,8.68,p.yellow,7,.065);
  for(const s of sides){
    for(const z of [-6.91,1.23])west.pole(2.81*s,z<0?1.8:1.55,z,.21,z<0?3.6:3.1,p.teal);
    for(const z of [-4.56,-2,0])crate(west.at(1.94*s,0,z),1.42,p.oak);
  }
}
