import { storeEdge } from './repair';
import { Frame, p, sides, type Paint } from './kit';
import { blade, exhibit, linearLight, marquee, railLight } from './letterpress';
import { cornice, ironSconce, pilaster } from './masonry';
import { display, type Motif } from './facades';

type Profile={
  width:number;
  height:number;
  lining:Paint;
  edge:Paint;
  joinery:Paint;
  kind:'atelier'|'galleria'|'food'|'workshop'|'motors'|'villa';
  blade?:number;
  bladeAspect?:number;
};

// Exact storefront colours were sampled alongside the portfolio imagery. The
// painted shell uses a separate, less saturated palette from the printed logos.
const pine:Paint=['steel','#1a3e30'],ocean:Paint=['steel','#153468'];
const night:Paint=['steel','#1f293d'];
const oxblood:Paint=['wood','#62283a'],blush:Paint=['stone','#e6cebc'];
const lagoon:Paint=['steel','#00485d'],lemon:Paint=['steel','#e08b2d'];
const profiles:Record<Motif,Profile>={
  silk:{width:5.49,height:1.548,lining:p.limestone,edge:p.bronzeDark,joinery:p.bronze,kind:'atelier',blade:1.956,bladeAspect:2.313},
  'orange-blossom':{width:8.962,height:1.515,lining:p.walnut,edge:p.bronze,joinery:p.bronzeDark,kind:'galleria',blade:1.956,bladeAspect:2.135},
  mirror:{width:4.96,height:1.544,lining:blush,edge:p.brass,joinery:p.bronzeDark,kind:'atelier',blade:1.851,bladeAspect:2.194},
  arcade:{width:4.09,height:1.644,lining:['steel','#972826'],edge:['steel','#e6a331'],joinery:['steel','#831920'],kind:'galleria',blade:1.937,bladeAspect:2.01},
  produce:{width:6.293,height:1.722,lining:pine,edge:p.maple,joinery:pine,kind:'food',blade:1.813,bladeAspect:2.472},
  grill:{width:4.256,height:1.866,lining:p.iron,edge:lemon,joinery:p.walnut,kind:'food',blade:1.784,bladeAspect:1.998},
  motor:{width:11.54,height:1.597,lining:pine,edge:['steel','#b3cc5a'],joinery:pine,kind:'workshop',blade:2.598,bladeAspect:4.41},
  key:{width:9.816,height:1.571,lining:ocean,edge:['steel','#3675b5'],joinery:ocean,kind:'workshop',blade:2.389,bladeAspect:3.72},
  estate:{width:10.483,height:1.596,lining:night,edge:['steel','#b62d32'],joinery:night,kind:'motors',blade:2.599,bladeAspect:4.46},
  terrace:{width:10.233,height:1.547,lining:lagoon,edge:p.nickel,joinery:lagoon,kind:'villa',blade:2.391,bladeAspect:4.251},
  sails:{width:8.731,height:1.472,lining:p.iron,edge:p.brass,joinery:p.ironBlue,kind:'villa',blade:1.272,bladeAspect:1.222},
};

function reveal(f:Frame,x:number,span:number,top:number,bottom:number,n:number,joinery:Paint,fluted:boolean){
  const h=top-bottom;
  const u=span/n;
  for(let i=0;i<n;i++){
    const t=f.at(x+(i-(n-1)*.5)*u,(bottom+top)*.5,0);
    const pane=t.box(0,0,-.116,u-.036,h,.072,p.mirror);
    const mullion=t.trimOn(pane);
    for(const s of sides){
      mullion.box(s*(u-.047)*.5,0,-.064,.047,h+.061,.166,joinery);
      mullion.box(0,s*h*.5,-.069,u,.105,.196,joinery);
    }
    if(fluted){
      mullion.box(0,h*.36,-.031,u,.063,.133,joinery);
      for(const s of sides)mullion.box(s*u*.222,h*.436,-.039,.021,h*.116,.065,joinery);
    }
    if(i===n-1||i===0){
      const shoe=t.box((i===0?-1:1)*(u*.5-.059),0,.005,.112,h,.232,joinery);
      t.trimOn(shoe).box((i===0?-1:1)*(u*.5-.059),0,.128,.045,h-.238,.046,p.zinc);
    }
  }
}

function trimFront(f:Frame,span:number,scheme:Profile,motif:Motif,label:string,brand:string){
  const {lining,edge,height,width,kind}=scheme;
  const modern=kind==='motors'||kind==='workshop'||kind==='villa';
  const low=kind==='food';
  const midY=motif==='grill'?4.231:modern?4.286:4.17;
  const deck=modern?1.294:.865;
  const top=f.box(0,4.292,.252,span+.103,1.581,.817,lining,{map:modern?'esmalte':undefined});
  const casing=f.trimOn(top);
  casing.box(0,3.535,.541,span+.126,.091,.435,edge);
  casing.box(0,4.982,.497,span+.172,.152,.608,edge);
  if(modern){
    const extension=motif==='estate'?2.479:motif==='terrace'?1.916:1.373;
    for(const s of sides){
      const canopy=f.box(span*.251*s,3.541,extension*.499,span*.504,.148,extension,lining);
      const rib=f.trimOn(canopy);
      rib.box(span*.251*s,3.504,extension,span*.503,.127,.067,edge);
      rib.box(span*.251*s,3.452,extension-.227,span*.461,.038,.06,p.light);
      for(let j=0;j<4;j++)rib.box(s*span*(.117*j+.07),3.424,extension*.497,.047,.087,extension-.091,p.nickel);
    }
    for(let i=-6;i<=6;i++)casing.box(span*.074*i,4.249,.664,.031,1.194,.036,p.ironBlue);
  }else if(!low){
    cornice(casing.at(0,4.821,.278),span,.584,kind==='atelier'?p.cornice:lining);
    for(let i=-8;i<=8;i++)casing.box(i*span*.059,4.669,.687,.104,.12,.171,edge);
  }else {
    casing.box(0,4.768,.434,span,.17,.813,edge);
    casing.box(0,4.762,.874,span-.211,.075,.112,p.light);
  }
  if(motif==='mirror'){
    const light=f.box(0,4.29,.738,span-.301,1.232,.189,blush,{map:'granito'});
    const carve=f.trimOn(light);
    for(let i=-7;i<=7;i++)carve.box(i*.941,4.24,.854,.027,1.24,.024,p.bronze);
  }
  if(motif==='estate'){
    for(const s of sides)for(let i=0;i<4;i++)casing.box(s*6.411,3.811+i*.283,.705,1.926,.098,.111,i===3?edge:p.zinc);
  }
  if(motif==='orange-blossom'){
    for(const s of sides){
      const fabric=s===-1?p.gold:oxblood;
      casing.box(s*6.911,4.169,.723,4.28,.97,.141,fabric);
      casing.box(s*6.918,4.169,.807,4.081,.79,.087,p.walnut);
      f.sign(6.911*s,4.158,.851,3.55,.615,s<0?'LOS LEONES':'NUPTIAE',p.walnut,p.brass).serif=true;
    }
  }
  const depth=modern?deck+.059:1.125;
  const face=marquee(f.at(0,midY,depth),brand,label,width,height,lining);
  const bracket=f.trimOn(face);
  for(const s of sides){
    const x=(width*.5-.293)*s;
    bracket.box(x,midY,deck*.5,.204,.937,deck-.217,lining);
    bracket.box(x,midY+height*.5+.147,depth-.117,.112,.166,.829,lining);
    bracket.pole(x,midY+height*.5+.041,depth+.22,.118,.077,p.light);
  }
  if(scheme.blade){
    const side=motif==='motor'||motif==='mirror'||motif==='terrace'?-1:1;
    blade(f.at(side*(span*.5-.504),2.519,.58),brand,label,scheme.blade,scheme.blade/(scheme.bladeAspect??2),lining);
  }
}

function threshold(f:Frame,s:number,span:number,gap:number,motif:Motif){
  const {kind,lining,edge,joinery}=profiles[motif];
  const modern=kind==='motors'||kind==='workshop'||kind==='villa';
  const classical=kind==='atelier'||motif==='orange-blossom';
  const isShop=kind==='galleria'||kind==='atelier'||kind==='villa';
  const low=kind==='motors'||motif==='motor'||classical||motif==='arcade';
  const open=kind==='food';
  const x=s*(gap+span*.5);
  const w=span-.181;
  const h=low?.32:open?.672:1.007;
  const sill=f.box(x,h*.5,0,span,h,.571,lining);
  const surround=f.trimOn(sill);
  surround.box(x,h-.056,.143,span,.124,.479,edge);
  surround.box(x,.133,.003,span,.243,.687,modern?lining:p.curb);
  if(!open)reveal(f,x,w,3.519,h,kind==='motors'||motif==='motor'?1:kind==='atelier'?2:3,joinery,classical);
  else{
    const top=f.box(x,3.151,.009,w,.727,.173,lining);
    const lower=f.trimOn(top);
    for(let i=0;i<8;i++)lower.box(x,2.882+.081*i,.091,w-.091,.057,.118,joinery);
    lower.box(x,2.788,.124,w,.059,.191,edge);
    f.box(x,1.057,.011,w,.893,.194,lining);
  }
  const outside=gap+span-.214;
  for(const position of [gap,outside]){
    const pil=f.box(s*position,1.948,.101,.438,3.897,.676,lining,{map:modern?'esmalte':undefined});
    const column=f.trimOn(pil);
    storeEdge(f.at(s*position,0,0),s,position===outside,modern,classical,pil);
    if(modern){
      column.box(s*position,1.837,.497,.456,3.425,.167,lining);
      column.box(s*position,1.891,.577,.097,3.15,.048,edge);
      column.box(s*position,3.41,.671,.107,.223,.126,p.light);
      column.box(s*position,.381,.244,.559,.742,.738,lining);
      if(kind==='villa')for(let j=-1;j<=1;j++)column.box(s*position+j*.113,2.018,.657,.079,2.91,.094,p.oak);
    }else{
      pilaster(column.at(position*s,.693,.437),.491,2.731,lining,classical);
      column.box(position*s,.377,.128,.561,.744,.711,p.dust);
      column.box(position*s,.709,.127,.623,.147,.791,edge);
    }
  }
  if(classical)ironSconce(f.at(s*gap,2.044,.495));
  else if(open)linearLight(f.at(x,2.734,.14),w-.193,lining);
  if(isShop){
    const door=f.at(s*(gap-.092),0,-.915,s);
    const pane=door.box(0,1.751,0,1.569,3.458,.092,p.mirror);
    const frame=door.trimOn(pane);
    for(const i of sides){
      frame.box(i*.76,1.764,0,.094,3.466,.144,joinery);
      frame.box(0,1.767+i*1.686,0,1.651,.132,.153,joinery);
    }
    frame.box(0,.229,0,1.457,.256,.14,joinery);
    frame.box(s*.531,1.346,-.141,.053,.813,.073,edge);
    for(const i of sides)frame.box(s*.531,1.341+i*.353,-.084,.055,.057,.133,edge);
  }
  display(f.at(x,0,0),span,s,motif);
  return x;
}

export function frontage(f:Frame,motif:Motif,w:number,opening:number,label:string,brand:string){
  const gap=opening*.5,span=(w-opening)*.5;
  trimFront(f,w,profiles[motif],motif,label,brand);
  for(const s of sides)threshold(f,s,span,gap,motif);
}

// In the boutiques the mirrors and garment rails frame the rear prints.
// In the workshops allow for the depth of the shelves on each side.
const wallPrints:Record<string,{rearX?:number;sideZ?:number}>={
  'jdc-gallery':{rearX:7.218},
  'los-leones-nuptiae':{rearX:5.898},
  '05-maquinaria':{sideZ:-16.258},
  'gonzalez-del-viejo':{sideZ:-9},
  'precios-locos':{sideZ:-7.2},
  'gigantes-street-food':{sideZ:-5.883},
  'my-special-hair':{sideZ:-7.3},
  'quality-homes':{sideZ:-10},
  'toldos-noa':{sideZ:-10},
};
export function portfolio(f:Frame,project:string,depth:number,width:number,frame:Paint=p.ironBlue,vertical=false){
  const sx=wallPrints[project]?.rearX??(width*.5+1.55)*.5;
  const sideZ=wallPrints[project]?.sideZ??-depth*.5+.917;
  for(const s of sides){
    const first=s<0;
    const slot=first?0:1;
    exhibit(f.at(s*sx,2.326,-depth+.311),project,slot,!first&&vertical?1.479:2.802,!first&&vertical?1.972:1.699,frame);
    const v=vertical&&first;
    exhibit(f.at((width*.5-.546)*s,2.361,sideZ,-s),project,first?2:3,v?1.464:2.263,v?1.952:1.738,frame);
    railLight(f.at(s*width*.228,4.476,-depth*.396,-s),depth*.555,4);
  }
}
