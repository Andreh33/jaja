import { Frame, Q, p, sides, type Paint } from './kit';
import { exhibit, marquee, post, railLight } from './letterpress';
import { casement } from './houses';
import { merchandise } from '../vehicles';

const black:Paint=['steel','#1a1b20'];
const red:Paint=['steel','#ad321e'];
const orange:Paint=['steel','#ed5b1d'];
const yellow:Paint=['lime','#bc8735'];
const ochre:Paint=['lime','#dba85f'];
const brick:Paint=['lime','#b84f34'];
const id='monopatinmonkey';

function gate(f:Frame,s:number){
  const inset=f.box(0,2.053,0,3.349,4.114,.677,black);
  const a=f.trimOn(inset);
  a.box(0,.419,.253,3.453,.817,.298,black);
  for(let i=-6;i<=6;i++)a.box(i*.242,2.23,.412,.129,3.582,.138,i===-6?s>0?red:orange:p.ironBlue);
  a.box(0,3.819,.493,3.073,.099,.085,orange);
  for(const x of sides){
    a.box(x*1.52,2.103,.54,.129,3.721,.157,black);
    a.box(x*1.525,2.31,.629,.039,2.91,.039,orange);
  }
  f.box(0,2.167,.433,2.573,1.589,.242,black);
  exhibit(f.at(0,2.167,.652),id,s===-1?0:1,2.408,1.461,black);
}

function flowerpot(f:Frame){
  const planter=f.pole(0,.419,0,.574,.829,p.timber);
  const wood=f.trimOn(planter);
  for(const y of [.178,.624,.806])wood.pole(0,y,0,.601,.062,p.oak);
  for(let i=0;i<5;i++){
    const a=Q*.8*i;
    wood.orb(.193*Math.sin(a),1.166+.056*(i%3),.196*Math.cos(a),.11,.107,.116,p.coral);
  }
  f.orb(0,.914,0,.769,.58,.779,p.leaf,{foliage:'pot'});
}

function apartment(f:Frame,s:number){
  const floor=f.box(0,1.467,-4.819,9.899,4.468,9.658,yellow);
  const wall=f.trimOn(floor);
  wall.box(0,0,-4.786,9.899,.622,9.705,yellow);
  wall.box(0,.613,.037,9.899,.947,.221,ochre);
  wall.box(0,3.676,.122,9.899,.227,.361,p.cornice);
  const bay=f.box(-s*2.347,2.218,.678,5.292,2.989,1.472,brick);
  const detail=f.trimOn(bay);
  detail.box(-s*2.348,3.679,.658,5.332,.138,1.574,ochre);
  detail.box(-s*2.317,.832,.931,5.316,.171,1.011,yellow);
  detail.box(-s*4.829,2.194,1.446,.194,2.857,.128,ochre);
  detail.box(-s*.078,2.194,1.446,.194,2.857,.128,ochre);
  casement(f.at(-s*2.524,2.521,1.383),2.412,1.347,black,4);
  casement(f.at(s*2.481,2.063,.044),2.567,1.942,black,s+2);
  for(const x of sides)casement(f.at(x*2.031,2.069,-9.659,2),1.821,1.779,black,x+3);
  const roof=f.box(0,3.832,-4.706,9.898,.277,10.103,p.dust);
  const shade=f.trimOn(roof);
  shade.box(0,3.992,.341,9.891,.221,.371,p.limestone);
  shade.box(0,4.118,.347,9.884,.056,.473,p.lead);
}

function returnGlass(f:Frame,s:number){
  const slider=f.box(s*4.423,2.012,.013,4.641,3.297,.106,p.mirror);
  const frame=f.trimOn(slider);
  for(const i of [-1,0,1])frame.box(s*4.42+i*2.284,2.021,.067,.102,3.316,.144,black);
  frame.box(s*4.414,.236,.153,4.668,.458,.516,p.limestone);
  frame.box(s*4.414,.148,.367,4.691,.089,.224,black);
  frame.box(s*4.414,3.674,.093,4.708,.179,.231,black);
  const glass=f.box(s*1.854,2.063,-.61,.083,3.259,1.426,p.mirror,{ry:-s*.326});
  const rail=f.trimOn(glass);
  rail.box(s*1.87,.276,-.613,.128,.339,1.478,p.limestone,{ry:-s*.326});
  rail.box(s*1.633,2.057,-1.283,.093,3.265,.127,black);
  rail.pole(s*1.57,1.457,-1.081,.049,.628,p.nickel);
  rail.box(s*1.978,3.697,-.716,.156,.198,1.54,black,{ry:-s*.326});
  const kiosk=f.at(3.128*s,0,.163);
  if(s<0)flowerpot(kiosk.at(0,0,.707));
  else{
    kiosk.sign(0,1.977,.147,1.866,.337,'REPARACIÓN',black,p.ivory);
    kiosk.sign(0,1.549,.147,1.866,.341,'RECAMBIOS',black,p.ivory);
  }
}

function canopy(f:Frame){
  const sign=f.box(0,4.497,.151,19.914,1.677,.584,black);
  const metal=f.trimOn(sign);
  metal.box(0,5.328,.344,20.023,.102,.434,p.iron);
  metal.box(0,3.741,.371,19.935,.134,.211,black);
  for(const s of sides){
    const ceiling=f.box(s*4.952,4.171,-4.867,9.912,.224,9.732,p.dressed);
    const spots=f.trimOn(ceiling);
    for(let i=0;i<9;i++){
      spots.pole(2.456*s,4.037,-.411-i*1.038,.232,.057,black);
      spots.pole(2.456*s,4.008,-.411-i*1.038,.188,.027,p.light);
    }
    spots.box(1.491*s,4.024,-4.81,.079,.081,9.403,['light','#516fb9']);
    const back=f.box(s*5.721,2.082,-9.649,8.392,4.174,.397,p.slate);
    f.trimOn(back).box(s*5.714,.318,-9.443,8.417,.611,.156,black);
    f.box(s*9.739,2.227,-4.884,.367,4.481,9.847,p.ash);
    gate(f.at(s*8.199,0,.063),s);
    returnGlass(f,s);
    const rear=f.at(s*6.582,0,-9.282);
    exhibit(rear.at(0,2.319,0),id,s===-1?2:3,2.735,1.944,orange);
    railLight(f.at(0,4.03,-2.31-5*(s+1)*.5),12.852,6);
    linearSide(f.at(9.947*s,0,-4.76,s));
    const vent=f.box(5.434*s,5.75,.163,1.921,.579,.132,black);
    const grille=f.trimOn(vent);
    grille.box(5.434*s,5.762,.279,1.878,.46,.171,p.lead,{shape:'louver'});
    grille.pole(4.979*s,6.097,.173,.089,9.971,black,{rz:Q});
    grille.pole(4.979*s,6.187,.184,.039,9.972,black,{rz:Q});
    apartment(f.at(4.948*s,4.986,0),s);
    const lamp=f.box(2.851*s,5.549,.783,.114,.118,.886,black,{rx:-.211});
    const housing=f.trimOn(lamp);
    housing.box(2.851*s,5.593,1.252,.566,.267,.209,black,{rx:-.581});
    housing.box(2.851*s,5.492,1.308,.452,.093,.132,p.light,{rx:-.581});
  }
  f.pave(0,-.038,4.053,1.113,black,.113);
  f.pave(0,-.441,3.799,1.059,p.curb,.124);
  f.pave(0,-1.881,2.371,.891,p.oak,.147);
  f.box(0,3.891,-9.649,3.289,.411,.399,p.ash);
  marquee(f.at(0,4.604,.737),id,'MONOPATÍN MONKEY',5.786,2.036,black,false);
  const pennant=f.at(-4.814,0,1.117);
  const mast=pennant.pole(0,1.788,0,.067,3.573,black);
  const flag=pennant.trimOn(mast);
  flag.pole(0,.142,0,.772,.21,black);
  flag.pole(0,.275,0,.312,.107,p.lead);
  flag.box(.444,2.02,0,.891,2.591,.049,['cloth','#402d2f'],{rz:.033});
  flag.orb(.417,3.283,0,.876,.717,.053,['cloth','#402d2f']);
  pennant.sign(.419,2.943,.042,.818,.809,'MONKEY',black,p.white).brand=id;
  pennant.sign(.457,2.093,.052,.749,.223,'TALLER',black,p.white);
}

function linearSide(f:Frame){
  const board=f.box(0,2.765,.153,8.334,2.023,.147,black);
  const folds=f.trimOn(board);
  for(let i=-8;i<=8;i++)folds.box(i*.443,2.77,.231,.151,1.513,.091,i<4?red:orange,{rz:-.434});
  f.sign(0,2.79,.357,5.06,.841,'TALLER',black,p.ivory);
}

function booth(f:Frame,s:number){
  const pad=f.box(0,.308,0,5.497,.612,3.185,p.curb);
  const bands=f.trimOn(pad);
  bands.box(0,.627,0,5.634,.139,3.314,black);
  const backdrop=f.box(0,2.491,-1.543,5.475,3.932,.337,black);
  const lines=f.trimOn(backdrop);
  lines.box(0,4.387,-.339,5.521,.167,2.749,black);
  lines.box(0,4.361,1.047,5.58,.113,.111,orange);
  for(const x of sides){
    const support=f.box(x*2.574,2.526,.817,.193,3.617,.187,black);
    f.trimOn(support).box(x*2.574,2.398,.917,.056,3.201,.055,orange);
  }
  f.sign(0,3.324,-1.331,4.391,.677,s===-1?'MANTENIMIENTO':'PRUEBAS',black,p.white);
  const seat=f.box(0,1.199,-.357,4.683,.187,1.103,p.timber);
  const frame=f.trimOn(seat);
  for(const i of sides){
    frame.box(i*1.771,.901,-.356,.209,.512,.987,black);
    frame.box(i*1.771,1.845,-.778,.146,1.204,.167,black);
    frame.box(0,1.867+i*.231,-.819,4.666,.307,.157,p.oak);
  }
}

export function ridingPark(f:Frame){
  f.business('curva','Naves','Prueba el circuito de patinetes, entra en el taller y fíjate en el puesto de mantenimiento.',id,0,6.6);
  f.pave(0,-12.63,42.01,30,p.road,.064).map='calzada';
  f.pave(0,-12.63,40.31,28.31,p.salt,.081).map='losa';
  f.pave(0,-7.696,23.357,14.157,p.asphalt,.085).map='calzada';
  for(const s of sides){
    const side=f.at(11*s,0,-7.47);
    for(let i=0;i<11;i++){
      const h=.186+i*.29;
      const strip=side.box((2.61+i*.54)*s,h/2,0,12.32,h,.54,i%3?p.stone:p.terracotta,
        {ry:-s*Q,tread:i===0?.105:.29});
      const paint=side.trimOn(strip);
      paint.box((2.382+i*.54)*s,h-.016,0,.108,.042,12.288,i%3?black:orange);
    }
    for(const i of [-1,0,1])side.box(s*8.384,2.269,i*4.1,.19,4.61,.21,black);
    side.box(s*8.384,4.56,0,.26,.23,12.68,orange);
    side.pole(-8.74*s,.86,0,.164,13.71,p.steel,{rx:Q});
    for(const i of [-1,0,1])side.pole(-8.74*s,.44,i*6.31,.133,.88,p.steel);
    const grind=side.box(-3.22*s,.49,-1,1.47,.97,9,p.curb);
    const edge=side.trimOn(grind);
    edge.box(-3.22*s,.921,-1,1.57,.156,9.12,black);
    for(const i of sides){
      edge.box(-3.22*s+.733*i,.614,-1,.094,.151,9.08,orange);
      edge.pole(-3.22*s+.734*i,1.01,-1,.095,9.089,p.zinc,{rx:Q});
    }
    side.pole(8.67*s,4.82,-15,.23,9.64,black);
    side.box(8.67*s,9.54,-15,3.1,1.01,.26,p.light,{rx:.34});
    booth(side.at(3.21*s,0,-11.621),s);
    for(const x of [1.874,2.63,5.446,10.586,10.973])f.pave(s*x,-7.735,.095,13.336,x===2.63||x===10.586?orange:p.chalk,.104);
    for(let i=0;i<7;i++){
      const gate=f.at(s*4.134,0,-2.164-i*1.763);
      for(const j of sides)gate.pave(j*.412,0,.982,.123,i%3?p.chalk:orange,.111,j*.639*s);
    }
  }
  const store=f.at(0,0,-15.88);
  store.pave(0,-4.768,19.38,9.574,p.timber,.092).map='cubierta';
  canopy(store);
  post(f.at(4.977,0,1.309),id,'MONOPATÍN MONKEY',2.341,2.27,black,true);
  merchandise(store,id);
}
