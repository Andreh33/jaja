// Prices, capacities and odds are game values. All choices are frozen at
// cast time, including the drag and line used for the entire encounter.
export type FishingGear={rod:number;lure:number;line:number;reel:number;method:number};
export type Fish={species:number;name:string;cm:number;kg:number;price:number;legendary:boolean};
export const methods=[
 {name:'Boile',price:0,description:'Carpas de todos los tamaños',lures:[0]},
 {name:'Spinning',price:0,description:'Siluro, black bass y lucio',lures:[2,3]},
 {name:'Boya',price:0,description:'Lombriz para el barbo',lures:[1]},
 {name:'Plomo a fondo',price:0,description:'Cualquier especie con boile o lombriz',lures:[0,1]},
];
export const rods=[
 {name:'Ribera',price:0,description:'Caña de iniciación · 2,43 m',power:0,range:1,tint:0x10676b},
 {name:'Jara',price:240,description:'Más alcance y mejor clavada',power:.09,range:1.19,tint:0x41699d},
 {name:'Canchales',price:510,description:'Carbono reforzado para grandes capturas',power:.19,range:1.37,tint:0x8c3136},
 {name:'Guadiana',price:990,description:'Acción pesada para el siluro',power:.31,range:1.63,tint:0xa87423},
];
export const lures=[
 {name:'Boile',price:0,description:'Cebo redondo para carpa y fondo'},
 {name:'Lombriz',price:62,description:'Boya y plomo a fondo'},
 {name:'Silicona',price:124,description:'Imitación flexible para spinning'},
 {name:'Cucharilla',price:194,description:'Destellos para atraer depredadores'},
];
export const lines=[
 {name:'Nailon fino',price:0,description:'Resistencia de 4 kg',strength:4,tint:0xe6f8e0},
 {name:'Fluorocarbono',price:175,description:'Resistencia de 9 kg',strength:9,tint:0xd9eeff},
 {name:'Trenzado',price:360,description:'Resistencia de 17 kg',strength:17,tint:0xc2ec99},
 {name:'Trenzado de siluro',price:720,description:'Resistencia de 42 kg',strength:42,tint:0xf4dd87},
];
export const reels=[
 {name:'2500',price:0,description:'Freno básico',gain:1,tint:0x2d3e42},
 {name:'3500',price:195,description:'Recogida un 13 % más rápida',gain:1.13,tint:0x4c6986},
 {name:'5000',price:430,description:'Freno progresivo y 29 % más de recogida',gain:1.29,tint:0x973b3d},
 {name:'8000',price:820,description:'Freno de combate para siluros',gain:1.51,tint:0xb98030},
];
export const species=[
 {name:'Carpa',min:27,max:87,factor:1.84,price:38,pull:.17},
 {name:'Barbo',min:23,max:62,factor:1.14,price:53,pull:.21},
 {name:'Lucio',min:41,max:101,factor:.72,price:68,pull:.38},
 {name:'Siluro',min:175,max:195,factor:.73,price:490,pull:1},
 {name:'Black bass',min:23,max:57,factor:1.59,price:58,pull:.32},
];
export function fishFor(index:number,cm:number,legendary:boolean):Fish|undefined{
 const s=species[index];
 if(!Number.isSafeInteger(index)||!s||!Number.isSafeInteger(cm)||cm<s.min||cm>s.max||typeof legendary!=='boolean')return;
 const kg=Math.round(cm**3*s.factor*.001)/100;
 const price=Math.round(s.price*(.76+1.93*cm/s.max)*(1+.31*cm/s.max))*(legendary?100:1);
 return {species:index,name:s.name,cm,kg,legendary,price};
}
export const basicGear:FishingGear={rod:0,line:0,reel:0,lure:0,method:0};
export function encounter(gear:FishingGear,charge:number,lake:boolean,random:()=>number):Fish{
 const roll=random()+(lake?.04:0);
 const index=gear.method===0?0:gear.method===2?1:
  gear.method===1?(roll<(gear.lure===2?.29:.18)?3:roll<(gear.lure===2?.56:.71)?2:4):
  roll<.109?3:roll<.28?2:roll<.459?4:roll<(gear.lure===1?.83:.639)?1:0;
 const target=species[index];
 const cm=target.min+Math.round((target.max-target.min)*(.19*charge+.81*random()));
 return fishFor(index,cm,random()<.009)!;
}

export type Fight={pressure:number;progress:number;over:number;loose:number};
export function fightStep(state:Fight,gear:FishingGear,fish:Fish,age:number,dt:number,held:boolean,far:number){
 const s=species[fish.species],rod=rods[gear.rod],reel=reels[gear.reel];
 const load=fish.kg*(.39-.16*rod.power)/reel.gain;
 const heavy=fish.species===3;
 const demand=s.pull*(.68+.32*fish.cm/s.max)*(fish.legendary?1.12:1);
 const surge=Math.max(0,Math.sin(age*(3.28+1.27*demand)+fish.species))**3;
 const pull=(.054+.123*demand+(.172+.356*demand)*surge)/(1+rod.power+.17*gear.reel);
 const tension=held?.334+.187*demand:-.645-.094*gear.reel;
 state.pressure=Math.max(0,Math.min(1,state.pressure+dt*(pull+tension)));
 const force=load*(.39+state.pressure+.53*surge);
 const overload=heavy&&gear.line<3&&age>.56||force>lines[gear.line].strength;
 state.over=state.pressure>=.986||overload?state.over+dt:Math.max(0,state.over-3.1*dt);
 state.loose=state.pressure<.09?state.loose+dt:0;
 if(state.over>.284)return overload&&heavy?'Mejora el sedal · Se ha roto':'Se rompió el sedal';
 if(state.loose>1.895)return 'Se soltó el anzuelo';
 if(heavy&&age>1.16&&(gear.rod<2||gear.reel<2))return 'El siluro se escapó · Mejora caña y carrete';
 const gain=held?(.297-.121*pull)*(1+rod.power)*reel.gain/(1+far*.011+.82*demand+(heavy?2.54:0)):
  -(.006+.064*pull+.026*demand);
 state.progress=Math.max(0,Math.min(1,state.progress+dt*gain));
}
