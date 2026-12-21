import { Frame, Q, p, sides, type Paint } from './kit';
import { stroke } from './masonry';
import { arcade } from './arcade';
import { warehouseRoof } from './plantroom';

const black:Paint=['steel','#202124'];
const rust:Paint=['stone','#674034'];
const maple:Paint=['wood','#bb885a'];
const bun:Paint=['lime','#bc7730'];
const pickle:Paint=['plant','#62762d'];
const sauce:Paint=['tile','#a9311f'];
const beef:Paint=['stone','#633826'];
const id='gigantes-street-food';

function pendant(f:Frame){
  const hanger=f.pole(0,3.737,0,.026,1.685,black);
  const c=f.trimOn(hanger,'near');
  c.pole(0,4.489,0,.317,.114,black);
  c.pole(0,2.978,0,.183,.273,black);
  const shade=f.pole(0,2.782,0,.684,.438,black,{shape:'bell'});
  const lit=f.trimOn(shade,'near');
  lit.pole(0,2.561,0,.684,.019,p.nickel);
  lit.pole(0,2.539,0,.651,.036,p.light);
  lit.pole(0,2.518,0,.099,.156,p.light,{shape:'globe'});
}

function board(f:Frame,roast:boolean){
  const tray=f.box(0,.044,0,.761,.079,.494,p.timber);
  const m=f.trimOn(tray,'near');
  m.box(0,.093,0,.664,.024,.467,p.paper);
  if(roast){
    m.box(-.068,.217,.022,.417,.252,.323,beef,{shape:'pod'});
    m.pole(-.041,.461,.013,.087,.323,p.ivory,{rz:-.335});
    m.orb(.011,.608,.016,.133,.067,.111,p.sand);
    m.orb(.104,.146,.11,.041,.046,.039,sauce);
  }else{
    m.pole(-.123,.164,0,.347,.104,bun,{shape:'seat'});
    m.pole(-.13,.221,.014,.361,.057,pickle,{shape:'flute'});
    m.pole(-.123,.274,.006,.326,.079,beef,{shape:'seat'});
    m.box(-.129,.316,.012,.274,.029,.274,p.sun,{ry:.462});
    m.pole(-.143,.343,.013,.314,.044,sauce);
    m.box(-.132,.356,0,.328,.271,.334,bun,{shape:'dome'});
    const seeds=m.at(-.126,.478,.003);
    for(let i=0;i<6;i++)seeds.orb(.069*Math.sin(i),.004,.056*Math.cos(i),.021,.009,.012,p.ivory);
    m.pole(-.118,.514,.006,.013,.171,p.maple);
  }
  for(let i=-1;i<=1;i++)m.box(.219+.063*i,.147,.072*i,.04,.031,.217,p.sun,{ry:i*.131});
}

function table(f:Frame,seed:number){
  const top=f.box(0,.844,0,1.533,.139,1.074,maple);
  const edge=f.trimOn(top,'near');
  edge.box(0,.774,0,1.441,.061,.987,black);
  for(const s of sides){
    const support=f.box(.612*s,.457,0,.094,.743,.81,black);
    f.trimOn(support,'near').box(.612*s,.159,0,.123,.13,.937,black);
    for(const z of sides){
      const offset=f.at(s*.392,0,z*.854,z<0?0:2);
      const seat=offset.box(0,.492,0,.511,.079,.506,maple);
      const c=offset.trimOn(seat,'near');
      for(const i of sides){
        offset.box(.217*i,.278,.143,.044,.427,.057,black);
        c.box(.219*i,.498,-.224,.044,.916,.053,black,{rx:-.033});
      }
      c.box(0,.903,-.229,.537,.152,.04,maple);
      c.box(0,.742,-.226,.527,.127,.039,maple);
    }
  }
  if(seed!==2)board(f.at(.073,.907,0),seed%3===0);
  if(seed%2===0)f.pole(-.424,1.049,.229,.154,.253,p.glass);
}

function grill(f:Frame){
  const bar=f.box(0,.621,0,8.361,1.239,1.119,black);
  const face=f.trimOn(bar,'near');
  face.box(0,1.219,0,8.571,.167,1.34,maple);
  for(let i=0;i<31;i++)face.box((i-15)*.263,.684,.569,.154,.966,.074,i%2?p.oak:p.timber);
  const griddle=f.at(0,0,-1.769);
  const stove=griddle.box(0,.668,0,3.62,1.306,1.167,p.lead);
  const knobs=griddle.trimOn(stove,'near');
  knobs.box(0,1.321,0,3.642,.094,1.214,p.iron);
  for(let i=0;i<6;i++)knobs.pole((i-2.5)*.51,1.116,.617,.14,.116,black,{rx:Q});
  knobs.box(0,1.367,0,3.562,.067,1.089,black,{shape:'comb'});
  for(const i of sides){
    griddle.pole(.441*i,1.426,.189,.37,.09,beef);
    griddle.box(.462*i,1.483,.189,.249,.021,.247,p.sun,{ry:.178*i});
    const fridge=griddle.at(2.948*i,0,0);
    const cabinet=fridge.box(0,.658,0,1.792,1.311,1.121,p.zinc);
    const door=fridge.trimOn(cabinet,'near');
    for(let j=0;j<3;j++){
      door.box(0,.374+j*.364,.586,1.741,.337,.074,p.lead);
      door.box(0,.437+j*.364,.647,.931,.043,.061,p.nickel);
    }
    const flap=griddle.box(i*.935,3.175,0,1.872,.466,1.74,p.zinc);
    const foil=griddle.trimOn(flap,'near');
    foil.box(i*.935,3.153,.891,1.879,.199,.091,black,{shape:'louver'});
    foil.box(i*.935,2.957,.688,1.622,.049,.072,p.light);
  }
  griddle.box(0,3.901,0,2.247,1.384,1.197,p.lead);
  for(let i=-2;i<=2;i++){
    const stool=f.at(i*1.584,0,1.137);
    const post=stool.pole(0,.492,0,.082,.862,black);
    const leg=stool.trimOn(post,'near');
    leg.pole(0,.141,0,.438,.08,black,{shape:'disc'});
    leg.pole(0,.415,0,.198,.067,p.nickel);
    stool.pole(0,.931,0,.569,.124,maple,{shape:'disc'});
    if(i%2!==0)board(f.at(i*1.584,1.307,.109),i===-1);
  }
  const pos=f.at(3.319,1.276,.19);
  const foot=pos.box(0,.117,0,.418,.177,.318,black);
  const screen=pos.trimOn(foot,'near');
  screen.box(0,.336,.042,.466,.294,.083,p.iron,{rx:-.242});
  screen.box(0,.341,.094,.429,.227,.028,p.glass,{opaque:true,rx:-.242});
}

function mural(f:Frame,bridge:boolean){
  const panel=f.box(0,2.329,0,3.514,3.845,.129,['steel','#172338']);
  const m=f.trimOn(panel,'near').at(0,.564,.098);
  for(const s of sides)m.box(1.749*s,1.814,0,.126,3.831,.097,black);
  if(bridge){
    stroke(m,-1.547,.351,1.573,.991,.033,.112,.053,p.zinc);
    stroke(m,-1.551,.431,1.577,1.074,.039,.037,.063,p.light);
    for(const s of sides){
      const tower=m.at(.747*s,0,0);
      for(const i of sides){
        tower.box(i*.149,1.349,0,.106,2.35,.052,p.nickel);
        tower.box(i*.149,2.672,0,.174,.391,.059,p.stone,{shape:'cone'});
        tower.box(i*.149,1.712,.035,.043,1.491,.032,p.light);
      }
      tower.box(0,2.069,.043,.334,.148,.052,p.gold);
      tower.box(0,1.219,.043,.334,.193,.052,p.lead);
      stroke(m,.669*s,2.231,1.619*s,.912+s*.322,.052,.03,.046,p.light);
    }
    stroke(m,-.709,2.202,.709,2.494,.052,.062,.047,p.light);
  }else{
    const lights:Paint[]=[['light','#ac3556'],['light','#2869b7'],['light','#5f82c2'],p.light];
    for(let i=-4;i<=4;i++){
      const tx=.366*i,h=1.179+1.462*Math.abs(Math.sin(i*31.7+1.02));
      const tower=m.at(tx,0,.005*Math.abs(i));
      tower.box(0,h*.5,0,.297,h,.034,i%2?p.blue:p.slate);
      tower.box(0,h*.5,.037,.087,h*.958,.031,lights[(i+7)%4]);
      for(let j=0;j<5;j++)tower.box(.11,h*.152*(j+1),.037,.053,.085,.044,lights[(j+i+8)%4]);
    }
  }
}

export function restaurant(f:Frame){
  f.business('brasa','Mercado','La plancha está junto a la barra, frente a los murales de las mesas.',id);
  const roof=arcade(f,{motif:'grill',brand:id,width:18.56,depth:13.6,paint:p.brick,tile:p.iron,label:'GIGANTES STREET FOOD',shade:['cloth','#bc802c'],opening:4.82});
  warehouseRoof(roof,'bar');
  f.pave(0,-6.709,17.955,13.346,p.curb,.103).map='plaza';
  grill(f.at(-4.859,0,-7.263,1));
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const t=f.at(3.322+j*2.941,0,-3.021-i*3.747);
    table(t,2*i+j);
    pendant(t);
  }
  const wall=f.at(8.879,0,-6.81,-1);
  for(const s of sides){
    const panel=wall.box(3.544*s,2.258,.022,6.638,4.441,.174,rust,{map:'granito'});
    wall.trimOn(panel,'near').box(3.551*s,.297,.147,6.527,.594,.174,black);
    mural(wall.at(4.137*s,0,.201),s===1);
  }
}
