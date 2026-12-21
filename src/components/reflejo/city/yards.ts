import { warehouse } from './hardware';
import { agora } from './agora';
import { ridingPark } from './rider';
import { panelFactory } from './panelfactory';
import { merchandise } from '../vehicles';
import { Frame, p, sides } from './kit';
import { arcade } from './arcade';
import { linearLight } from './letterpress';
import { car } from './vehicles';
import { lamp, orangeTree } from './streets';
import { warehouseRoof } from './plantroom';

const zone='Naves';

function motor(f:Frame){
  f.business('motor',zone,'En el mostrador de madera hay una motosierra y al otro lado una motoazada.','05-maquinaria');
  merchandise(f,'05-maquinaria');
  const top=arcade(f,{motif:'motor',brand:'05-maquinaria',width:15.36,depth:18,party:1,rear:false,paint:p.white,tile:p.teal,label:'05 MAQUINARIA',opening:4.7});
  f.pave(0,-8.932,14.777,17.844,['wood','#9f9589'],.108).map='cubierta';
  for(let i=0;i<5;i++){
    const x=(i-2)*3.025;
    top.box(x,1.083,0,3.717,.222,18.176,p.lead,{rz:.578,map:'acero',roof:true});
    top.box(x+1.516,1.081,0,.142,2.088,18.166,p.glass);
    top.box(x+1.491,2.128,0,.223,.126,18.353,p.zinc);
    const end=top.box(x,.979,9.041,3.064,2.034,.188,p.cream,{shape:'wedge'});
    const frame=top.trimOn(end);
    frame.box(x+.039,1.053,9.157,3.722,.135,.091,p.zinc,{rz:.578});
    frame.box(x+1.519,1.104,9.147,.125,2.136,.206,p.ironBlue);
    if(i===2)top.box(x+1.426,.961,0,.164,2.111,18.294,p.zinc);
  }
  for(const s of sides){
    const wall=f.at(s*7.079,0,-8.972,-s);
    const base=wall.box(0,.248,.021,17.629,.496,.13,p.teal);
    wall.trimOn(base).box(0,.508,.024,17.662,.074,.178,p.nickel);
    for(let i=0;i<3;i++)linearLight(f.at(s*1.847,4.411,-3.417-i*5.222,1),3.372,p.ivory);
    const crown=top.box(4.856*s,2.211,-6.461,1.871,1.847,2.501,p.zinc);
    const vent=top.trimOn(crown);
    vent.box(4.856*s,3.092,-6.461,2.092,.159,2.739,p.lead);
    vent.box(4.856*s,2.547,-5.151,1.596,.814,.181,p.lead,{shape:'louver'});
    const fan=top.pole(4.856*s,3.201,-6.461,1.327,.171,p.iron);
    const rim=top.trimOn(fan);
    rim.pole(4.856*s,3.296,-6.461,1.189,.071,p.steel);
    for(let i=0;i<3;i++){
      const blade=top.box(4.856*s,3.342,-6.461,1.124,.068,.084,p.nickel,{ry:i*Math.PI/3});
      top.animate(blade,4.856*s,3.342,-6.461,'y',1.31*s);
    }
    top.pole(4.856*s,3.375,-6.461,.238,.117,p.teal);
  }
}

function garage(f:Frame){
  f.business('ocasion',zone,'Inspecciona los dos coches de ocasión en la exposición de Montijo.','autos-rs-montijo');
  const roof=arcade(f,{motif:'estate',brand:'autos-rs-montijo',width:15.4,depth:12.11,party:-1,paint:p.white,tile:p.iron,label:'AUTOS RS MONTIJO',opening:7.74});
  warehouseRoof(roof,'garage');
  f.pave(0,-6.013,14.796,12.036,['stone','#bdb09d'],.106).map='granito';
  for(const s of sides){
    f.pave(s*3.661,-5.719,.087,11.551,p.ivory,.118);
    const top=f.box(s*5.511,4.146,-5.949,.197,.722,10.974,p.putty);
    const m=f.trimOn(top);
    m.box(s*5.431,3.832,-5.912,.137,.085,10.963,p.lead);
    m.box(s*5.409,3.916,-5.949,.083,.061,10.92,p.light);
    for(let i=0;i<3;i++)linearLight(f.at(s*1.894,4.357,-2.059-i*3.697),2.313,p.nickel);
    const wall=f.at(7.079*s,0,-5.968,-s);
    const base=wall.box(0,.521,.011,11.973,1.059,.121,['steel','#172849']);
    wall.trimOn(base).box(0,1.094,.017,11.982,.079,.157,['steel','#ac2b2c']);
    f.pave(s*1.798,-5.701,2.376,.051,p.ivory,.106);
  }
  merchandise(f,'autos-rs-montijo');
  car(f.at(2.509,0,-.724),'kuga');
  car(f.at(-2.01,0,-8.13),'occasion');
}

export function yards(city:Frame){
  motor(city.at(37.72,0,3.31));
  warehouse(city.at(53.22,0,3.31));
  panelFactory(city.at(92,0,1));
  garage(city.at(37.62,0,19.29,2));
  agora(city.at(53.14,0,19.29,2));
  ridingPark(city.at(92,0,20.22,2));
  for(const x of [30.74,44.31,59.42,71.72,87.57,111.18])lamp(city.at(x,0,7.63));
  for(const x of [30.91,60.87])orangeTree(city.at(x,0,16.76),false);
}
