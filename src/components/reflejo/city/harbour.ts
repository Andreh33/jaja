import { Frame, Q, p, sides, stairs, type Paint } from './kit';
import { crate, shed } from './arcade';
import { portCranes } from './gantry';
import { boat } from './rigging';
import { railing, shutter } from './masonry';
import { bench, lamp, planter, umbrella } from './streets';

const zone='Ribera';

function container(f:Frame,paint:Paint){
  const skin:Paint=['steel',paint[1]];
  const shell=f.box(0,1.61,0,3.376,3.217,8.607,skin);
  for(const s of sides){
    const plating=f.trimOn(shell).at(1.688*s,0,0,s);
    for(const z of [-2.129,2.129])plating.box(z,1.665,.036,4.104,3.073,.088,skin,{shape:'pickets'});
    plating.box(0,.177,.045,8.773,.164,.147,p.lead);
    plating.box(0,3.067,.049,8.791,.137,.157,p.lead);
    const door=f.at(.811*s,0,4.367);
    const latch=door.box(0,1.639,0,1.584,2.933,.151,skin);
    const hardware=door.trimOn(latch);
    for(const y of [.51,1.113,1.721,2.316,2.832])hardware.box(0,y,.094,1.351,.121,.133,skin);
    for(const i of sides){
      hardware.box(i*.351,1.646,.179,.048,2.823,.097,p.lead);
      for(const y of [.23,1.072,2.983])hardware.box(i*.351,y,.201,.137,.092,.121,p.zinc);
    }
    hardware.box(.109,1.228,.241,.707,.067,.067,p.nickel);
    for(const i of sides)f.box(s*1.72,1.611,i*4.299,.187,3.272,.199,p.ironBlue);
  }
  f.box(0,3.239,0,3.548,.147,8.721,skin);
}

function breakwater(f:Frame){
  f.visit('espigon','Paseo del Espigón',zone,'El velero descansa en su cuna, frente a la fila de casetas.',undefined,-2.14,8.52);
  for(const x of [-15,-7,7,15]){
    const hut=f.at(x,0,-12.43);
    const trimColor=x>0?p.teal:p.coral;
    shed(hut,6.76,7.33,3.27,p.chalk,trimColor);
    const facade=hut.box(0,1.63,3.56,6.54,3.27,.23,p.putty);
    const wainscot=hut.trimOn(facade);
    wainscot.box(0,.337,3.606,6.623,.663,.316,p.curb);
    wainscot.box(0,.698,3.64,6.681,.089,.363,trimColor);
    const door=hut.box(0,1.424,3.724,2.379,2.843,.261,trimColor);
    const frame=hut.trimOn(door);
    frame.box(0,1.39,3.871,2.157,2.748,.074,p.timber);
    frame.box(0,1.416,3.917,.057,2.777,.077,p.walnut);
    for(const i of sides){
      const window=hut.at(2.237*i,1.941,3.689);
      window.box(0,0,0,1.316,1.417,.159,p.oak);
      window.box(0,0,.108,1.139,1.248,.112,p.sea,{opaque:true});
      const sash=window.trimOn(facade);
      sash.box(0,0,.194,.047,1.286,.072,p.white);
      sash.box(0,0,.194,1.189,.068,.071,p.white);
      sash.box(0,-.741,.136,1.567,.114,.411,p.cornice);
      frame.pole(.527*i,2.166,3.964,.628,.073,p.brass,{rx:Q});
      frame.pole(.527*i,2.166,4.009,.489,.073,p.glass,{rx:Q,opaque:true});
      frame.box(.112*i,1.064,3.983,.039,.423,.177,p.bronzeDark);
    }
    const vent=hut.box(0,3.587,3.623,1.233,.386,.267,p.iron);
    shutter(hut.trimOn(vent).at(0,3.59,3.741),1.221,.362,p.verdigris,3);
    bench(hut.at(0,0,5.56));
  }
  boat(f.at(0,0,-1.91,1),p.coral);
  for (const x of [-19.2,-11.2,11.2,19.2])lamp(f.at(x,0,-4.58));
}

function silos(f:Frame){
  f.visit('silos','Silos de la Sal',zone,'Dos cilindros blancos y una pasarela señalan la salida del cargadero.',undefined,0,9.4);
  for(const x of sides){
    const tower=f.at(x*7.56,0,-10.51);
    tower.pole(0,.61,0,12.33,1.22,p.stone);
    const wall=tower.pole(0,10.22,0,11.75,18.05,p.putty,{shape:'disc'});
    const seam=tower.trimOn(wall);
    seam.pole(0,1.267,0,12.001,.206,p.lead,{shape:'disc'});
    for(let i=0;i<16;i++){
      const a=i*Q*.25;
      seam.box(5.879*Math.sin(a),10.215,5.879*Math.cos(a),.089,17.955,.121,p.dressed,{ry:a});
    }
    for(let i=0;i<4;i++)tower.pole(0,4.69+i*4.45,0,11.89,.181,p.lead,{shape:'disc'});
    tower.pole(0,15.87,0,11.937,1.619,p.red,{shape:'disc'});
    tower.box(0,20.72,0,12.59,3.13,12.59,p.zinc,{shape:'cone'});
    tower.pole(0,22.64,0,1.46,1.22,p.iron);
    const plate=tower.sign(0,10.21,5.99,3.978,2.164,x===1?'02':'01',p.ironBlue);
    tower.trimOn(plate).box(0,10.213,5.859,4.113,2.306,.254,p.lead);
    tower.box(0,2.49,5.95,4.74,4.98,1.44,p.zinc);
    const door=tower.box(0,2.258,6.834,3.219,4.493,.49,p.iron);
    const ribs=tower.trimOn(door);
    for(const y of [1.124,3.319])ribs.box(0,y,7.079,3.108,2.115,.137,p.lead,{shape:'louver'});
    ribs.box(0,.147,7.142,3.127,.187,.219,p.ironBlue);
    ribs.box(0,4.771,6.898,3.664,.199,1.672,p.ironBlue,{rx:.122});
    ribs.box(0,4.611,7.357,.981,.085,.131,p.light);
    for(const i of sides){
      const ladder=tower.pole(6.063*x,9.634,.452*i,.085,18.967,p.lead);
      const rail=tower.trimOn(ladder,'medium');
      for(let j=0;j<7;j++)rail.box(6.061*x,1.792+2.759*j,.181*i,.547,.077,.799,p.zinc);
      if(i===1)for(let k=0;k<8;k++)rail.box(6.161*x,1.487+k*2.39,0,2.126,.063,.95,p.ironBlue,{shape:'pickets',rz:Q});
    }

    for(const y of [2.83,6.34,10.29,13.94]){
      tower.box(5.71*x,y,0,1.31,.17,3.24,p.steel);
      const rail=tower.box(6.33*x,y+.852,0,.102,.107,3.227,p.ochre);
      railing(tower.trimOn(rail).at(6.321*x,y+.021,0,x),3.161,.812,9);
    }
  }
  f.box(0,18.79,-10.25,15.01,.39,3.62,p.steel);
  for(const s of sides){
    const bridge=f.box(0,19.902,-10.25+s*1.66,15.011,.092,.114,p.ochre);
    railing(f.trimOn(bridge).at(0,18.943,-10.25+s*1.66),14.989,.935,47);
  }
}

function slipway(f:Frame){
  f.visit('varadero','Varadero del Sur',zone,'La escalera del varadero sube hasta la cubierta del velero.',undefined,0,7.4);
  boat(f.at(0,0,-8.43),p.teal,true);
  const start=f.city.parts.length;
  stairs(f.at(4.21,0,-.43),2.72,3.17,11,5.61,p.salt);
  const landing=f.box(3.97,3.016,-7.46,3.19,.3,2.87,p.salt);
  const a=f.trimOn(landing);
  railing(a.at(5.518,3.154,-7.495,1),2.73,.904,8);
  f.box(5.501,2.543,-3.228,.086,.093,6.444,p.ironBlue,{rx:.511,solid:false});
  for(let i=0;i<11;i++){
    const step=f.trimOn(f.city.parts[start+i]);
    step.box(4.21,.214+i*.288,-.496-i*.509,2.736,.073,.11,p.curb);
    if(i%2===0)f.box(5.501,.758+i*.288,-.538-i*.509,.064,.911,.073,p.iron);
  }
  for(const i of [-1,0,1])crate(f.at(-6,0,-4.33+i*1.41),1.31);
}

export function harbour(city:Frame){
  breakwater(city.at(-92,0,92,2));
  slipway(city.at(45.65,0,91,2));
  silos(city.at(94.68,0,92,2));
  portCranes(city);
  for(const x of [51.64,56.2]){
    container(city.at(x,0,74.55),x<53?p.petrol:p.ochre);
    if(x>53)container(city.at(x,3.36,74.55),p.red);
  }
  for(const x of [104,108,112]) container(city.at(x,0,74.67,2),x===108?p.teal:p.sun);
  for(const s of sides){
    for(const z of [69.84,82.08,96.34,111.02]){
      lamp(city.at(s*19.7,0,z));
      bench(city.at(s*17.82,0,z,-s));
    }
    planter(city.at(13.71*s,0,74.2,1),11.98,p.sand);
    for(const x of [10.26,16.89])umbrella(city.at(s*x,0,106.34),p.sage);
  }
}
