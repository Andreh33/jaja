// Coordinates are in the same frame as the street map. The paved test
// strip sits between two irrigation ditches, beyond the industrial estate.
export const strip={x:2600,z:1830,half:85,width:9.6,lip:2.48,run:13};
export function practiceSurface(x:number,z:number){
  const u=Math.abs(x-strip.x),v=Math.abs(z-strip.z);
  if(u>=strip.width*.5||v>strip.half)return 0;
  // A pair of symmetric faces. A car can approach from either side.
  const along=Math.max(0,1-v/strip.run);
  const falloff=Math.min(1,(strip.width*.5-u)/1.4);
  return .068+falloff*strip.lip*along*along;
}
export function leavingRamp(x:number,z:number,yaw:number,speed:number,axle:number){
  const facing=Math.sign(speed), dz=facing*Math.cos(yaw);
  const edge=(z-strip.z)*Math.sign(dz);
  return Math.abs(x-strip.x)<3 && Math.abs(dz)>.87 && Math.abs(speed)>8 &&
    edge>=-axle*Math.abs(dz) && edge<0;
}
export const practicePlace={
 id:'vega-local-pista-saltos',zone:'Puebla de la Calzada',name:'Pista de saltos',
 x:strip.x+3.8,z:strip.z-68,yaw:Math.PI,hint:'Pruebas de conducción · Rampa de doble sentido'
};
