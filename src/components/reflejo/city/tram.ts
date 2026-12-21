import { Frame, Q, p, sides, stairs, trim, type Paint } from './kit';
import { arc, cornice, ironSconce, pilaster, plinth, stroke } from './masonry';
import { bench, cypress, lamp } from './streets';

const enamel={map:'esmalte'} as const;
const yellow:Paint=['steel','#c58a39'];

function truck(f:Frame) {
  const carrier=f.box(0,.449,0,2.994,.329,2.019,p.iron);
  const a=f.trimOn(carrier);
  for(const s of sides){
    a.box(0,.493,1.228*s,2.802,.126,.112,p.steel);
    a.box(0,.422,1.228*s,1.281,.073,.204,p.lead);
    a.box(0,.308,1.228*s,.914,.062,.141,p.lead);
    for(const i of sides){
      const hub=f.at(.653*i,0,1.137*s,s<0?2:0);
      const steel=hub.pole(0,.419,0,.756,.237,p.iron,{rx:Q});
      const flange=hub.trimOn(steel);
      flange.pole(0,.419,.101,.733,.123,p.lead,{rx:Q});
      flange.pole(0,.419,.152,.582,.095,p.iron,{rx:Q});
      flange.pole(0,.419,.196,.413,.054,p.steel,{rx:Q});
      flange.pole(0,.419,.244,.191,.064,p.nickel,{rx:Q});
    }
  }
}

function windowBay(f:Frame,w:number){
  const window=f.box(0,2.78,0,w,1.487,.073,p.mirror);
  const a=f.trimOn(window);
  // Upper panes are sliding lights. Pulls belong to the lower oak sash.
  for(const y of [2.089,3.126,3.489])a.box(0,y,.048,w,.083,.158,p.timber);
  for(const i of sides){
    a.box((w*.5-.043)*i,2.786,.044,.077,1.416,.149,p.oak);
    a.box((w*.5-.098)*i,2.643,.12,.028,1.024,.029,p.walnut);
  }
  a.box(0,2.118,.143,.232,.029,.079,p.bronzeDark);
  a.box(0,3.283,.072,.062,.371,.097,p.timber);
  a.box(0,3.073,.081,w-.146,.026,.097,p.maple);
}

function sidePanel(panel:Frame){
  const rail=panel.box(0,1.313,0,10.433,1.003,.161,yellow,enamel);
  const profile=panel.trimOn(rail);
  profile.box(0,.872,.063,10.465,.074,.124,p.bronzeDark);
  profile.box(0,1.012,.076,10.468,.051,.123,p.ivory);
  profile.box(0,1.823,.036,10.448,.153,.192,p.walnut);
  profile.box(0,1.883,.021,10.441,.067,.232,p.bronzeDark);
  for(let i=-5;i<=5;i++){
    const x=i*.89;
    for(const y of [1.052,1.761])profile.pole(x,y,.131,.034,.033,p.bronzeDark,{rx:Q});
  }
  panel.box(0,1.974,.043,10.48,.117,.271,p.timber);
  for(let i=-3;i<=3;i++)windowBay(panel.at(i*1.472,0,0),1.413);
  for(let i=-4;i<=3;i++){
    const x=(i+.5)*1.472;
    const mullion=panel.box(x,2.745,.022,.102,1.837,.178,p.timber);
    panel.trimOn(mullion).box(x,2.745,.104,.049,1.621,.037,p.oak);
  }
  const header=panel.box(0,3.752,0,16.527,.444,.241,p.putty);
  const gutter=panel.trimOn(header);
  gutter.box(0,3.617,.091,16.522,.069,.168,p.bronzeDark);
  gutter.box(0,3.859,.122,16.625,.058,.162,p.walnut);
  gutter.box(0,3.941,.046,16.688,.119,.312,p.lead);
  const sign=panel.sign(0,1.424,.169,5.198,.534,'ALAMEDA  •  PUERTO',p.ironBlue,p.ivory);
  panel.trimOn(sign).box(0,1.423,.134,5.278,.609,.103,p.bronze);
  for(const x of sides){
    const landing=panel.at(x*7.611,0,0);
    landing.box(0,1.387,0,1.341,1.125,.151,yellow,enamel);
    landing.box(0,1.973,.038,1.357,.123,.218,p.timber);
    windowBay(landing,1.343);
    const post=panel.box(x*6.955,2.191,0,.137,2.786,.229,p.timber);
    const handle=panel.trimOn(post);
    handle.box(x*6.739,1.894,.181,.052,1.926,.056,p.bronze);
    for(const y of [.952,2.825])handle.box(x*6.857,y,.143,.255,.049,.107,p.bronze);
    const step=panel.at(x*6.073,0,1.51);
    stairs(step,1.97,.821,3,1.45,p.iron);
    const lip=step.trimOn(post);
    for(let i=0;i<3;i++)lip.box(0,.799-i*.273,-1.013+i*.483,1.976,.037,.119,p.ochre);
    for(let i=0;i<2;i++)lip.box(i*.106*x,1.392,-1.677,.106,1.031,.137,p.ironBlue);
  }
}

function cab(c:Frame,end:number){
  const face=c.box(0,1.417,0,2.965,1.109,.219,yellow,enamel);
  const a=c.trimOn(face);
  a.box(0,1.974,.062,3.173,.132,.308,p.walnut);
  a.box(0,.927,.081,3.165,.079,.231,p.timber);
  a.box(0,1.071,.088,3.131,.046,.128,p.putty);
  c.box(0,.758,.119,3.293,.186,.421,p.iron);
  c.box(0,.651,.406,.567,.26,.45,p.iron);
  const sign=c.box(0,3.735,0,3.18,.456,.416,p.cream);
  c.trimOn(sign).box(0,3.653,.232,3.199,.068,.084,p.bronzeDark);
  c.sign(0,3.693,.323,2.101,.439,end===1?'04   ALAMEDA':'04   PUERTO',p.iron,p.ivory);
  c.pole(0,1.444,.157,.394,.156,p.iron,{rx:Q});
  c.pole(0,1.444,.227,.332,.091,p.nickel,{rx:Q});
  c.pole(0,1.444,.281,.247,.044,p.light,{rx:Q});
  for(let j=-1;j<=1;j++){
    windowBay(c.at(.976*j,0,0),.949);
  }
  for(const j of sides){
    c.box(1.472*j,2.647,.035,.16,1.648,.15,p.oak);
    const signal=c.pole(1.164*j,1.373,.142,.144,.123,j===1?p.red:p.ivory,{rx:Q});
    c.trimOn(signal).pole(1.164*j,1.373,.133,.188,.072,p.steel,{rx:Q});
    a.box(1.358*j,2.623,.167,.051,1.009,.034,p.bronzeDark,{rz:.098*j});
  }
  const desk=c.box(0,1.578,-.342,2.186,.698,.561,p.walnut);
  const controls=c.trimOn(desk);
  controls.box(0,1.96,-.357,2.247,.103,.621,p.timber);
  for(let i=-3;i<=3;i++){
    controls.pole(i*.285,2.047,-.413,.155,.076,i===1?p.red:p.nickel);
    controls.pole(i*.285,2.098,-.413,.137,.037,p.iron);
  }
}

function interior(f:Frame){
  for(const s of sides){
    const back=f.at(0,0,1.221*s,s>0?2:0);
    const seat=back.box(0,1.116,.162,9.816,.406,.592,p.walnut);
    const planks=back.trimOn(seat);
    for(let i=0;i<5;i++){
      planks.box(0,1.342,-.11+.133*i,9.824,.08,.113,p.oak);
      planks.box(0,1.408+i*.123,-.051,9.831,.109,.064,p.oak,{rx:-.138});
    }
    const spine=back.box(0,1.658,-.13,9.819,.687,.124,p.timber);
    const steel=back.trimOn(spine);
    for(let i=-4;i<=4;i++)steel.box(i*1.109,1.663,-.027,.049,.649,.064,p.ironBlue);
    const rail=back.pole(0,3.283,.695,.058,9.794,p.bronze,{rz:Q});
    const loops=back.trimOn(rail);
    for(let i=-3;i<=3;i++){
      const x=i*1.347;
      loops.box(x,3.169,.695,.043,.287,.036,p.russet);
      loops.box(x,3.041,.695,.196,.057,.058,p.walnut);
    }
    for(const x of [-4.848,0,4.848])back.pole(x,2.743,.694,.058,2.498,p.bronze);
  }
  for(const x of [-6,-3,0,3,6]){
    f.pole(x,3.943,0,.294,.164,p.bronzeDark);
    f.orb(x,3.811,0,.316,.231,.316,p.light);
  }
}

function tram(f:Frame){
  f.box(0,.484,0,15.77,.341,2.517,p.iron);
  f.box(0,.726,0,16.74,.19,3.04,p.oak,{map:'cubierta'});
  for(const s of sides){
    truck(f.at(4.933*s,0,0));
    sidePanel(f.at(0,0,1.46*s,s===1?0:2));
    cab(f.at(8.27*s,0,0,s),s);
    const vent=f.box(0,4.247,s*.781,13.964,.212,.212,p.ironBlue);
    const ridge=f.trimOn(vent);
    for(let i=-6;i<=6;i++)ridge.box(1.048*i,4.272,s*.882,.061,.317,.153,p.iron);
  }
  interior(f);
  f.box(0,4.034,0,17.42,.22,3.651,p.verdigris);
  f.box(0,4.408,0,14.116,.173,2.043,p.zinc);
  f.box(0,4.667,0,2.324,.439,1.339,p.iron);
  // A pair of rhombus current collectors, insulators and contact bows.
  for(const s of sides){
    const bow=f.at(0,0,s*.457);
    for(const x of sides)for(const y of sides){
      bow.box(x*.915,5.974+y*.614,0,2.193,.067,.081,p.iron,{rz:-x*y*.603});
    }
    for(const x of sides){
      bow.pole(x*1.824,5.975,0,.193,.181,p.lead,{rx:Q});
      bow.pole(x*.674,4.797,0,.217,.306,p.ivory);
    }
  }
  f.box(0,7.169,0,.736,.073,2.176,p.iron);
}

function canopy(f:Frame){
  const roof=f.box(0,4.849,-3.22,5.184,.149,7.331,p.verdigris);
  const rafters=f.trimOn(roof);
  for(let j=-3;j<=3;j++)rafters.box(.775*j,4.691,-3.226,.114,.217,7.356,p.ironBlue);
  for(const z of [-5.976,-2.36]){
    const shaft=f.pole(1.977,2.389,z,.194,4.777,p.ironBlue);
    const brace=f.trimOn(shaft);
    brace.pole(1.977,.36,z,.393,.739,p.iron);
    brace.pole(1.977,4.37,z,.328,.429,p.verdigris);
    brace.box(1.075,4.037,z,2.085,.106,.133,p.ironBlue,{rz:-.551});
    brace.box(1.976,4.039,z-.65,.117,.097,1.774,p.ironBlue,{rx:.719});
  }
}

function fanlight(f:Frame){
  const count=21,d=Math.PI/count,r=6.473;
  for(let i=0;i<count;i++){
    const a=d*(i+.5);
    const stone=f.box(-r*Math.cos(a),r*Math.sin(a),0,2*r*Math.tan(d/2)+.037,.34,.682,p.ironBlue,{rz:Q-a});
    const iron=f.trimOn(stone);
    iron.box(-6.629*Math.cos(a),6.629*Math.sin(a),.247,2*6.646*Math.tan(d/2),.081,.293,p.verdigris,{rz:Q-a});
    if(i>2&&i<count-3)iron.pole(-r*Math.cos(a),r*Math.sin(a),.367,.081,.069,p.bronze,{rx:Q});
  }
  const base=f.box(0,3.767,.471,13.426,.137,.302,p.ironBlue);
  const tracery=f.trimOn(base);
  const center=tracery.at(0,3.811,.01);
  arc(center,4.989,2.513,.019,.081,.149,p.verdigris,22);
  arc(center,1.142,.654,.011,.079,.154,p.patina,9);
  for(let j=1;j<12;j++){
    const angle=Math.PI*j/12;
    const x=Math.cos(angle),y=Math.sin(angle);
    stroke(center,1.16*x,.661*y,4.985*x,2.49*y,.046,.068,.106,p.ironBlue);
  }
}

export function alameda(city:Frame){
  const f=city.at(0,0,-53.17);
  f.visit('alameda','Estación Alameda','Mirador','Puedes subir al tranvía por cuatro puertas. Detrás del andén se ve el mar.',undefined,0,12.42);
  f.pave(0,-6.61,42.71,17.41,p.dust,.087).map='plaza';
  f.pave(0,-6.73,42.21,3.287,p.curb,.094).map='adoquin';
  for(const s of sides){
    f.box(0,.121,-6.73+s*1.14,41.46,.096,.142,p.steel,{fixed:true,solid:false});
    for(let i=0;i<7;i++){
      const x=(9.227+i*1.786)*s;
      f.box(x,.103,-6.73,.227,.076,3.126,p.timber,trim);
    }
  }
  tram(f.at(0,0,-6.73));
  f.box(0,7.21,-6.73,37.31,.044,.056,p.iron,trim);
  for(const s of sides){
    const mast=f.pole(s*18.49,3.643,-6.73,.188,7.285,p.ironBlue);
    const tie=f.trimOn(mast);
    tie.pole(s*18.49,.62,-6.73,.395,1.24,p.steel);
    tie.box(s*18.49,7.169,-6.73,.217,.121,2.743,p.lead);
    for(const x of [6.557,11.741]){
      const pillar=f.box(x*s,3.149,.119,.928,6.293,1.536,p.brick);
      const trim=f.trimOn(pillar).at(x*s,0,.897);
      plinth(trim,1.047,1.317,p.curb);
      pilaster(trim.at(0,1.19,0),.801,4.876,p.dressed,true);
      cornice(trim.at(0,6.157,0),1.284,.555);
      ironSconce(f.at(x*s,2.487,1.117));
    }
    const gate=f.box(s*9.15,5.46,.12,5.63,1.63,1.34,p.brick);
    const gateTrim=f.trimOn(gate);
    gateTrim.box(s*9.15,4.711,.339,5.769,.149,1.087,p.limestone);
    gateTrim.box(s*9.15,5.461,.82,3.671,.916,.118,p.cornice);
    gateTrim.box(s*9.15,5.461,.9,3.472,.719,.081,p.verdigris);
    gateTrim.box(s*9.15,5.461,.947,3.244,.546,.069,p.dressed);
    cornice(gateTrim.at(s*9.15,6.213,.828),5.213,.381);
    f.box(s*9.15,6.282,.12,5.988,.306,1.889,p.patina);
    canopy(f.at(s*13.21,0,0));
    for(const x of [3.74,14.03])bench(f.at(s*x,0,-11.72));
    lamp(f.at(s*19.68,0,-11.32));
    cypress(f.at(s*19.67,0,-1.27),8.06);
    cypress(f.at(s*19.67,0,4.82),9.12);
  }
  fanlight(f.at(0,2.74,.21));
  f.sign(0,5.794,.983,11.527,1.168,'ESTACIÓN ALAMEDA',p.ivory,p.cobalt).serif=true;
  const board=f.box(0,5.803,.598,11.895,1.414,.628,p.ironBlue);
  const edge=f.trimOn(board);
  edge.box(0,5.794,.881,11.678,1.279,.127,p.bronzeDark);
  for(const s of sides)f.box(s*3.48,7.37,.35,.095,1.78,.17,p.iron);
}
