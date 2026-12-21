import type { Frame, Paint } from './kit';
import { Q, p, sides } from './kit';
import { alto as c, guard, line, seedOf, tau } from './alto-kit';
import { lamppost, parterre, settle } from './alto-gardens';

import { strand } from './alto-strand';
const sand:Paint=['stone','#edd5a3'];
const shell:Paint=['stone','#ecd4b5'];
const seawash:Paint=['stone','#77766a'];
const sailcloth:Paint=['cloth','#edd9b1'];
const chilli:Paint=['cloth','#a63c30'];
const stripe:Paint=['cloth','#467a79'];

export function shoreHeight(x:number,z:number){
  const u=(x-strand.x)/strand.rx,v=(z-strand.z)/strand.rz;
  return strand.y+strand.rise*Math.sqrt(Math.max(0,1-u*u-v*v));
}

function deckchair(f:Frame,linen:Paint){
  const chair=f.box(0,.353,.197,.643,.117,1.077,linen,{map:'tela'});
  const t=f.trimOn(chair,'medium');
  for(const s of sides){
    const edge=t.at(s*.347,0,0,1);
    line(edge,-.751,.036,.431,.543,0,.063,p.maple);
    line(edge,.576,.043,-.602,.475,0,.051,p.oak);
    line(edge,-.101,.259,.794,1.064,0,.058,p.maple);
    edge.pole(.113,.392,0,.104,.081,p.brass,{rx:Q});
    t.box(s*.244,.419,.197,.059,.012,.979,p.linen);
  }
  t.box(0,.749,-.506,.633,.931,.064,linen,{rx:.789});
  for(const s of sides){
    t.pole(0,.044,.566*s,.069,.711,p.maple,{rz:Q});
    t.box(s*.244,.757,-.479,.059,.961,.021,p.linen,{rx:.789});
  }
  t.pole(0,1.083,-.846,.079,.704,p.maple,{rz:Q});
  t.pole(0,.916,-.617,.156,.521,sailcloth,{rz:Q});
}

function umbrella(f:Frame,shade:Paint,tall=2.651){
  const pole=f.pole(0,tall*.469,0,.058,tall*1.034,p.maple);
  const t=f.trimOn(pole,'near');
  t.pole(0,.136,0,.364,.197,c.chalk,{shape:'disc'});
  t.pole(0,.674,0,.072,.097,p.brass);
  t.pole(0,1.629,0,.094,.069,p.steel);
  const canvas=f.pole(0,tall-.432,0,3.456,.887,shade,
    {shape:'albero',solid:false,map:'tela'});
  const ribs=f.trimOn(canvas,'medium');
  ribs.pole(0,tall+.014,0,.137,.157,p.brass,{shape:'finial',detail:'near'});
  for(let j=0;j<8;j++){
    const a=tau*j/8,x=Math.sin(a),z=Math.cos(a);
    ribs.box(.774*x,tall-.354,.774*z,1.674,.031,.029,p.timber,{ry:a-Q,rz:-.335});
    ribs.box(.413*x,tall-.562,.413*z,.992,.021,.022,p.maple,{ry:a-Q,rz:.438});
    ribs.box(x*1.684,tall-.708,z*1.684,.031,.087,.032,p.linen);
  }
}

function sandbar(city:Frame) {
  const {x,z,rx,rz,y,rise}=strand;
  const mound=city.box(x,y-.009,z,rx*2,rise*2,rz*2,seawash,{fixed:true,shape:'dome',map:'calzada'});
  const skin=city.trimOn(mound,'far');
  skin.box(x,y+rise*.5+.013,z,rx*2+.039,rise,rz*2+.035,sand,{shape:'sandBank',map:'calzada'});
  const random=seedOf(8131);
  const fine=city.trimOn(mound,'near');
  for(let j=0;j<31;j++){
    const a=.183+(Math.PI-.361)*(j+.5)/31;
    const r=.661+random()*.198;
    const u=Math.sin(a)*r,v=Math.cos(a)*r;
    const sx=x+u*rx,sz=z+v*rz;
    const level=shoreHeight(sx,sz);
    const q=rise/Math.sqrt(1-u*u-v*v);
    fine.box(sx,level+.021,sz,.764,.075,.391,shell,{shape:'shingle',rz:-Math.atan2(q*u,rx),rx:Math.atan2(q*v,rz)});
  }
  for(const [x,z,r,depth] of [[-94.471,125.441,1.912,1.48],[-92.781,125.762,2.273,1.382],
    [-91.818,125.209,1.363,1.219],[-89.651,126.109,2.234,1.819],
    [-88.333,126.611,1.5,1.581],[-87.619,126.817,.926,.867],[-94.811,140.396,1.801,1.37],
    [-93.156,139.889,1.703,1.327],[-92.123,139.861,1.115,1.167],[-90.847,139.926,.786,.712]]){
    const rock=city.box(x,-1.272,z,r,depth,r*.91,random()<.58?p.curb:c.slate,
      {shape:'sphere',ry:random()*Q,map:'granito'});
    const t=city.trimOn(rock,'near');
    for(let i=0;i<3;i++){
      const delta=.341+random()*.342;
      t.orb(x+random()-.5,-.888,z+random()-.5,delta,.193,delta*.771,p.paving,{map:'granito'});
    }
  }
  for(const [x,z,j] of [[-93.48,129.716,0],[-91.48,136.701,1],[-86.814,129.859,2]]){
    const y=shoreHeight(x,z);
    const colour=j===0?chilli:j===1?stripe:c.thyme;
    const f=city.at(x,y,z,1);
    umbrella(f,j===0?['cloth','#e79d72']:j===1?['cloth','#869d98']:p.linen);
    for(const sign of sides){
      const ox=sign*.644,oz=.148;
      const u=x+oz,v=z-ox;
      deckchair(f.at(ox,shoreHeight(u,v)-y-.011,oz),colour);
    }
  }
}

function buoy(f:Frame) {
  const ring=f.pole(0,0,0,.91,.168,p.coral,{shape:'outerRing',rx:Q});
  ring.solid=false;
  const detail=f.trimOn(ring,'near');
  for(let i=0;i<4;i++){
    const a=Q*(i+.5);
    detail.box(.429*Math.sin(a),.429*Math.cos(a),0,.194,.074,.178,p.ivory,{rz:-a});
  }
  for(const s of sides){
    detail.box(s*.471,0,-.013,.044,.309,.062,p.linen);
    detail.box(0,s*.471,-.013,.361,.037,.048,p.linen);
  }
  for(let i=0;i<8;i++){
    const a=Q*.5*(i+.5);
    detail.box(.458*Math.sin(a),.458*Math.cos(a),-.018,.392,.024,.027,c.ochre,{rz:-a});
  }
}

function swimSteps(f:Frame){
  const mount=f.box(0,-.164,.147,1.141,.267,.596,p.timber);
  const t=f.trimOn(mount,'medium');
  for(const s of sides){
    const edge=t.at(s*.371,0,.191,3);
    edge.pole(.311,-.415,0,.059,1.86,p.nickel);
    edge.pole(-.271,.261,0,.061,.543,p.nickel);
    for(let i=0;i<6;i++) {
      const start=i*Math.PI/6,end=(i+1)*Math.PI/6;
      line(edge,.021+.29*Math.cos(start),.513+.285*Math.sin(start),
        .021+.29*Math.cos(end),.513+.285*Math.sin(end),0,.061,p.nickel);
    }
    t.pole(s*.371,.014,-.085,.134,.061,p.steel);
  }
  for(let i=0;i<5;i++){
    t.box(0,-.263-i*.252,.503,.771,.059,.188,p.nickel);
    t.box(0,-.226-i*.252,.516,.709,.016,.119,p.ironBlue);
  }
}

function pile(f:Frame){
  const pole=f.pole(0,-.464,0,.282,2.077,p.timber,{map:'roble'});
  const t=f.trimOn(pole,'medium');
  t.pole(0,.538,0,.315,.094,c.copper);
  t.pole(0,.601,0,.313,.046,p.zinc);
  t.pole(0,.374,0,.302,.173,p.linen);
  t.pole(0,-.846,0,.309,.329,p.pine,{map:'corcho'});
  for(let j=0;j<4;j++)t.pole(0,.312+.041*j,0,.311,.014,p.oak,{detail:'near'});
}

function berth(f:Frame,count:number,length:number,width:number,level:number,solid=true) {
  const d=length/count;
  for(let i=0;i<count;i++){
    const x=(i+.5)*d;
    const floor=f.box(x,level-.079,0,d-.012,.16,width,i%3?p.maple:c.tobacco,
      {shape:'beachRail',map:'roble',solid});
    const t=f.trimOn(floor,'medium');
    for(const s of sides){
      const edge=width*.422*s;
      t.box(x,level-.226,edge,d,.175,.186,p.timber);
      if(!solid)continue;
      const bolts=f.trimOn(floor,'near');
      for(let j=1;j<=7;j+=2){
        bolts.pole(i*d+(j+.53)*d/8,level-.003,edge,.035,.027,p.steel);
      }
    }
  }
}

function linePost(f:Frame,span:number,side:number){
  const pole=f.pole(0,.461,0,.091,.961,p.timber);
  const t=f.trimOn(pole,'medium');
  t.pole(0,.091,0,.189,.181,c.copper);
  t.pole(0,.931,0,.151,.093,p.brass);
  if(!span)return;
  for(let j=0;j<5;j++){
    const drop=(t:number)=>.891-4*t*(1-t)*.193;
    line(t,j*span/5,drop(j/5),(j+1)*span/5,drop((j+1)/5),.041*side,.043,sailcloth);
  }
}

function jetty(city:Frame){
  const f=city.at(-96,0,149.632);
  const step=2.642,half=1.35;
  berth(f,8,step*8,half*2,.104);
  for(const s of sides){
    for(let i=0;i<8;i++){
      const edge=f.at(i*step+.124,0,s*half);
      pile(edge);
      if(i<6)linePost(edge.at(0,.101,0),i===5?0:step,s);
      if(i===2||i===5){
        const lamp=edge.pole(0,1.48,0,.083,1.392,p.ironBlue);
        const t=edge.trimOn(lamp,'medium');
        t.pole(0,2.106,0,.212,.167,p.brass);
        t.pole(0,2.319,0,.151,.301,p.light);
        t.pole(0,2.487,0,.329,.137,p.steel,{shape:'cone'});
      }
    }
    const deck=f.at(step*6,0,s*2.841);
    berth(deck,2,step*2,2.974,.104);
    for(const m of [.0,step*2-.031])pile(deck.at(m,0,s*1.562));
    swimSteps(deck.at(2.62,.107,s*1.48,s===1?0:2));
    guard(deck.at(step*2,.117,.211,1),2.331,c.copper);
    if(s===1){
      const post=deck.at(.181,0,1.418);
      post.pole(0,.799,0,.101,1.531,c.copper);
      buoy(post.at(0,1.122,.12));
    }
  }
  const jump=f.at(step*8-1.715,0,0);
  const host=jump.box(.193,.249,0,2.766,.317,.957,c.teal);
  const t=jump.trimOn(host,'medium');
  t.box(.192,.407,0,2.764,.016,.74,p.linen);
  const spring=jump.box(1.411,.481,0,3.994,.146,.671,p.mint,{map:'esmalte'});
  const top=jump.trimOn(spring,'near');
  for(let i=0;i<17;i++)top.box(.571+i*.163,.561,0,.079,.03,.591,p.ivory);
  // A separate raft is a jump from the springboard, or a short swim back.
  const raft=city.at(-69.611,0,149.632);
  berth(raft.at(-1.37,0,0),2,2.74,2.552,-.621);
  for(const s of sides){
    raft.pole(0,-.966,s*.862,.517,2.767,c.teal,{rz:Q});
    for(const x of sides)raft.pole(x*1.179,-.968,s*.857,.534,.142,p.linen,{rz:Q});
  }
  swimSteps(raft.at(0,-.628,1.273));
}

function caseta(f:Frame,tint:Paint,index:number){
  const skin=f.box(0,1.207,0,1.917,2.218,1.977,tint,{map:'roble'});
  const t=f.trimOn(skin,'medium');
  t.box(0,.162,0,2.061,.193,2.239,p.maple,{shape:'beachRail'});
  for(const s of sides){
    const row=t.at(0,0,.9875*s,s===1?0:2);
    row.box(.877,1.251,.044,.113,2.174,.097,p.ivory);
    row.box(-.877,1.251,.044,.113,2.174,.097,p.ivory);
    row.box(0,2.281,.038,1.971,.149,.124,p.ivory,{shape:'castLedge'});
    if(s===1){
      row.box(0,1.222,.049,1.252,1.991,.097,p.ivory);
      row.box(0,1.201,.113,1.021,1.831,.102,tint,{shape:'shutterDoor'});
      row.box(.397,1.063,.206,.067,.256,.078,p.brass);
    }else{
      row.box(0,1.598,.081,.926,.632,.104,p.ivory);
      row.box(0,1.602,.097,.807,.518,.123,c.deep,{shape:'shutterDoor'});
    }
    const flank=t.at(.966*s,1.217,0,s===1?1:3);
    flank.box(0,.287,0,1.973,.141,.032,p.ivory);
    flank.box(0,-.394,0,1.972,.061,.041,p.ivory);
    f.box(.469*s,2.609,0,1.331,.113,2.336,
      index%2?c.teal:c.deep,{rz:-s*.543,roof:true,map:'cubierta'});
    t.box(.493*s,2.586,1.168,1.319,.093,.173,p.ivory,{rz:-s*.543});
  }
  t.box(0,2.451,0,1.244,.311,2.018,p.timber);
  t.box(0,2.657,0,.672,.142,2.038,p.timber);
  t.pole(0,2.419,1.059,.327,.066,p.ivory,{rx:Q});
  t.pole(0,2.419,1.104,.194,.053,c.copper,{rx:Q});
}

function bar(f:Frame){
  const deck=f.box(0,.117,0,7.208,.123,5.119,p.timber,{shape:'beachRail',map:'roble'});
  const t=f.trimOn(deck,'medium');
  for(const s of sides){
    const counter=f.box(2.789*s,.612,-.613,.606,1.162,3.686,c.turquoise,{map:'azulejo'});
    const edge=f.trimOn(counter,'medium');
    edge.box(2.793*s,1.199,-.645,.812,.126,3.881,p.oak);
    for(const a of sides){
      const x=2.745*s,z=1.617*a;
      f.pole(x,1.679,z,.156,3.369,p.oak,{map:'roble'});
      t.pole(x,3.018,z,.254,.258,c.copper);
      t.pole(x,.292,z,.298,.336,p.steel);
    }
    const wall=f.box(1.411*s,1.623,-2.163,2.901,2.885,.262,c.copper,{map:'roble'});
    const trim=f.trimOn(wall,'medium');
    trim.box(1.33*s,2.072,-1.994,2.338,.963,.096,p.timber);
    trim.box(1.33*s,2.034,-1.876,2.356,.823,.209,p.ironBlue);
    for(const y of [1.681,2.11,2.471]){
      trim.box(1.33*s,y,-1.741,2.449,.067,.309,p.maple);
    }
    const drinks=f.trimOn(wall,'near');
    for(let i=0;i<9;i++){
      const x=(.461+i*.207)*s;
      drinks.pole(x,1.833,-1.621,.128,.269,i%3===0?p.sea:i%3===1?p.teal:p.gold);
      drinks.pole(x,1.993,-1.62,.061,.11,p.olive);
      if(i%2!==0)continue;
      drinks.pole(x,2.248,-1.616,.159,.219,p.ivory);
    }
    const canopy=f.box(1.926*s,3.62,0,4.163,.169,5.693,c.copper,
      {rz:-s*.278,roof:true,map:'cubierta'});
    const apron=f.trimOn(canopy,'medium');
    for(let j=0;j<12;j++){
      const x=(j+.5)*.331*s;
      const h=4.199-.274*Math.abs(x);
      apron.box(x,h,0,.097,.037,5.682,c.deep);
    }
    apron.box(1.923*s,3.573,2.822,4.172,.153,.149,p.ivory,{rz:-s*.278});
    apron.box(1.923*s,3.573,-2.822,4.172,.153,.149,p.ivory,{rz:-s*.278});
  }
  const front=f.box(0,.656,1.539,5.832,1.041,.672,c.chalk,{map:'azulejo'});
  const tiles=f.trimOn(front,'medium');
  tiles.box(0,1.116,1.628,6.311,.116,.932,p.timber);
  tiles.box(0,.77,1.885,5.649,.434,.093,c.chalk,{shape:'brickInlay'});
  tiles.box(0,.32,1.884,5.638,.069,.081,p.brass);
  for(let i=-2;i<=2;i++){
    const x=i*.89;
    const stool=f.pole(x,.491,2.648,.107,.817,c.deep);
    const t=f.trimOn(stool,'medium');
    t.pole(x,.126,2.648,.372,.113,c.deep);
    t.pole(x,.902,2.648,.417,.108,i%2?p.oak:p.maple);
    t.pole(x,.438,2.648,.344,.041,p.brass);
  }
  f.box(0,2.813,2.314,5.829,.947,.343,c.copper,{map:'roble'});
  f.sign(0,2.768,2.504,5.131,.699,'CALA DEL FARO',c.deep,p.ivory).serif=true;
  const poles=f.box(0,3.166,2.551,6.373,.117,.127,p.timber);
  const bulbs=f.trimOn(poles,'medium');
  for(let i=-6;i<=6;i++){
    bulbs.pole(i*.467,3.107,2.659,.093,.161,p.ironBlue);
    bulbs.orb(i*.467,3.043,2.661,.109,.137,.136,p.light);
  }
}

function drinksTable(f:Frame,index:number){
  const red=index%2===0;
  const host=f.pole(0,.499,0,.088,.824,p.ironBlue);
  const t=f.trimOn(host,'medium');
  t.pole(0,.128,0,.436,.115,c.deep);
  const top=f.pole(0,.854,0,1.016,.098,red?c.cobalt:c.copper);
  const trim=f.trimOn(top,'near');
  trim.box(0,.911,0,.962,.962,.021,p.ivory,{shape:'rosette',rx:-Q});
  trim.pole(0,.946,0,.173,.066,c.chalk);
  trim.pole(0,1.066,0,.082,.191,p.teal);
  trim.pole(0,1.173,0,.057,.091,p.mint);
  for(const s of sides) {
    trim.pole(.317*s,.984,.067,.117,.157,p.glass);
    const chair=f.at(0,0,.917*s,s===1?2:0);
    const seat=chair.box(0,.534,0,.496,.065,.487,red?c.rust:c.copper);
    const iron=chair.trimOn(seat,'near');
    for(const n of sides){
      iron.pole(.216*n,.584,-.218,.044,.97,p.steel,{rx:-.04});
      iron.pole(.217*n,.311,.192,.042,.497,p.steel);
      iron.box(.218*n,.676,-.063,.043,.039,.368,p.ironBlue);
    }
    iron.box(0,.923,-.231,.482,.149,.063,red?c.rust:c.copper);
  }
  if(index===3)umbrella(f.at(0,0,.066),p.linen,3.126);
}

function promenade(city:Frame){
  for(const z of [133,149]){
    const deck=city.pave(-105.506,z,19.012,16,p.dust,.065);
    deck.map='plaza';
    const t=city.trimOn(deck,'medium');
    for(const x of [-96.324,-99.297,-114.851]){
      t.pave(x,z,.253,16,c.cobalt,.071).map='azulejo';
      for(const s of sides)t.pave(x+s*.151,z,.078,16,p.ivory,.073).map='azulejo';
    }
    for(let i=0;i<11;i++){
      const k=z+(i-5)*1.455;
      t.pave(-96.328,k,.284,.284,p.ivory,.078,.5*Q);
      t.pave(-96.328,k,.156,.156,c.brick,.083,.5*Q);
    }
  }
  const strip=city.pave(-105.51,143,18.922,3.937,p.salt,.071);
  strip.map='adoquin';
  const seams=city.trimOn(strip,'medium');
  for(const s of sides)seams.pave(-105.51,143+1.968*s,18.891,.165,c.chalk,.079);
  bar(city.at(-109.311,0,133.769,1));
  const service=city.at(-111.667,0,133.769,3);
  const hatch=service.box(0,1.897,.013,3.915,1.512,.159,c.tobacco);
  const grille=service.trimOn(hatch,'medium');
  grille.box(0,1.834,.047,3.701,1.279,.127,c.copper,{shape:'shutterDoor'});
  grille.box(0,1.259,.16,4.217,.169,.632,p.maple,{shape:'castLedge'});
  grille.box(0,1.174,.116,3.816,.066,.562,p.timber);
  grille.box(0,2.673,.136,4.327,.132,.724,p.ivory,{shape:'castLedge'});
  for(const [x,z,id] of [[-113.369,134.076,0],[-113.293,138.024,1],[-102.006,133.79,2],[-102.041,129.913,3]]){
    drinksTable(city.at(x,0,z),id);
  }
  const shade=city.at(-111.48,0,133.769,3);
  shade.box(0,2.744,1.126,6.195,.141,2.368,p.linen,{rx:.107});
  for(const sign of sides){
    shade.pole(sign*2.881,1.376,2.131,.096,2.691,p.oak);
  }
  for(let i=0;i<7;i++){
    const x=(i-3)*.959;
    shade.box(x,2.748,1.126,.429,.169,2.379,c.teal,{rx:.107,map:'tela'});
    shade.box(x,2.527,2.309,.429,.271,.063,c.teal,{map:'tela'});
    if(i>0)shade.box(x-.478,2.515,2.309,.538,.281,.057,p.linen);
  }
  for(let i=0;i<4;i++){
    caseta(city.at(-108.547,0,146.93+i*2.347,1),[c.teal,p.ochre,c.cobalt,p.terracotta][i],i);
  }
  const next=seedOf(16887);
  for(const [x,z] of [[-98.763,126.321],[-99.972,137.753],[-98.667,155.21],[-103.145,152.783],[-112.973,151.641],
    [-113.277,130.518],[-109.822,139.76]]){
    const f=city.at(x,.071,z);
    parterre(f,2.713,2.177,7.231+next()*2.13,'palm',Math.floor(z));
    if(z===137.753||z===152.783)settle(f.at(0,0,1.556),2.223);
    if(z===130.518)settle(f.at(0,0,-1.558,2),2.223);
  }
  for(const z of [128.166,141.297,147.182,153.477])lamppost(city.at(-98.161,0,z));
  for(const z of [140.747,145.287])lamppost(city.at(-112.785,0,z));
  const rack=city.at(-101.33,0,148.609,1);
  rack.box(0,.31,0,2.871,.326,.986,p.maple);
  for(const s of sides)rack.pole(s*1.14,.773,0,.089,1.511,p.timber);
  rack.box(0,1.38,0,2.372,.076,.25,c.teal);
  for(let i=0;i<5;i++){
    const x=(i-2)*.49;
    rack.orb(x,1.683,.148,.427,3.07,.157,i%2?c.teal:p.ochre,{rz:-.097,rx:.198});
    rack.box(x,1.566,.284,.082,2.074,.039,p.ivory,{rz:-.097,rx:.198});
  }
  const entry=city.at(-96.394,0,131.94,1);
  for(const x of [-1.76,1.76])entry.pole(x,1.572,0,.083,3.132,p.timber,{map:'roble'});
  entry.box(0,3.043,0,3.626,.154,.179,p.timber);
  entry.sign(0,2.768,-.066,3.471,.510,'BAÑOS DE MAR',c.teal,p.ivory).ry=-Q;
  const rear=entry.box(0,2.781,.052,3.547,.486,.086,p.oak);
  rear.solid=false;
  buoy(city.at(-96.472,1.509,133.718,3));
}

export function cove(city:Frame){
  promenade(city);
  sandbar(city);
  jetty(city);
  city.at(-112,0,143,3).visit('cala','Cala del Faro','Poniente','Un trampolín entre la orilla y la balsa.',undefined,0,0);
}
