import { Frame, Q, p, sides, type Paint } from './kit';
import { casement, eave, flue } from './houses';
import { ironSconce, pilaster, railing } from './masonry';
import { drainage, seasonal } from './weathering';

const stone:Paint=['stone','#c6b59b'];
const lime:Paint=['lime','#dad0b9'];
const ashlar:Paint=['stone','#ac9b83'];
const green:Paint=['steel','#27544d'];
const bronze:Paint=['gold','#8a633e'];
const names=['PASAJE DE LA SEDA','PORTAL DEL SOL','PASAJE DEL HIERRO','PORTAL DE SOMBRA'];

export function arcadeOrder(f:Frame,width:number,thickness:number,paint:Paint,fluted=false){
  const plinth=f.box(0,.419,0,width+.197,.831,thickness+.193,stone);
  const c=f.trimOn(plinth,'medium');
  c.box(0,.147,0,width+.259,.274,thickness+.264,p.curb);
  c.box(0,.286,0,width+.23,.071,thickness+.213,ashlar);
  c.box(0,.8418,0,width+.239,.124,thickness+.22,p.cornice);
  const pier=f.box(0,1.793,0,width,2.104,thickness,paint);
  const capital=f.trimOn(pier,'medium');
  for(const s of sides){
    const casing=capital.at(0,.807,s*(thickness*.5-.011),s===1?0:2);
    pilaster(casing,width-.144,1.942,stone,fluted);
    casing.box(0,1.811,.019,width+.123,.159,.178,p.dressed);
    capital.box(0,2.598+s*.125,0,width+.137+s*.073,.116,thickness+.164,stone);
  }
  f.box(0,2.764,0,width+.261,.132,thickness+.211,p.cornice);
}

export function throughArch(f:Frame,span:number,depth:number,high:number,main:Paint,band:Paint){
  const half=span*.5;
  for(const s of sides){
    const hand=s===1?0:2*Q;
    const block=f.box(s*half*.5,high*.5,0,half+.003,high,.951*depth,main,{shape:'spandrel',ry:hand});
    const trim=f.trimOn(block,'medium');
    for(const dir of sides){
      trim.box(s*half*.503,high*.482,dir*.483*depth,half*1.013,high*.977,.193,band,{shape:'voussoir',ry:hand});
      trim.box(s*half*.506,high*.493,dir*.492*depth,half*1.015,high*.938,.211,p.cornice,{shape:'voussoir',ry:hand});
      for(let j=1;j<=6;j++){
        const a=j*Q/7;
        const x=half*.937*Math.cos(a),y=high*.858*Math.sin(a);
        const angle=Math.atan2(y,x);
        trim.box(s*x,y,dir*(.513*depth+.083),half*.124,.029,.028,ashlar,{rz:s*angle});
      }
    }
  }
  const key=f.box(0,high*.876,0,.227,high*.296,depth+.293,p.cornice);
  const keystone=f.trimOn(key,'near');
  for(const dir of sides){
    keystone.box(0,high*.896,dir*(depth*.5+.092),.289,high*.292,.191,stone);
    keystone.pole(0,high*.861,dir*(depth*.5+.194),.154,.083,bronze,{rx:Q});
  }
}

function oriel(f:Frame,w:number,tone:Paint,index:number){
  const span=f.box(0,1.547,.022,w,1.971,.202,p.walnut);
  const dark=f.trimOn(span,'medium');
  dark.box(0,1.544,.147,w-.083,1.862,.069,p.soot);
  dark.box(0,1.537,.176,w-.176,1.711,.047,index%2?p.paper:p.plaster);
  const glass=f.box(0,1.553,.219,w-.229,1.797,.071,p.sea);
  const bars=f.trimOn(glass,'medium');
  for(const s of sides){
    bars.box(0,1.55+.83*s,.284,w-.177,.052,.109,tone);
    bars.box(s*(w*.5-.079),1.551,.231,.093,1.79,.138,tone);
  }
  for(const j of [-2,-1,0,1,2])bars.box(w*.165*j,1.536,.281,.066,1.873,.14,tone);
  bars.box(0,1.833,.254,w-.069,.085,.133,tone);
  dark.box(0,.537,.235,w+.221,.144,.423,p.cornice);
  dark.box(0,2.554,.073,w+.298,.177,.589,stone,{shape:'moulding'});
}

function balustrade(f:Frame,w:number,s:number){
  const base=f.box(0,.099,.612,w,.211,1.324,p.cornice);
  const iron=f.trimOn(base,'medium');
  iron.box(0,.139,1.252,w+.123,.197,.279,stone,{shape:'moulding'});
  for(const i of [-1,0,1]){
    if(i===-s)continue;
    const x=i*(w*.5-.211);
    iron.box(x,-.097,.58,.128,.10,1.288,p.ironBlue);
    iron.box(x,-.366,.615,.101,.091,1.297,p.ironBlue,{rx:-.514});
  }
  for(const t of sides){
    const post=f.box(t*(w*.5-.067),.738,1.237,.088,1.14,.086,p.iron);
    railing(f.trimOn(post,'medium').at(t*(w*.5-.065),.218,.687,1),1.094,1.1,7);
    iron.pole(t*(w*.5-.069),1.416,1.231,.12,.189,bronze,{shape:'finial'});
  }
  const top=f.box(0,1.301,1.239,w,.11,.128,p.ironBlue);
  railing(f.trimOn(top,'medium').at(0,.22,1.233),w-.154,1.098,Math.round(w/.174));
  const box=f.box(1.742*s,.374,.699,2.168,.363,.571,p.terracotta,{shape:'steppedPot',map:'losa'});
  const soil=f.trimOn(box,'near');
  soil.box(1.748*s,.547,.687,2.032,.069,.481,p.walnut,{shape:'disc',map:'corcho'});
  f.orb(1.76*s,.874,.744,2.241,.886,.708,p.leaf,{foliage:'pot'});
}

export function vaultedLoggia(f:Frame,paint:Paint,number:number){
  const w=17.6,floors=2+number%2,canvas=number%2?p.ironBlue:p.verdigris;
  f.pave(0,0,w,10.816,p.cornice,.071).map='plaza';
  for(const s of sides){
    const flank=f.at(s*8.46,0,0,s);
    const wall=flank.box(0,2.03,0,9.96,4.06,.56,paint);
    const plinth=flank.trimOn(wall,'medium');
    plinth.box(0,.397,.217,9.985,.791,.331,p.curb);
    plinth.box(0,.863,.24,10.027,.149,.493,stone);
    plinth.box(0,3.719,.247,10.088,.311,.432,lime,{shape:'moulding'});
    for(let i=-1;i<=1;i++)casement(flank.at(i*2.841,2.236,.274),1.362,1.633,canvas,i+number,false);
    const rear=f.at(s*5.23,0,-4.75,2);
    const panel=rear.box(0,1.924,0,6.21,3.86,.43,p.sand);
    const strip=rear.trimOn(panel,'medium');
    strip.box(0,.461,.192,6.224,.816,.361,ashlar);
    strip.box(0,.927,.277,6.262,.113,.349,p.limestone);
    casement(rear.at(0,2.288,.191),2.132,1.69,green,number,true);
    pilaster(strip.at(2.917*s,.37,.242),.294,3.366,lime);
    const bay=f.at(4.761*s,0,4.68);
    arcadeOrder(bay,.683,.817,lime,true);
    ironSconce(bay.at(0,1.344,.564));
    throughArch(f.at(6.664*s,2.681,4.688),3.169,.867,1.076,paint,stone);
    seasonal(plinth,s*3.481,.091,.665,.698);
    drainage(plinth.at(s*2.482,0,.578,1),.093,.261,.646);
  }
  throughArch(f.at(0,2.443,4.681),8.896,.884,1.299,paint,stone);
  f.box(0,3.961,0,w,.452,10.451,p.cream);
  const lintel=f.box(0,4.077,5.057,w+.13,.273,.392,lime,{shape:'moulding'});
  const edge=f.trimOn(lintel,'near');
  edge.box(0,3.92,5.076,w,.093,.438,p.dust);
  for(let i=0;i<floors;i++){
    const story=f.at(0,4.18+i*3.13,0);
    for(const s of sides){
      const x=s*4.31;
      story.box(x,1.54,0,8.62,3.09,9.94,paint);
      const top=story.box(x,3.047,0,8.73,.19,10.44,p.salt);
      const trim=story.trimOn(top,'medium');
      trim.box(x,3.017,5.071,8.678,.243,.473,p.cornice,{shape:'moulding'});
      trim.box(x,3.042,-5.124,8.707,.239,.379,p.cornice,{shape:'moulding',ry:Math.PI});
      for(const j of sides)casement(story.at(x+j*1.932,1.536,4.976),1.579,1.927,canvas,number+j+i,i===1);
      const reverse=story.at(x,0,-4.977,2);
      oriel(reverse,5.241,canvas,i+number);
      const flank=story.at(s*8.614,0,0,s);
      oriel(flank,3.462,canvas,i+s);
      for(const j of sides)pilaster(flank.trimOn(top,'medium').at(j*4.201,.049,0),.472,2.886,p.dressed);
      if(!i)balustrade(story.at(x,0,4.921),7.799,s);
    }
  }
  const roof=f.at(0,4.19+floors*3.13,0);
  eave(roof,w+.579,10.84,5.42,.206);
  flue(roof.at(-3.92,0,-2.31),true);
  const plaque=f.sign(0,3.957,5.489,6.224,.65,names[number],p.ivory,p.cobalt);
  plaque.serif=true;
  f.trimOn(plaque,'medium').box(0,3.95,5.365,6.412,.752,.182,p.ironBlue);
}
