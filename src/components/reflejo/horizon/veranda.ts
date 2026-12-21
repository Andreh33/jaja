import { finish, random, tinted, type Pigment } from './batch';
import { Frame } from './frame';

const rail = 0x243330;
const trim = 0xcbb89b;
const fabric = [0x26374a,0x842f2a,0x36554d,0x874c32,0x3f4544];
const pottery = [0x8e4632,0xa95840,0x8a6c45,0x4a645f];
const leaves = [0x2d5124,0x354734,0x4b5c33,0x64713f];
const flowers = [0xc7393d,0xe68c80,0xe36151,0xefdfca,0x852947];
const pick = <T>(next:()=>number, colors:T[])=>colors[Math.floor(next()*colors.length)];

export function awning(f: Frame, width:number, colour: Pigment, depth:number, compact:boolean) {
  const x = width*.5, edge = -.37*depth;
  f.quad([-x,edge,depth],[x,edge,depth],[x,0,0],[-x,0,0],colour,finish.duck,.75);
  f.panel(0,edge-.092,depth,width,.184,colour,finish.duck,.68);
  f.b.near(()=>{
    f.beam([-x,edge,depth],[x,edge,depth],.029,rail);
    for(const s of [-1,1]){
      const a=s*(x-.077);
      f.beam([a,edge-.57,0],[a,edge-.053,depth-.07],.023,trim);
      if(!compact)f.beam([a,-.04,0],[a,edge-.053,depth-.07],.026,rail);
    }
  });
}

function planter(f: Frame, width:number, next:()=>number, compact:boolean) {
  const foliage = pick(next,leaves), flower=pick(next,flowers);
  const clay = pick(next,pottery);
  const r = width*.5;
  f.quad([-r+.046,0,.104],[r-.046,0,.104],[r,.24,.14],[-r,.24,.14],clay,finish.plaster,.37);
  f.quad([-r,.24,.14],[r,.24,.14],[r,.24,-.16],[-r,.24,-.16],0x293329);
  for(const s of [-1,1]){
    const b=s*(r-.046), a=s*r;
    f.quad([b,0,-.131],[b,0,.104],[a,.24,.14],[a,.24,-.16],clay,finish.plaster,.37);
  }
  for(let i=0;i<width*6;i++){
    const x=-r+i/6, h=.25+.25*next();
    const drift=.163*(next()-.5);
    f.tri([x-.17,.225,-.084],[x+.117,.23,.087],[x+drift,h,.09],foliage,finish.trees);
    f.tri([x-.12,.224,.108],[x+.142,.244,.082],[x-.16+drift,.164*next(),.29],tinted(foliage,.82),finish.trees);
    if (!compact || i%2===0) {
      f.tri([x+drift-.054,h-.04,.103],[x+drift+.065,h-.055,.141],[x+drift,h+.057,.083],flower);
    }
  }
}

export function veranda(f: Frame, width:number, compact:boolean, shade:number, seed:number) {
  const next = random(seed*101);
  const l = -width*.5, r = width*.5;
  const h = .95;
  f.box(0,0,.365,width+.17,.171,.873,trim,finish.masonry,.34);
  f.panel(0,-.146,.023,width+.136,.21,0x8b7b62,finish.shade,.25);
  for (const x of [l,r]) {
    f.beam([x,0,.78],[x,h,.78],.043,rail);
    f.beam([x,h,.78],[x,h,.07],.036,rail);
  }
  f.beam([l,h,.78],[r,h,.78],.041,rail);
  f.beam([l,.19,.78],[r,.19,.78],.026,rail);
  const spacing = compact?.33:.215;
  const count = Math.ceil(width/spacing);
  for (let i=1;i<count;i++){
    const x = l+i*(width/count);
    if(i%3===0) f.panel(x,.54,.78,.045,.858,rail,finish.metal);
    else f.b.near(()=>f.panel(x,.54,.78,.035,.858,rail,finish.metal));
  }
  const shadeWidth = width*(.36+.44*next());
  const offset = (next()-.5)*(width-shadeWidth);
  const cloth = pick(next,fabric);
  if (shade<.54) awning(f.at(offset,2.4,.15),shadeWidth,cloth,.94+next()*.41,compact);
  else if(shade<.8) {
    // Privacy cloth tied inside the handrail.
    f.quad([offset-shadeWidth*.5,.21,.69],[offset+shadeWidth*.5,.21,.69],
      [offset+shadeWidth*.5,.93,.739],[offset-shadeWidth*.5,.93,.739],cloth,finish.duck,.67);
  }
  const spacing2 = Math.ceil(width/2.2);
  f.b.near(()=>{
    for(let i=0;i<spacing2;i++){
      const x=l+(i+.5)*width/spacing2;
      if(!compact){
        f.beam([x,-.55,.064],[x,-.071,.68],.051,0x51483e);
        f.beam([x,-.441,.062],[x,-.067,.46],.024,rail);
      }
      if(next()<.49)planter(f.at(x,.68,.921),Math.min(1.11,width/spacing2-.09),next,compact);
    }
    f.panel(0,-.03,.812,width+.14,.056,0xa89072,finish.shade);
    if(!compact)f.beam([l,.864,.78],[r,.864,.78],.026,rail);
  });
}

export function casing(f:Frame,width:number,height:number, colour:Pigment, front:boolean, compact:boolean) {
  const r = width*.5, t=height*.5;
  const left = -r-.089, right = r+.089, bottom = -t-.072, top=t+.103;
  const relief=.218;
  const inner=tinted(colour,.56), shade=tinted(colour,.41);
  // Splayed stone cheeks, intrados and lintel. The glazing remains at the
  // back of the reveal, making the aperture narrow at grazing incidence.
  f.quad([-r,-t,.049],[-r,t,.049],[left,top,relief],[left,bottom,relief],inner,finish.plaster,.69);
  f.quad([r,-t,.049],[r,t,.049],[right,top,relief],[right,bottom,relief],inner,finish.plaster,.69);
  f.quad([-r,t,.049],[r,t,.049],[right,top,relief],[left,top,relief],shade);
  f.panel(0,t+.114,relief,width+.32,.125,colour);
  for(const side of [-1,1]){
    const x=side*(r+.138);
    f.panel(x,0,relief,.105,height+.179,colour);
    if(!compact) f.quad([x+side*.05,bottom,relief],[x+side*.05,bottom,.002],
      [x+side*.05,top,.002],[x+side*.05,top,relief],inner);
  }
  if(front) {
    f.panel(0,t-.013,relief+.014,width+.54,.078,trim);
    f.panel(0,-t+.084,relief,width+.22,.15,tinted(colour,.82));
  }
}

export function jalousie(f:Frame,x:number, y:number,w:number,h:number,ink:number,halfOpen:boolean){
  for(const side of [-1,1]) {
    const inset=side*(w*.5+.197);
    const outer=side*(w*.914+.197);
    const edge=halfOpen && side===1?.37:.25;
    f.quad([x+inset,y-h*.5,.233],[x+outer,y-h*.5,edge],
      [x+outer,y+h*.5,edge],[x+inset,y+h*.5,.233],ink,finish.louvers,.84);
  }
}
