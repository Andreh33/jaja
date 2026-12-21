import { scaleVilla } from './villa';
import { colourCard } from './capillary';
import { appliances } from './appliances';
import { atelierWindow } from './tailoring';
import { Frame, Q, p, sides } from './kit';

export type Motif =
  | 'silk' | 'orange-blossom' | 'mirror' | 'arcade'
  | 'produce' | 'grill' | 'motor' | 'key'
  | 'estate' | 'terrace' | 'sails';

function produce(f:Frame,span:number,side:number){
  const length=span*.257;
  const shelf=f.box(0,.783,-.284,span-.615,1.361,.297,p.timber);
  const bars=f.trimOn(shelf);
  bars.box(0,1.076,0,span-.561,.134,1.141,p.oak);
  for(let i=-1;i<=1;i++){
    const t=f.at(i*span*.292,1.247,0);
    const box=t.box(0,0,0,length,.183,1.021,p.timber,{rx:.279});
    const slats=t.trimOn(box);
    for(const s of sides){
      slats.box(s*(length*.5-.061),.152,0,.127,.316,1.084,p.maple,{rx:.279});
      slats.box(0,.156-s*.132,s*.486,length,.267,.068,p.oak);
      slats.box(0,.236-s*.132,s*.492,length*.361,.052,.093,p.walnut);
    }
    const fruit=t.orb(0,.219,.061,.215,.209,.202,side>0?p.sun:p.red);
    const crop=t.trimOn(fruit);
    for(let j=-3;j<=3;j++)for(let k=-1;k<=1;k++){
      if(j===0&&k===0)continue;
      const paint=side===1?(j%3?p.sun:p.ochre):(j%2?p.red:p.coral);
      crop.orb(j*length*.122,.253-k*.059+.019*(j%3),k*.236,.22,.21,.203,paint);
    }
  }
  f.sign(0,2.431,.079,2.866,.511,side>0?'NARANJAS':'TOMATES',p.ironBlue,p.ivory);
}

function grill(f:Frame,span:number,side:number){
  const top=f.box(0,1.114,0,span-.802,.123,.84,p.walnut);
  const shelves=f.trimOn(top);
  shelves.box(0,1.211,0,span-.837,.059,.93,p.limestone);
  for(let i=-3;i<=3;i++){
    const h=i%2?.498:.306;
    const bottle=f.pole(i*.391,1.24+h*.5,0,.192,h,[p.ironBlue,p.coral,p.teal,p.gold][(i+3)%4]);
    const neck=f.trimOn(bottle).at(i*.391,1.239+h,0);
    neck.pole(0,.049,0,.072,.149,p.verdigris);
    neck.pole(0,.117,0,.088,.069,p.brass);
    neck.pole(0,-h*.5,0,.196,h*.416,p.paper);
  }
  f.sign(0,2.478,.121,3.518,.623,side===1?'PARA LLEVAR':'PEDIDOS',p.ironBlue,p.ivory);
}

function industrial(f:Frame,span:number){
    const rack=f.box(0,2.07,-.12,span-.661,1.794,.145,p.walnut);
    const panel=f.trimOn(rack);
    for(const s of sides)panel.box(0,2.07+s*.821,-.037,span-.616,.13,.193,p.oak);
    for(let i=-2;i<=2;i++){
      const tool=f.at(i*.776,2.101,0);
      tool.box(0,-.058,0,.099,1.256,.098,p.maple,{rz:-.107});
      const head=tool.box(.063,.514,0,.445,.203,.153,i%2?p.lead:p.nickel,{rz:-.107});
      const steel=tool.trimOn(head);
      steel.box(-.153,.531,0,.094,.253,.196,p.iron);
      steel.box(-.032,-.501,0,.115,.298,.117,p.ironBlue,{rz:-.107});
    }
}

function radial(f:Frame,span:number){
  for(const i of sides){
    const tyre=f.at(i*span*.217,1.908,0);
    const body=tyre.pole(0,0,0,1.204,.286,p.rubber,{rx:Q});
    const rim=tyre.trimOn(body);
    rim.pole(0,0,.136,.938,.083,p.nickel,{rx:Q});
    rim.pole(0,0,.171,.828,.089,p.ironBlue,{rx:Q});
    for(let j=0;j<5;j++)rim.box(0,0,.235,.803,.053,.082,p.zinc,{rz:j*Math.PI/5});
    rim.pole(0,0,.267,.181,.076,p.bronzeDark,{rx:Q});
    rim.box(0,-.737,0,1.004,.311,.326,p.lead);
  }
}

function blinds(f:Frame,span:number){
  f.box(0,3.349,0,span-.237,.139,.949,p.ironBlue);
  for(let i=-2;i<=2;i++){
    const x=i*(span*.164);
    const len=1.681-.328*((i+3)%3);
    const cover=f.box(x,3.287-len*.5,-.05,span*.149,len,.057,[p.yellow,p.sage,p.redAwning,p.linen,p.yellow][i+2]);
    const seam=f.trimOn(cover);
    seam.pole(x,3.287-len,-.05,.142,span*.148,p.oak,{rz:Q});
    for(const s of sides)seam.box(x+s*span*.061,3.287-len*.5,-.021,.028,len,.015,p.linen);
  }
}

export function display(f:Frame,span:number,side:number,motif:Motif){
  if(motif==='silk'||motif==='orange-blossom')return atelierWindow(f,span,side,motif==='orange-blossom');
  if(motif==='motor')return;
  if(motif==='arcade')return appliances(f,span,side);
  const front=f.at(0,0,-.447);
  const table=front.box(0,.731,0,span-.456,.568,.642,p.walnut);
  const plinth=front.trimOn(table);
  plinth.box(0,1.012,0,span-.375,.071,.693,p.oak);
  plinth.box(0,.239,0,span-.572,.45,.538,p.ironBlue);
  switch(motif){
    case 'mirror': return colourCard(front,span,side);
    case 'produce': return produce(f.at(0,0,.818),span,side);
    case 'grill': return grill(f.at(0,0,.631),span,side);
    case 'key': return industrial(front,span);
    case 'estate': return radial(front,span);
    case 'terrace': return scaleVilla(front,span,side);
    case 'sails': return blinds(front,span);
  }
}
