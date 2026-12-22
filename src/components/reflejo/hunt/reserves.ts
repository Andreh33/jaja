// Fictional game areas. Each entrance sits on the field side of the
// approach track. Keep grazing and flight paths inside the clear radius.
export const reserves = [
  { name: 'Montijo', x: 3400, z: -1890, radius: 97, sign: { x: 3495, z: -1877 } },
  { name: 'Puebla de la Calzada', x: 2660, z: 1830, radius: 102, sign: { x: 2760, z: 1839 } },
];

export const huntPlaces=reserves.map(({name,sign,x,z},i)=>({
 id:'vega-local-coto-'+i,name:'Coto de caza de '+name,zone:name,
 x:sign.x+2.35,z:sign.z+1.5,yaw:Math.atan2(sign.x-x,sign.z-z),
 hint:'Conejos y perdices · Acepta en el cartel',
}));
