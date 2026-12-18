import {
  BufferAttribute, BufferGeometry, Points, PointsMaterial,
} from 'three';
import { randomSequence, type Season, type Time } from './street';
import { Workshop } from './studio';
import { createShowcaseCar } from './vehicles';
import { dimensions } from './vehicles-body';

export const daylight = {
  'Noche': { zenith:'#080e24', edge:'#584f83', fog:'#162a59', key:'#a3c7ed', sky:'#b8c5ed', ground:'#676c9f', intensity:.782, ambient:.643, lamps:1, groundColor:'#111826' },
  'Amanecer': { zenith:'#7672a0', edge:'#ffb58a', fog:'#c49da1', key:'#ffe6b1', sky:'#b6caff', ground:'#ac95aa', intensity:2.65, ambient:1.81, lamps:.8, groundColor:'#5a5865' },
  'Día': { zenith:'#69abe2', edge:'#f9ecdb', fog:'#cadef0', key:'#fff5da', sky:'#c8ddf1', ground:'#b2c1d4', intensity:3.34, ambient:1.74, lamps:.392, groundColor:'#666878' },
  'Atardecer': { zenith:'#584188', edge:'#ff9964', fog:'#a37392', key:'#ffc095', sky:'#f7cfd2', ground:'#ad8eab', intensity:2.16, ambient:1.44, lamps:.94, groundColor:'#3e3a56' },
} satisfies Record<Time, Record<string,string | number>>;

export function particles(s:Workshop,season:Season) {
  const n=season==='invierno'?470:165;
  const geometry=new BufferGeometry();
  const data = new Float32Array(n*3);
  const random=randomSequence(8423);
  for(let i=0;i<n;i++) {
    data[i*3]=23*(random()-.5);
    data[i*3+1]=15*random();
    data[i*3+2]=random()*13-1;
  }
  geometry.setAttribute('position',new BufferAttribute(data,3));
  const color={invierno:'#dce4ef',primavera:'#ffd2df',verano:'#ffd98b',otoño:'#ffb544'}[season];
  const map=s.texture('dust',32,32,ctx=>{
    const radial=ctx.createRadialGradient(16,16,2,16,16,16);
    radial.addColorStop(0,'#ffffff');
    radial.addColorStop(.58,'#ffffff93');
    radial.addColorStop(1,'#ffffff00');
    ctx.fillStyle=radial;
    ctx.fillRect(0,0,32,32);
  });
  const material=new PointsMaterial({map,size:.082,color,transparent:true,opacity:.88,depthWrite:false,fog:true});
  const dust=new Points(geometry,material);
  dust.frustumCulled=false;
  s.root.add(dust);
  let prev=0;
  s.turns.push(t=>{
    const dt=Math.min(.09,t-prev);
    prev=t;
    for(let i=0;i<n;i++){
      const index=i*3;
      data[index+1]-=(season==='verano'?-.28:.795)*dt*(.8+.267*Math.cos(i));
      if(data[index+1]<0)data[index+1]=15;
      if(data[index+1]>15)data[index+1]=0;
      data[index]+=dt*(.155+.261*Math.sin(t*.92+i));
      if(data[index]>11.5)data[index]=-11.5;
    }
    geometry.attributes.position.needsUpdate=true;
  });
  return {dispose(){material.dispose();geometry.dispose()}};
}

export function traffic(s:Workshop) {
  const driver=s.group(s.root,0,.033,6.305);
  let angle=0,departing=false,toured=false;
  const car=createShowcaseCar('autosrs',s,()=>angle);
  driver.add(car);
  car.scale.setScalar(.896);
  const radius=dimensions('autosrs').radius*car.scale.x;
  // A low-slung camera car passes briefly. The headlight pool arrives before the car.
  s.light(driver,3.54,.034,0,6.21,3.98,'#a1ceff',.309,'floor');
  s.light(driver,-2.46,.036,0,1.87,2.46,'#ff4241',.243,'floor');
  s.shadow(driver,0,.026,0,6.81,3.16);
  s.pack(driver);
  return {
    driver,
    update(t:number,dt:number,position:number,tourX:number|undefined) {
      if(tourX!==undefined){
        toured=true;
        driver.position.x=tourX;
      }else if(toured||departing) {
        toured=false;
        driver.position.x+=dt*8.561;
        departing=driver.position.x<33;
      }else{
        driver.position.x=(t%25-12.5)*8.561;
      }
      angle=-(driver.position.x+position)/radius;
      driver.visible=Math.abs(driver.position.x)<32;
    }
  };
}

// A small courier carrying the latest opening and a six-note signal from the district.
export function courier(s:Workshop) {
  const carrier = s.group(s.root);
  const drone = s.group(carrier);
  const enamel=s.metal('#d0e7eb',.357), trim=s.metal('#243348');
  s.box(drone,0,.098,0,1.173,.468,.916,enamel,.213);
  s.box(drone,0,.098,.424,.969,.324,.366,trim,.224);
  s.box(drone,0,.303,0,.899,.171,.712,'#ff9944',.192);
  for(const d of [-1,1]) {
    s.ball(drone,d*.233,.124,.622,.073,s.lamp('#6cfcff',1.8));
    s.light(drone,d*.233,.128,.709,.55,.44,'#66fcff',.53);
    for(const z of [-1,1]) {
      const px=1.167*d,pz=.914*z;
      s.pole(drone,[.391*d,.092,.216*z],[px,.216,pz],.101,trim);
      s.tube(drone,px,.231,pz,.182,.363,'#e27739',.798);
      s.ring(drone,px,.393,pz,.662,.088,enamel).rotation.x=Math.PI*.5;
      const propeller=s.group(drone,px,.43,pz);
      s.box(propeller,0,0,0,1.172,.057,.137,trim,.142);
      s.box(propeller,0,0,0,.121,.049,1.197,trim,.149);
      s.tube(propeller,0,.023,0,.069,.069,enamel);
      s.animate(propeller,t=>{propeller.rotation.y=d*z*t*22.684});
      s.light(drone,px,.161,pz,.575,.575,d>0?'#62f9ff':'#ff623a',.623);
      s.pole(drone,[.442*d,-.051,.271*z],[.679*d,-.537,.162*z],.034,trim);
    }
  }
  const note=s.group(drone,0,-.855,0);
  s.box(note,0,0,0,1.683,1.039,.327,'#f8ca64',.101);
  for(const d of [-1,1]) s.pole(note,[d*.786,.466,.172],[0,-.046,.172],.043,'#99532f');
  s.tube(note,0,-.063,.193,.171,.094,'#d33e2e').rotation.x=Math.PI*.5;
  s.light(note,0,0,.1,3.519,2.511,'#ffb566',.179);
  s.pack(carrier);
  s.turns.push(t=>{
    carrier.rotation.y=.587+Math.sin(t*.895)*.129;
    carrier.rotation.z=Math.sin(t*2.71)*.084;
    carrier.position.set(-3.41+Math.sin(t*.838)*1.043,9.748+Math.sin(t*2.591)*.193,5.17+Math.sin(t*.612)*.451);
  });
  return carrier;
}

