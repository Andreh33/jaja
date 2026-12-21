import { Frame, Q, p, sides, type Paint } from '../kit';
import { first, storey, wing, outer, north, south, sideDoor, terrace, bay, span,
  portal, tablet, alabaster, breccia, gilt, copper, biscuit, maroon, pale, ink, stucco } from './layout';

const clay:Paint=['lime','#bc8967'];
const green:Paint=['steel','#355347'];
const deep:Paint=['wood','#362c23'];

export function cornice(f:Frame,w:number,d:number,main:Paint=alabaster) {
  const block=f.box(0,-.243,0,w,.489,d,main,{map:'losa',shape:'moulding'});
  const t=f.trimOn(block,'medium');
  t.box(0,-.521,.148,w,.164,d*.793,breccia,{map:'losa'});
  t.box(0,-.583,.236,w,.041,d*.717,p.cornice,{map:'losa'});
  t.box(0,.026,.097,w,.063,d*.947,p.verdigris);
}

function frenchWindow(f:Frame,w:number,b:number,h:number,frame:Paint,pane:Paint,shutters:number) {
  const light=f.box(0,b+h*.5,-.047,w,h,.095,pane);
  const a=f.trimOn(light,'medium');
  a.box(0,b+h*.5,-.021,w+.052,h+.059,.199,frame,{shape:'grille'});
  for(const s of sides) {
    a.box((w*.5+.051)*s,b+h*.5,.249,.127,h+.171,.224,p.cornice,{shape:'ashlar',map:'losa'});
    if(shutters) {
      // Asymmetric angles and paired shutter leaves. The southern shutters
      // fold part way across the window while the north face is open.
      const angle=Math.min(2.121,shutters*.181*(1+.271*s));
      const width=.857;
      const x=(w*.5+width*.497*Math.cos(angle))*s;
      a.box(x,b+h*.5,.39+Math.sin(angle)*width*.5,width,h-.041,.098,green,
        {shape:'louvre',ry:-s*angle,map:'roble'});
    }
  }
  a.box(0,b+h+.033,.257,w+.326,.178,.273,biscuit,{map:'losa'});
  a.box(0,b-.035,.276,w+.443,.155,.332,p.cornice,{shape:'moulding',map:'losa'});
}

function Juliet(f:Frame,w:number,fluted:boolean){
  const block=f.box(0,.163,.538,w+.614,.267,1.14,biscuit,{shape:'moulding',map:'losa'});
  const t=f.trimOn(block,'medium');
  t.box(0,.772,1.061,w+.469,1.063,.237,p.cornice,{shape:'balustrade',map:'losa'});
  for(const s of sides){
    const x=(w*.5+.127)*s;
    t.box(x,.809,.582,.188,1.026,.976,breccia,{map:'losa',shape:'ashlar'});
    t.box(x,-.206,.596,.276,.598,.688,alabaster,{shape:'ashlar',map:'losa'});
    t.box(x,-.51,.526,.301,.209,.515,alabaster,{shape:'moulding',map:'losa'});
    if(fluted)t.pole(x,-.56,.674,.229,.307,gilt,{shape:'turning'});
  }
}

function panel(f:Frame,w:number,level:number,seq:number,principal:boolean,plane:Paint){
  const skin=level===0?biscuit:plane;
  const shutters=(seq*7+level*13)%5;
  const opening=level===1&&principal?3.167:level===2?2.447:2.881;
  const foot=level===1&&principal?.322:level===2?1.193:1.021;
  const height=level===1?3.344:level===2?2.658:2.95;
  const frame=principal&&level===1?ink:deep;
  const glass=level===2?p.glass:(seq+level)%3===1?p.sea:p.glass;
  const above=foot+height;
  const bottom=f.box(0,foot*.5,0,opening,foot,.517,skin);
  const under=f.trimOn(bottom,'medium');
  if(level===2||level===0){
    under.box(0,foot*.46,.263,opening-.154,foot*.69,.113,alabaster,{shape:'plaque',map:'losa'});
    under.box(0,.07,.07,opening-.053,.173,.657,breccia,{map:'losa'});
  }
  const cap=storey-.285;
  const head=f.box(0,(cap+above)*.5,0,opening,cap-above,.514,skin);
  const over=f.trimOn(head,'medium');
  frenchWindow(f,opening,foot,height,frame,glass,principal?0:shutters+1);
  if(level===1){
    if(principal)Juliet(f,opening,true);
    over.box(0,above+.233,.271,opening+.486,.341,.41,alabaster,{shape:'moulding',map:'losa'});
    over.box(0,above+.597,.28,opening*.84,.339,.071,p.paving,{shape:'plaque',map:'losa'});
    if(principal)for(const s of sides){
      over.box(s*opening*.298,above+.689,.336,opening*.61,.622,.174,p.cornice,
        {shape:'wedge',ry:s===1?2*Q:0,map:'losa'});
      over.box(s*opening*.304,above+.701,.391,opening*.655,.139,.239,biscuit,
        {rz:-s*.317,shape:'ashlar',map:'losa'});
    }
  }else if(level===0){
    over.box(0,above+.319,.321,.291,.664,.257,p.cornice,{shape:'keystone',map:'losa'});
    for(const s of sides)
      over.box(s*opening*.243,above+.211,.299,opening*.387,.19,.149,alabaster,{map:'losa'});
  }else {
    over.box(0,above+.283,.225,opening+.564,.237,.364,p.cornice,{map:'losa',shape:'moulding'});
  }
  const col=(w-opening)*.5;
  for(const s of sides) {
    const x=(w-col)*.5*s;
    const wall=f.box(x,cap*.5,0,col,cap,.522,skin);
    const t=f.trimOn(wall,'medium');
    if(level===0) {
      t.box(x,.322,.058,col,.658,.592,breccia,{map:'granito'});
      if(principal){
        const count=7;
        for(let i=0;i<count;i++){
          const h=(cap-.656)/count;
          t.box(x,.656+h*(i+.5),.251,col-.018,h-.008,.101,biscuit,{map:'losa',shape:'ashlar'});
        }
      }
    }else if(principal){
      const dx=x+(col*.5-.132)*s;
      t.box(dx,cap*.462,.289,.264,cap*.887,.206,alabaster,{map:'losa',shape:'ashlar'});
      t.box(dx,cap-.534,.313,.272,.417,.311,p.cornice,{shape:'moulding',map:'losa'});
      t.box(dx,.334,.296,.278,.682,.31,biscuit,{shape:'ashlar',map:'losa'});
    }
  }
  const ledge=f.box(0,cap+.141,0,w,.281,.754,p.limestone,{map:'losa'});
  const t=f.trimOn(ledge,'medium');
  t.box(0,cap-.063,.263,w,.233,.295,alabaster,{shape:'moulding',map:'losa'});
  if(level===2){
    t.box(0,cap-.26,.329,w,.582,.817,alabaster,{shape:'moulding',map:'losa'});
    t.box(0,cap+.225,.357,w,.189,.795,breccia,{map:'losa'});
    t.box(0,cap+.297,.359,w,.063,.844,copper);
  }
}

function lowerGate(f:Frame,w:number,side:boolean) {
  const inner=w-.829;
  for(const s of sides) {
    const pier=f.at((w*.5-.207)*s,0,0);
    const stone=pier.box(0,1.503,0,.419,3.012,.794,biscuit,{map:'losa'});
    const trim=pier.trimOn(stone,'medium');
    trim.box(0,2.879,.068,.646,.299,.885,p.cornice,{map:'losa',shape:'moulding'});
    trim.box(0,.422,.06,.567,.827,.854,breccia,{map:'granito'});
  }
  portal(f.at(0,2.974,0),inner,1.875,.693,biscuit);
  const architrave=f.box(0,5.189,0,w,.742,.784,biscuit,{map:'losa'});
  f.trimOn(architrave,'medium').box(0,5.46,.163,w,.194,.812,alabaster,{shape:'moulding',map:'losa'});
  tablet(f.at(0,5.104,.458),3.327,.423,side?'GALERÍA':'ARCHIVO');
}

function parapet(f:Frame,w:number,ornate:boolean){
  const base=f.box(0,.328,0,w,.687,.446,p.cream,{map:'losa'});
  const t=f.trimOn(base,'medium');
  t.box(0,.685,.014,w,.136,.525,p.cornice,{map:'losa',shape:'ashlar'});
  if(ornate){
    const balcony=t.at(0,0,.167);
    balcony.box(0,.352,0,w-.648,.483,.213,breccia,{shape:'plaque',map:'losa'});
    balcony.box(0,.345,.056,w-.77,.268,.125,maroon,{shape:'ashlar',map:'azulejo'});
  }
}

export function sidesAndRear(f:Frame){
  for(const s of sides){
    // South office fronts stop behind the central loggia. Across the rear,
    // a matching plinth steps down to the archive and the service avenue.
    for(const front of [true,false]){
      const z=front?south:north;
      for(let i=0;i<4;i++){
        const dx=(wing+(i+.5)*bay)*s;
        const origin=f.at(dx,0,z,front?0:2);
        for(let level=0;level<3;level++){
          panel(origin.at(0,first+level*storey,0),bay,level,i+12+2*s,front,front?stucco:clay);
        }
        parapet(origin.at(0,terrace,0),bay,front);
      }
    }
    for(let i=0;i<8;i++){
      const origin=f.at(outer*s,0,south-(i+.5)*span,s);
      for(let level=0;level<3;level++){
        const unit=origin.at(0,first+level*storey,0);
        if(i===3&&level===0)lowerGate(unit,span,true);
        else panel(unit,span,level,i+3,level===1&&(i===0||i===7),i>=3&&i<=4?p.cream:clay);
      }
      parapet(origin.at(0,terrace,0),span,false);
    }
    tablet(f.at(outer*s+s*.448,first+1.995,sideDoor+3.335,s),1.452,.522,s===1?'PLENOS':'REGISTRO');
    const corner=f.at(wing*s,first,-2.083,s);
    for(let level=0;level<3;level++){
      const block=corner.box(0,storey*(level+.5),0,2.253,storey,.563,level===0?biscuit:stucco);
      const m=corner.trimOn(block,'medium');
      m.box(0,storey*(level+1)-.159,.162,2.256,.295,.496,p.cornice,{shape:'moulding',map:'losa'});
      m.box(0,storey*(level+.5),.271,1.351,3.759,.119,biscuit,{shape:'plaque',map:'losa'});
    }
  }
  for(let i=-2;i<=2;i++){
    const origin=f.at(i*5.6,0,north,2);
    for(let level=0;level<3;level++){
      const floor=origin.at(0,first+level*storey,0);
      if(!i&&!level)lowerGate(floor,5.6,false);
      else panel(floor,5.6,level,i+7,level===1,i===0?p.ochre:p.plaster);
    }
    parapet(origin.at(0,terrace,0),5.6,true);
  }
}

export function shaft(f:Frame,diameter:number,h:number,bold=false) {
  const foot=f.pole(0,.404,0,1.627*diameter,.817,breccia,{map:'losa',shape:'doric'});
  const cuff=f.trimOn(foot,'medium');
  cuff.pole(0,.564,0,diameter*1.39,.068,gilt);
  const column=f.pole(0,h*.5,0,diameter,h-1.383,p.cornice,{map:'losa',shape:'pulvinus'});
  const groove=f.trimOn(column,'medium');
  for(const y of [.895,h-.976]){
    groove.pole(0,y,0,diameter*1.071,.106,biscuit,{map:'losa'});
    if(bold)groove.pole(0,y+.016,0,diameter*1.087,.054,gilt);
  }
  f.pole(0,h-.409,0,diameter*1.695,.829,alabaster,{map:'losa',shape:'acanthus'});
}

export function band(f:Frame,w:number,label?:string){
  const strip=f.box(0,.623,0,w,1.256,.738,pale,{map:'losa'});
  const m=f.trimOn(strip,'medium');
  m.box(0,.156,.192,w,.195,.614,biscuit,{map:'losa',shape:'moulding'});
  m.box(0,1.071,.276,w,.269,.487,alabaster,{map:'losa',shape:'moulding'});
  if(label)tablet(f.at(0,.617,.414),w-.509,.761,label);
}
