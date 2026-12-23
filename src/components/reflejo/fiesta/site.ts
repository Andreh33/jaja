import type {Part, Place} from '../city';

// Parque del Recinto Ferial, Montijo. ETRS89 29N relative to the district origin.
// Centre of OSM way 686895337, 38.91025 N 6.60483 W. The ride layout is fictional.
export const site={x:4476.63,z:-911.37};
export const feriaPlace:Place={
 id:'vega-local-feria-montijo',zone:'Montijo',name:'Feria de Montijo',
 x:site.x,z:site.z+32,yaw:0,hint:'Recinto ferial · Noria, carrusel, coches de choque y casetas con premio',
};
export const axle={y:16.48,z:-18,r:14,count:16};
export const track={x:22,z:3,w:20,d:13};
export const roundabout={x:-20,z:3,r:7};
export const points={
 wheel:{x:0,z:axle.z+4.3,name:'Subir a la noria',yaw:Math.PI},
 cups:{x:roundabout.x+roundabout.r+1,z:roundabout.z,name:'Subir al carrusel',yaw:Math.PI/2},
 cars:{x:track.x-track.w/2-1.6,z:track.z,name:'Coches de choque',yaw:-Math.PI/2},
 duck:{x:-7.9,z:14.5,name:'Pato dorado',yaw:Math.PI/2},
 hammer:{x:7.9,z:14.5,name:'Martillo de fuerza',yaw:-Math.PI/2},
};
export type Game=keyof typeof points;
export const games=Object.keys(points) as Game[];
export const world=(g:Game)=>({x:site.x+points[g].x,z:site.z+points[g].z,y:.08});
export function fairFixtures(){
 const fixtures:Part[]=[];
 function box(x:number,z:number,w:number,d:number,h:number,ry=0){
  fixtures.push({x:site.x+x,z:site.z+z,w,d,h,y:h/2,ry,color:'#18354d',fixed:true,surface:'steel'});
 }
 for(const s of [-1,1]){
  box(s*5,23,1.2,1.2,7);
  for(const z of [-8,10,19])box(7*s,z,.17,.17,5.6);
  box(12*s,14.5,4,5.5,3.8);
  box(13*s,-8.6,6.1,3.8,3.8);
 }
 box(0,axle.z,10,5.3,3.2);
 for(const side of [-1,1])box(side*10,axle.z,11,3.5,1.4);
 box(track.x,track.z,track.w+.3,track.d+.3,1.02);
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8;
  box(roundabout.x+6.85*Math.sin(a),roundabout.z+6.85*Math.cos(a),2.75,.26,1,a);
 }
 box(roundabout.x,roundabout.z,3,3,5);
 return fixtures;
}