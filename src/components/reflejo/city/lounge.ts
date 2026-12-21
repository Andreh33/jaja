import { Frame, Q, p, sides, type Paint } from './kit';
import { foldingArms } from './villa';

const pearl:Paint=['cloth','#dad6ca'];
const oak:Paint=['wood','#c09970'];
const ivory:Paint=['steel','#eee8da'];
const almond:Paint=['cloth','#c39762'];
const charcoal:Paint=['steel','#33383b'];
const granite:Paint=['stone','#ece4d7'];

function daybed(f:Frame,width:number,colour:Paint){
  const n=width>3?3:2;
  const seat=f.box(0,.321,0,width,.291,1.013,charcoal);
  const frame=f.trimOn(seat,'near');
  for(const s of sides){
    const x=(width*.5-.041)*s;
    frame.box(x,.541,-.052,.114,.576,1.201,colour);
    frame.box(x,.851,-.052,.147,.079,1.216,ivory);
    for(const z of sides)f.box(x,.222,z*.48,.058,.426,.062,ivory);
    frame.box(0,.216,.486*s,width,.097,.083,ivory);
  }
  for(let i=0;i<n;i++){
    const dx=(width-.174)/n,x=(i-(n-1)*.5)*dx;
    f.box(x,.526,.041,dx-.038,.177,.994,colour);
    f.box(x,.821,-.411,dx-.047,.626,.248,colour,{rx:-.173});
    if(i===1&&n===3)continue;
    frame.box(x+.209*(i===0?-1:1),.807,-.124,.594,.449,.209,i===0?p.sage:p.linen,{shape:'seat',rz:.152*(i===0?1:-1),rx:-.16});
  }
}

function coffee(f:Frame,w:number,d:number){
  const console=f.box(0,.344,0,w,.091,d,ivory,{map:'esmalte'});
  const feet=f.trimOn(console,'near');
  for(const s of sides){
    f.box((w*.5-.242)*s,.191,0,.112,.341,d-.221,p.nickel);
    feet.box(0,.279,d*.461*s,w-.143,.095,.102,p.zinc);
  }
  feet.box(.238,.416,-.074,.271,.039,.384,p.oak,{ry:.219});
  feet.box(.249,.449,-.074,.264,.038,.391,p.paper,{ry:.251});
  feet.pole(-.319,.476,.106,.192,.197,p.ivory,{shape:'flute'});
  feet.pole(-.319,.566,.106,.147,.031,p.walnut);
  feet.orb(-.319,.654,.106,.277,.216,.232,p.weed);
}

function stool(f:Frame,w:number,high:boolean,frame:Paint){
  const y=high?.774:.539;
  const seat=f.box(0,y,0,w,.105,w,frame,{shape:'seat'});
  const trim=f.trimOn(seat,'near');
  for(const s of sides){
    const x=s*w*.357;
    f.box(x,y*.523,.012,.073,y-.007,.124,oak,{rz:-s*.111});
    for(const t of sides)trim.box(x,y*.504,t*w*.327,.057,y-.038,.091,oak,{rx:.165*t,rz:-s*.106});
    trim.box(x,y+.159,-w*.317,.059,.346,.068,oak,{rx:-.16});
  }
  trim.box(0,y+.336,-w*.403,w,.166,.101,frame,{shape:'seat',rx:-.244});
  trim.box(0,y*.331,.014,w*.628,.051,.041,p.nickel);
}

function leaf(f:Frame,x:number,h:number,z:number){
  f.pole(x,h+.117,z,.192,.228,p.ivory,{shape:'flute'});
  for(let i=0;i<5;i++){
    const s=i-2;
    f.box(x+.047*s,h+.328-.017*Math.abs(s),z+.061*Math.sin(i),.091,.284,.071,i%2?p.weed:p.leaf,
      {shape:'drop',rz:-.413*s});
  }
}

function kitchen(f:Frame){
  const cabinet=f.box(0,.588,-.288,5.195,1,.751,oak);
  const trays=f.trimOn(cabinet,'near');
  trays.box(0,.206,-.023,5.221,.133,.107,p.walnut);
  const marble=f.box(0,1.128,-.253,5.27,.101,.941,granite,{map:'losa'});
  const counter=f.trimOn(marble,'near');
  counter.box(0,1.622,-.622,5.222,1.093,.082,granite,{map:'losa'});
  for(let i=-3;i<=3;i++){
    trays.box(i*.736,.651,.121,.716,.815,.08,oak,{map:'roble'});
    trays.box(i*.736,.941,.173,.371,.025,.054,p.brass);
    const tall=f.box(i*.736,2.788,-.379,.727,1.662,.62,oak);
    const panels=f.trimOn(tall,'near');
    panels.box(i*.736,1.937,-.119,.714,.043,.063,p.light);
    for(let j=0;j<6;j++)panels.box(i*.736+(j-2.5)*.122,2.784,-.05,.11,1.623,.044,oak);
  }
  counter.box(-.981,1.181,-.195,1.146,.029,.497,p.nickel);
  counter.box(-.981,1.199,-.195,1.063,.021,.43,p.lead);
  counter.pole(-.943,1.41,-.462,.046,.452,p.nickel);
  counter.pole(-.943,1.627,-.341,.04,.281,p.nickel,{rx:Q});
  counter.pole(-.943,1.587,-.217,.039,.101,p.nickel);
  for(let i=0;i<3;i++){
    counter.box(-2.307+i*.14,1.418,-.407,.121,.458,.218,i===1?p.ironBlue:p.putty,{rz:-.113});
    const jar=counter.at(.332+i*.201,1.178,-.429);
    jar.pole(0,.147,0,.173,.293,i===0?p.iron:p.white,{shape:'pod',map:'esmalte'});
    jar.pole(0,.292,0,.152,.037,p.oak);
  }
  leaf(counter,2.033,1.18,-.422);
  const tower=f.box(-3.299,1.858,-.221,1.342,3.519,.95,ivory,{map:'esmalte'});
  const oven=f.trimOn(tower,'near');
  oven.box(-3.297,1.754,.288,1.134,1.562,.039,charcoal);
  for(const j of sides){
    oven.box(-3.297,1.712+j*.371,.326,.994,.533,.049,p.sea,{opaque:true});
    oven.box(-3.297,2.031+j*.371,.401,.955,.048,.077,p.nickel);
    oven.pole(-3.593,1.966+j*.371,.361,.081,.099,p.nickel,{rx:Q});
  }
  const island=f.box(0,.591,2.114,4.234,.995,.836,ivory,{map:'esmalte'});
  const stone=f.trimOn(island,'near');
  stone.box(0,.183,2.123,4.236,.199,.884,p.stone);
  stone.box(0,1.095,2.229,4.433,.118,1.447,granite,{map:'losa'});
  for(const x of [-1.34,0,1.34]){
    stone.box(x,.602,2.562,1.311,.789,.07,ivory,{map:'esmalte'});
    stool(f.at(x,0,3.341),.516,true,p.maple);
  }
  for(const s of sides){
    const lamp=f.at(1.386*s,0,2.31);
    lamp.pole(0,3.691,0,.024,1.842,p.iron);
    const shade=lamp.pole(0,2.669,0,.206,.409,p.light,{shape:'pod'});
    const brass=lamp.trimOn(shade,'near');
    brass.pole(0,2.904,0,.143,.122,p.brass);
    brass.pole(0,2.454,0,.176,.034,p.brass);
    brass.pole(0,4.508,0,.197,.082,p.brass);
  }
  leaf(stone,1.286,1.155,2.42);
  stone.pole(-.733,1.266,2.261,.492,.218,ivory,{shape:'basin',map:'esmalte'});
  for(let i=-2;i<=2;i++)stone.orb(-.73+i*.081,1.361,2.257+.089*Math.sin(i*2),.139,.143,.123,i%2?p.sun:p.olive);
}

function dining(f:Frame){
  const feet=f.box(0,.48,0,.464,.832,.84,oak);
  const base=f.trimOn(feet,'near');
  base.box(0,.16,0,2.118,.143,.772,p.maple);
  const board=f.box(0,.891,0,3.727,.132,1.214,oak);
  const t=f.trimOn(board,'near');
  for(const s of sides){
    t.box(1.481*s,.502,0,.203,.797,1.036,ivory,{map:'esmalte'});
    for(const x of [-1.295,0,1.295]){
      stool(f.at(x,0,.917*s,s<0?0:2),.552,false,ivory);
      t.pole(x,.962,s*.324,.372,.057,pearl,{shape:'basin'});
      t.pole(x+.267,.962,.319*s,.104,.169,p.mirror);
    }
  }
  leaf(t,0,.961,0);
}

export function quality(f:Frame,roof:Frame){
  f.pave(0,-10.433,14.088,20.722,oak,.102).map='cubierta';
  kitchen(f.at(-6.172,0,-15.71,1));
  dining(f.at(-3.622,0,-5.476,1));
  for(const s of sides){
    const nook=f.at(5.69,0,-10.26+s*5.264,-1);
    daybed(nook,3.74,pearl);
    coffee(nook.at(0,0,1.494),2.017,.749);
  }
  daybed(roof.at(-3.78,0,-1.993),4.724,p.linen);
  coffee(roof.at(-3.78,0,-.441),2.621,1.071);
  daybed(roof.at(3.21,0,5.527,2),3.646,p.linen);
  coffee(roof.at(3.21,0,4.083,2),2.484,.989);
  const pool=roof.box(0,.06,7.89,11.551,.123,3.669,p.limestone);
  const curb=roof.trimOn(pool,'near');
  curb.box(0,.136,7.891,11.209,.033,3.322,p.teal);
  curb.box(0,.227,7.889,11.121,.112,3.287,['glass','#63aec0']);
  for(const s of sides){
    curb.box(s*5.679,.201,7.871,.226,.219,3.712,p.ivory);
    curb.box(0,.202,7.887+s*1.737,11.547,.18,.213,p.ivory);
  }
}


function pergola(f:Frame,width:number,depth:number,posts:Paint,n:number){
  for(const s of sides){
    for(const t of sides){
      const x=(width*.5-.11)*s,z=(depth*.5-.116)*t;
      const column=f.box(x,1.488,z,.21,2.973,.21,posts,{map:'esmalte'});
      const shoe=f.trimOn(column,'near');
      shoe.box(x,.13,z,.273,.257,.281,posts,{map:'esmalte'});
      shoe.box(x,2.991,z,.247,.25,.251,posts,{map:'esmalte'});
      shoe.box(x,2.913,z-.112*t,.037,.157,.028,p.light);
    }
    const bar=f.box(0,3.019,(depth*.5-.106)*s,width,.224,.201,posts,{map:'esmalte'});
    f.box((width*.5-.115)*s,3.021,0,.224,.221,depth,posts,{map:'esmalte'});
    const trough=f.trimOn(bar,'near');
    trough.box(0,2.908,(depth*.5-.23)*s,width-.51,.031,.044,p.light);
    for(let i=0;i<n;i++)trough.pole((i-(n-1)*.5)*(width-.421)/n,3.02,(depth*.5-.271)*s,.073,.245,p.nickel,{rx:Q});
  }
  for(let i=0;i<n;i++){
    const dx=(width-.423)/n,x=(i-(n-1)*.5)*dx;
    const slat=f.box(x,3.051,0,dx-.01,.063,depth-.403,ivory,{rz:.597,map:'esmalte'});
    f.animate(slat,x,3.051,0,'z',.278,.536,.32);
  }
}

function sampler(f:Frame,index:number){
  const header=f.box(0,1.988,0,4.545,3.814,.183,index%2?charcoal:p.white);
  const c=f.trimOn(header,'near');
  c.box(0,2.013,.11,4.273,3.497,.074,p.putty);
  for(const s of sides)c.box(s*2.15,1.963,.177,.054,3.521,.084,p.gold);
  foldingArms(f.at(0,3.341,.069),4.201,1.992,[almond,p.linen,p.sage,charcoal][index],index%2?ivory:charcoal,.216);
  const board=f.box(0,.655,.531,4.412,1.246,.741,charcoal,{map:'esmalte'});
  const fabric=f.trimOn(board,'near');
  fabric.box(0,1.3,.577,4.511,.089,.956,oak);
  const colours=[p.iron,p.lead,p.paper,p.linen,almond,p.redAwning,p.sage,p.yellow,ivory];
  for(let i=0;i<9;i++){
    const x=(i-4)*.449;
    fabric.pole(x,1.493,.592,.286,.612,colours[(i+index)%9],{rx:Q,shape:'disc',map:'tela'});
    fabric.pole(x,1.493,.906,.276,.028,p.paper,{rx:Q});
    fabric.pole(x,1.493,.926,.078,.033,p.iron,{rx:Q});
    fabric.box(x,.829,.906,.382,.683,.053,p.plaster);
    fabric.box(x,.915,.941,.322,.441,.049,colours[(i+index)%9],{map:'tela'});
    fabric.box(x,.611,.939,.292,.061,.059,ivory);
  }
}

export function shades(f:Frame,roof:Frame){
  for(const s of sides){
    foldingArms(f.at(s*4.549,3.386,.446),4.978,2.557,s>0?p.linen:almond,charcoal,.177);
    for(const j of sides)sampler(f.at(5.996*s,0,-10.336+j*5.536,-s),(s+1)+(j+1)/2);
  }
  pergola(roof.at(0,0,.864),10.794,8.207,charcoal,25);
  for(const s of sides){
    daybed(roof.at(3.783*s,0,.832,-s),3.567,s===1?pearl:p.sage);
    coffee(roof.at(2.281*s,0,.844,-s),2.013,.964);
  }
  const stand=f.box(4.099,.503,-10.03,1.149,.981,3.927,p.oak);
  const leaflets=f.trimOn(stand,'near');
  leaflets.box(4.052,1.011,-10.029,1.407,.102,4.064,p.limestone);
  for(let i=0;i<4;i++){
    leaflets.box(3.887,1.079,-11.621+i*1.04,.591,.069,.689,i%2?p.iron:p.white,{ry:.061*i});
    leaflets.box(3.941,1.132,-11.653+i*1.04,.392,.059,.543,i%2?p.paper:p.oak,{ry:.059*i});
  }
}
