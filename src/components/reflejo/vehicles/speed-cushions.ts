import {practiceTrack} from './track-ramp';
import {BufferGeometry,Color,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,type Scene} from 'three';

// Gameplay additions along mapped road axes, away from junctions and the
// raised pedestrian crossings on Colón. Entries in metres, yaw in radians.
const locations=[
 // Poniente: shopping street, north boulevard and transverse lanes.
 [-44,12,Math.PI/2,6.52,.046],[45,-31,Math.PI/2,6.52,.046],
 [-65,-9,0,7.36,.047],[25,-51,0,6.09,.047],[66.65,24,0,5.08,.047],
 // Puebla de la Calzada: Carmen Amigo, Constitución, Pozoquebrao,
 // Francisco Pizarro, Calzada Romana, Roble and Alcornoque.
 [2049.45,1288.24,-1.4825],[2311.425,1431.645,-1.4816],[2529.675,1232.605,-1.4811],
 [2688.15,508.48,1.9441],[2822.6,1221.09,-1.4843],[3039.89,604.69,-3.0937],
 [3096.725,1178.73,-1.5071],[3212.345,901.54,.1067],[3312.655,415.87,.0693],
 [3369.05,1195.855,1.6542],[3645.675,1140.735,1.6554],
 // Montijo and the link to Puebla: Paz, Puebla, Colón, Eugenia, Europa.
 [2628.495,-685.405,-.6385],[2775.34,-916.195,-.514],[3110.985,186.01,-.2142],
 [3195.59,-165.305,-.3254],[3438.24,-819.18,-2.8367],
 [3569.005,-429.65,.3271],[3640.545,-166.295,.3498]
];
const halfLength=.69;
const strips=locations.map(([x,z,yaw,width=5.24,y=.02])=>({
 x,z,y,yaw,half:width*.5,s:Math.sin(yaw),c:Math.cos(yaw)
}));
export type Cushion=typeof strips[number];
export function cushionNear(x:number,z:number){
 for(const b of strips)if(Math.abs(x-b.x)<11&&Math.abs(z-b.z)<11)return b;
}
const height=(z:number)=>.089*(1-(z/halfLength)**2);
export function cushionLevel(b:Cushion,x:number,z:number){
 const u=(x-b.x)*b.c-(z-b.z)*b.s;
 const v=(x-b.x)*b.s+(z-b.z)*b.c;
 if(Math.abs(u)>=b.half||Math.abs(v)>=halfLength)return 0;
 return b.y+height(v)*Math.min(1,(b.half-Math.abs(u))*Math.round(b.half*4)/(2*b.half));
}
function mesh(b:Cushion,mat:MeshStandardMaterial){
 const p:number[]=[],c:number[]=[],ids:number[]=[];
 const cols=Math.round(b.half*4),black=new Color(0x282828),yellow=new Color(0xf4b921);
 for(let i=0;i<cols;i++){
  const tint=i%2?black:yellow;
  for(let j=0;j<=10;j++){
   const z=halfLength*(j*.2-1);
   const start=p.length/3;
   for(let side=0;side<2;side++){
    const x=b.half*(2*(i+side)/cols-1);
    const y=height(z)*Math.min(1,(b.half-Math.abs(x))*cols/(2*b.half));
    p.push(x,y+.002,z);
    const k=j===0||j===10?.55:.97;
    c.push(tint.r*k,tint.g*k,tint.b*k);
   }
   if(j)ids.push(start-2,start,start-1,start-1,start,start+1);
  }
 }
 const geometry=new BufferGeometry();
 geometry.setAttribute('position',new Float32BufferAttribute(p,3));
 geometry.setAttribute('color',new Float32BufferAttribute(c,3));
 geometry.setIndex(ids);geometry.computeVertexNormals();
 const m=new Mesh(geometry,mat);
 m.position.set(b.x,b.y,b.z);m.rotation.y=b.yaw;
 m.receiveShadow=true;
 return m;
}
export function speedCushions(scene:Scene){
 const group=new Group(),material=new MeshStandardMaterial({roughness:.92,vertexColors:true});
 group.name='Vegas Bajas · Reductores de velocidad';
 const parts=strips.map(b=>mesh(b,material));
 group.add(...parts);scene.add(group);
 const removeTrack=practiceTrack(scene);
 return {
  racing(on:boolean){group.visible=!on},
  dispose(){removeTrack();group.removeFromParent();for(const m of parts)m.geometry.dispose();material.dispose()}
 };
}
