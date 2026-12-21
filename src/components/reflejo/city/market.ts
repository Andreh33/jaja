import { studioHair } from './capillary';
import { restaurant } from './streetfood';
import { fruitHall } from './grocer';
import { domestic } from './appliances';
import { showroom } from './tailoring';
import { Frame, p, sides } from './kit';
import { arcade, crate, pergola, shed } from './arcade';
import { bench, lamp, orangeTree } from './streets';

const zone='Mercado';

function textile(f:Frame){
  f.business('tintoreria',zone,'Busca las iniciales JDC talladas en la pared y las joyas bajo las lámparas.','jdc-gallery');
  arcade(f,{motif:'silk',brand:'jdc-gallery',width:19.1,depth:16.5,rear:false,paint:p.white,tile:p.limestone,label:'JDC GALLERY',upper:1});
  f.pave(0,-8.24,18.271,16.387,p.limestone,.107).map='plaza';
  showroom(f,false);
}

function tailoring(f:Frame){
  f.business('azahar',zone,'Los trajes de ceremonia y los conjuntos de Los Leones comparten una pasarela de terciopelo.','los-leones-nuptiae');
  const roof=arcade(f,{motif:'orange-blossom',brand:'los-leones-nuptiae',width:18.8,depth:16.5,rear:false,paint:p.chalk,tile:p.walnut,label:'LOS LEONES · NUPTIAE'});
  f.pave(0,-8.24,18.161,16.387,p.oak,.101).map='cubierta';
  pergola(roof.at(0,0,-1),13,10,p.linen);
  showroom(f,true);
  for(const s of sides)orangeTree(f.at(s*6.37,0,3.86),false);
}

function salon(f:Frame){
  f.business('iris',zone,'Busca la carta de tonos del escaparate y los espejos de las cabinas de cuidado capilar.','my-special-hair');
  arcade(f,{motif:'mirror',brand:'my-special-hair',width:15.04,depth:15,party:1,rear:false,paint:p.white,tile:p.bronzeDark,label:'MY SPECIAL HAIR',upper:2,shade:['cloth','#c69b82']});
  studioHair(f);
}

function homeShop(f:Frame){
  f.business('garra',zone,'Busca la máquina de gancho roja entre las lavadoras y los frigoríficos.','precios-locos');
  arcade(f,{motif:'arcade',brand:'precios-locos',width:15.9,depth:15,party:-1,rear:false,paint:p.brick,tile:p.red,label:'PRECIOS LOCOS',upper:1,shade:p.redAwning});
  domestic(f);
}

function produce(f:Frame){
  f.business('cosecha',zone,'Elige tomates o naranjas en las cajas de madera y busca la balanza del fondo.','megias-frutas');
  arcade(f,{motif:'produce',brand:'megias-frutas',width:18.84,depth:13.6,paint:p.brick,tile:p.teal,label:'FRUTAS MEGÍAS',shade:['cloth','#296744'],opening:5});
  fruitHall(f);
}

function marketHall(f:Frame){
  f.visit('lonja','Lonja del Mediodía',zone,'Las dos naves se comunican por el paseo de los naranjos.',undefined,0,7.44);
  for(const i of sides){
    const stall=f.at(i*12,0,-7.8);
    shed(stall,17.4,13.7,5.57,p.brick,p.teal);
    stall.sign(0,5.52,6.86,8.6,1.19,i===1?'ULTRAMARINOS':'LONJA',p.petrol);
    const alley=stall.at(-8.66*i,0,0,-i);
    for(const x of [-4.25,0,4.25]){
      const bay=alley.at(x,0,0);
      bay.box(0,2.62,.02,3.54,4.73,.27,p.sand);
      bay.box(0,2.64,.18,2.76,3.91,.16,p.petrol);
      bay.box(0,2.72,.31,2.51,3.62,.14,p.sea);
      bay.box(0,2.82,.38,.14,3.92,.166,p.teal);
      bay.box(0,3.72,.38,2.61,.14,.167,p.teal);
      bay.box(0,4.95,.37,4.24,.23,.91,p.cream);
    }
    const outer=stall.at(8.66*i,0,0,i);
    outer.box(0,1.1,0,13.71,2.2,.23,p.sand);
    outer.box(0,2.23,0,13.73,.24,.31,p.teal);
    for(let n=-2;n<=2;n++)outer.box(2.42*n,3.66,.08,1.81,2.21,.19,p.sea);
    for(const x of sides){
      const row=stall.at(x*5.69,0,0);
      row.box(0,3.81,0,.16,.21,13.92,p.steel);
      for(const j of [-3.9,0,3.9]){
        row.pole(0,3.37,j,.38,.84,p.light);
        if(i===-1){
          row.pole(0,.74,j,1.39,1.47,p.oak);
          row.pole(0,1.36,j,1.48,.16,p.iron);
        } else {
          crate(row.at(0,0,j));
          crate(row.at(0,1.1,j),1.16,p.timber);
        }
      }
    }
  }
}

export function market(city:Frame){
  textile(city.at(-104,0,2));
  tailoring(city.at(-80,0,2));
  salon(city.at(-53.11,0,2.68));
  homeShop(city.at(-37.45,0,2.68));
  produce(city.at(-104,0,17.87,2));
  restaurant(city.at(-80,0,17.87,2));
  marketHall(city.at(-92,0,41,2));
  const entrance=city.at(-92,0,40.54,2);
  entrance.box(0,6.03,0,10.06,.31,.43,p.gold);
  entrance.sign(0,5.81,.253,8.52,1.24,'LA LONJA',p.iron,p.brass);
  for(const s of sides){
    entrance.box(3.21*s,2.99,0,.33,5.99,.39,p.teal);
    entrance.box(3.21*s,.67,0,.55,1.34,.62,p.cream);
    entrance.pole(s*3.21,6.42,0,.44,.74,p.iron);
    entrance.orb(s*3.21,6.93,0,.59,.59,.59,p.light);
  }
  for (const x of [-111.31,-97.42,-86.34,-73.72,-58.56,-44.71,-31.66]){
    lamp(city.at(x,0,7.52));
    if(x < -65) bench(city.at(x,0,16.04,2));
  }
  for(const s of sides)orangeTree(city.at(-92+s*4.28,0,38.52),false);
}
