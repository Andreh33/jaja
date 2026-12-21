import { quality, shades } from './lounge';
import { sportsCourt } from './sports';
import { ridingSchool } from './ranch';
import { academy } from './academy';
import { Frame, p } from './kit';
import { arcade } from './arcade';
import { bench, lamp } from './streets';


const zone='Mirador';

function terraces(f:Frame,shade:boolean){
  if(shade)f.business('levante',zone,'Prueba el paso entre muestrarios y descubre la pérgola de lamas móviles en la azotea.','toldos-noa');
  else f.business('ventana',zone,'Una cocina abierta, dos maquetas en el escaparate y un mirador con piscina sobre la terraza.','quality-homes');
  const roof=arcade(f,{motif:shade?'sails':'terrace',brand:shade?'toldos-noa':'quality-homes',
    width:14.83,depth:20.9,party:shade?-1:1,paint:p.white,tile:shade?p.iron:p.teal,
    label:shade?'TOLDOS NOA':'QUALITY HOMES CR',upper:shade?1:2});
  if(shade)shades(f,roof);
  else quality(f,roof);
}

export function mirador(city:Frame){
  ridingSchool(city.at(-92,0,-41.24));
  academy(city.at(-45.72,0,-40.68));
  terraces(city.at(37.32,0,-39.62),false);
  terraces(city.at(53.82,0,-39.62),true);
  sportsCourt(city.at(92,0,-40.49));
  // Benches face the boulevard without stealing the pedestrian crossings,
  // the clearance of the terrace stairs or the sightline to the shops.
  for (const [light,seat] of [[-112,-114.51],[-73,-75.51],[-60,-57.47],[-31,-33.51],
    [30,32.53],[58,59.86],[77,74.49],[109,106.49]]){
    lamp(city.at(light,0,-36.81));
    bench(city.at(seat,0,-35.89));
  }
}
