import type {Place} from '../city';
import {market} from '../vega/data';
import {salaWorld,salaYaw} from '../vega/bazar-entrada';
import {feriaPlace} from '../fiesta/site';
import {tunnel} from '../vehicles/wash';
import {seats} from '../terrazas-mesas';
import {practicePlace,strip} from '../vehicles/practice';
import {address,plots} from '../casa/plan';
import {expo} from '../exhibicion';
import {hospital} from '../emergencias/hospital';
import {municipal,caravan} from '../farm/municipal';
import {theatreClue} from '../verbena/compania';

export const sites:Record<string,Place> = {expo,hospital,municipal,caravan};
function add(id:string,name:string,p:Pick<Place,'x'|'z'|'yaw'|'y'>,hint:string,zone='Montijo'){
  sites[id]={...p,id:'vega-vida-'+id,name,zone,hint};
}
const puebla='Puebla de la Calzada';
add('super','Autoservicio de la Vega',market,'Carritos, productos y caja exterior');
add('stall','Mi puesto',{x:2710.6,z:868.7,yaw:0,y:.626},'Abre tu negocio en la plaza',puebla);
add('cafe','El Casino',seats[2],'Pide el menú del día',puebla);
add('night','Guardarropa',{...salaWorld(0,3.8),yaw:salaYaw},'Pulseras y consigna en la discoteca');
add('cars','Ocasión del día',{x:3046.92,z:-702.12,yaw:-.764},'Turismos de segunda mano · Entrega en Autos RS');
add('load','Recogida de mercancía',{x:3145,z:187.4,yaw:-1.55},'Entrega en coche · Sin viaje rápido');
add('itv','ITV del circuito',{...practicePlace,x:strip.x,z:strip.z+67,yaw:0},'Inspección y reparaciones',puebla);
add('wash','Túnel de lavado',tunnel,'Entra con el coche y avanza despacio');
add('fair','Verbena y peñas',feriaPlace,'Fuegos y concurso de puntería');
add('roman','Amnis Callis',{x:6167.52,z:3038.4,yaw:1.04},'Juegos del mercado romano','Barbaño');
add('show','Última función',theatreClue,'Ayuda a la compañía de teatro · Busca la maleta');
add('mayor','El corte de cinta',{x:2694.425,z:895.105,yaw:1.426,y:.626},'Inaugura un banco singular',puebla);
add('rescue','Puesto sanitario',{x:4484.15,z:-880,yaw:.12},'Punto de asistencia de la feria');
add('dispute','La linde de los García',address(3),'Escucha a las dos partes',puebla);
for(let i=0;i<plots.length;i++)sites['visit'+i]=address(i);
export const stops:Place[]=[
 {id:'vega-ruta-casino',zone:puebla,x:2744.63,z:882.82,yaw:-3.11,name:'Reparto · El Casino',hint:'Descarga en la parada'},
 {id:'vega-ruta-estacion',zone:'Montijo',x:5017.13,z:-1277.99,yaw:-2.9,name:'Reparto · Estación',hint:'Descarga junto a la estación'},
 {id:'vega-ruta-molino',zone:'Montijo',x:3305.25,z:-1280.85,yaw:0,name:'Reparto · El Molino',hint:'Descarga en el apeadero'},
];
export function gap(a:Pick<Place,'x'|'z'>,b:Pick<Place,'x'|'z'>){return Math.hypot(a.x-b.x,a.z-b.z)}
export function around(id:string,at:{x:number;z:number;y:number}){
 const s=sites[id];if(!s||Math.abs(at.y-(s.y??0))>3)return false;
 return gap(s,at)<=({itv:14,load:16,cars:18,super:12,night:6,roman:10,stall:4,cafe:2.1,fair:18,rescue:4,dispute:6}[id]??4);
}
