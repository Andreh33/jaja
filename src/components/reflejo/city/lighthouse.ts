import { Frame, Q, p, sides, trim } from './kit';
import { compass } from './square';
import { arc, cornice, ironSconce, pilaster, plinth } from './masonry';

// Two turns with four landings each. The same small offset across a corner
// connects both flights even after a contour is reversed in the map.
export const beacon = { z:94.4, side:3.84, run:5.28, width:2.4, rise:3.2, steps:11, levels:8 };

function flight(wall:Frame,i:number){
  const {side,run,width,rise,steps}=beacon;
  const rail=Math.atan(rise/run);
  const core=wall.box(0,1.6,0,5.2,3.2,5.2,i%2?p.brick:p.stone);
  const inner=wall.trimOn(core);
  for(const s of sides){
    inner.box(s*2.568,.29,0,.137,.466,5.279,p.curb);
    inner.box(0,.29,s*2.568,5.279,.466,.137,p.curb);
  }
  for(let j=0;j<steps;j++){
    const step=wall.at(side,(j+.5)*rise/steps,run*(.5-(j+.5)/steps));
    const slab=step.box(0,0,0,width,rise/steps,run/steps,p.salt,{tread:rise/steps});
    step.trimOn(slab).box(0,.113,.205,width,.071,.091,p.curb);
  }
  wall.box(side,rise-.16,-side,width,.32,width,p.dressed);
  const support=wall.box(5.03,2.52,0,.087,.089,6.32,p.bronzeDark,{rx:rail,...trim});
  const handrail=wall.trimOn(support);
  handrail.box(5.03,2.166,0,.039,.037,6.282,p.iron,{rx:rail});
  for(let j=-4;j<=4;j++)handrail.box(5.03,2.079+j*.294,-j*.481,.036,.993,.048,p.iron);
  wall.box(5.025,rise+.9,-side,.086,.093,width,p.ironBlue);
  wall.box(side,rise+.9,-5.025,width,.093,.086,p.ironBlue);
  for(const z of [-4.94,-2.62,2.62]){
    const h=z>0?1.12:4.22;
    wall.pole(5,h/2,z,.135,h,p.ironBlue);
  }
}

function sideLight(f:Frame,index:number){
  const band=index===3||index===4;
  const offwhite=band?p.brickDark:p.dust;
  const tint=band?p.brick:p.putty;
  const bottom=f.box(0,.467,5.321,7.618,.934,.543,tint);
  const stone=f.trimOn(bottom);
  stone.box(0,.078,5.561,7.689,.135,.207,offwhite);
  stone.box(0,.905,5.489,7.981,.113,.509,p.limestone);
  stone.box(0,.998,5.473,7.867,.103,.621,p.dressed);
  const mullion=f.box(0,2.098,5.333,.541,2.198,.596,offwhite);
  const splay=f.trimOn(mullion);
  splay.box(0,2.118,5.629,.34,2.159,.086,tint);
  for(const s of sides){
    const returnWall=f.box(2.782*s,2.078,5.317,2.189,2.244,.552,tint);
    const trim=f.trimOn(returnWall);
    trim.box(3.673*s,2.108,5.628,.221,2.123,.173,offwhite);
    trim.box(1.751*s,2.089,5.621,.19,2.091,.211,p.limestone);
    trim.box(1.741*s,2.882,5.664,.271,.157,.243,p.dressed);
    trim.box(.227*s,2.819,5.68,.22,.123,.193,p.cornice);
    const glass=f.box(.983*s,2.099,5.254,1.414,2.162,.094,p.sea);
    const frame=f.trimOn(glass).at(.983*s,1.004,5.317);
    for(const j of sides)frame.box(j*.655,.978,0,.087,1.923,.137,p.ironBlue);
    frame.box(0,.929,0,.052,1.818,.133,p.ironBlue);
    for (const y of [.061,.968,1.699])frame.box(0,y,0,1.314,.064,.148,p.ironBlue);
    if(index%2===1){
      const transom=frame.at(0,1.698,.009);
      arc(transom,.654,.382,0,.094,.174,p.ironBlue,7);
      arc(transom,.728,.451,.269,.147,.297,p.limestone,8);
      for(const j of sides)transom.box(j*.563,.373,.177,.379,.274,.184,p.limestone,{shape:'wedge',ry:j<0?0:Math.PI,rz:Math.PI});
    }else{
      frame.box(0,2.048,.233,1.721,.214,.579,p.limestone);
      frame.box(0,1.947,.113,1.343,.083,.173,p.ironBlue);
      frame.box(0,1.819,.073,.059,.239,.167,p.ironBlue);
    }
  }
}

function portico(f:Frame,front:boolean){
  if(front)f.sign(0,2.891,5.916,4.421,.694,'FARO DE LETRAS',p.ivory,p.cobalt).serif=true;
  const lintel=f.box(0,2.876,5.398,7.864,.637,.902,p.limestone);
  const mould=f.trimOn(lintel);
  mould.box(0,2.581,5.428,7.918,.113,1.062,p.dust);
  mould.box(0,3.152,5.412,7.953,.162,1.216,p.cornice);
  for(const s of sides){
    if(front&&s>0)continue;
    const wall=f.box(2.776*s,1.329,5.412,1.963,2.658,.846,p.curb);
    const stones=f.trimOn(wall);
    stones.box(1.921*s,1.277,5.799,.345,2.563,.471,p.limestone);
    for(let i=0;i<5;i++){
      stones.box(2.788*s,.286+i*.512,5.719,1.886,.493,.338,i%2?p.stone:p.curb);
    }
    stones.box(2.673*s,.194,5.611,2.09,.378,.813,p.dust);
    if(front)ironSconce(f.at(2.64*s,1.181,5.934));
  }
}

function returns(f:Frame,index:number){
  const paint=index<2?p.dust:index===3||index===4?p.brick:p.dressed;
  const inset=(beacon.levels-index)*.063;
  const pier=f.box(4.683,1.6,5.316,1.848,3.2,.563,paint);
  f.box(5.31,1.6,4.525,.577,3.2,1.311,paint);
  const host=index===0?f.box(4.703,1.601,5.793,.899,3.193,.383+inset,p.limestone):pier;
  const a=f.trimOn(host);
  const corner=a.at(4.703,0,5.537);
  const upright=index===3||index===4?p.brickDark:p.limestone;
  if(index)corner.box(0,1.601,inset*.5,.899,3.193,.383+inset,upright);
  corner.box(0,1.601,inset+.197,.658,3.184,.086,paint);
  corner.box(0,1.604,inset+.277,.097,3.166,.109,upright);
  corner.box(0,.105,inset*.5,1.082,.207,.548+inset,p.dust);
  if(index===0){
    plinth(corner.at(0,.032,inset+.181),1.242,1.28,p.curb);
    pilaster(corner.at(0,1.21,.719),.784,1.797,p.limestone);
  }
  if(index===1||index===4||index===7){
    const course=f.box(0,3.046,5.44,11.353,.29,.744,p.limestone);
    const c=f.trimOn(course);
    c.box(0,2.853,5.463,11.351,.113,.572,p.dust);
    c.box(0,3.179,5.489,11.494,.084,.813,p.cornice);
    c.box(0,3.246,5.49,11.512,.056,.861,p.lead);
  }
}

function balcony(top:Frame){
  top.box(0,-.15,0,5.28,.3,5.28,p.ivory);
  for(let i=0;i<4;i++){
    const r=top.at(0,0,0,i);
    if(i!==0)r.box(0,-.12,3.84,5.28,.24,2.4,p.limestone);
    if(i!==0)r.box(3.84,-.12,3.84,2.4,.24,2.4,p.limestone);
    const ledge=r.box(0,-.06,5.43,11.86,.51,.86,p.dressed);
    const corn= r.trimOn(ledge);
    cornice(corn.at(0,.119,5.523),11.995,.561);
    for(let j=-4;j<=4;j++)corn.box(j*1.314,-.467,5.607,.192,.343,.509,p.cornice,{rx:-.591});
    r.box(0,.209,5.427,11.926,.119,.962,p.lead);
    const rail=r.box(0,1.197,5.639,11.964,.074,.073,p.iron);
    const t=r.trimOn(rail);
    for(const y of [.592,.927])t.box(0,y,5.641,11.852,.034,.044,p.ironBlue);
    for(let j=-15;j<=15;j++)t.box(j*.376,.734,5.639,.037,.882,.042,p.iron);
    for(const x of [-5.62,-1.92,1.92,5.62])r.pole(x,.72,5.637,.084,1.12,p.ironBlue);
    r.sign(0,-.811,5.781,2.815,.701,['NORTE','OESTE','SUR','ESTE'][i],p.ivory,p.cobalt).serif=true;
  }
}

function lantern(top:Frame){
  const base=top.pole(0,.488,0,6.059,.976,p.verdigris,{shape:'disc'});
  const feet=top.trimOn(base);
  feet.pole(0,.164,0,6.232,.244,p.ironBlue,{shape:'disc'});
  feet.pole(0,.844,0,6.159,.143,p.bronzeDark,{shape:'disc'});
  top.pole(0,.992,0,6.259,.196,p.ironBlue,{shape:'disc'});
  top.pole(0,2.849,0,1.576,3.317,p.light,{shape:'disc'});
  for(let i=0;i<9;i++){
    const ring=top.pole(0,1.344+i*.395,0,3.116-Math.abs(4-i)*.266,.106,p.brass,{shape:'disc'});
    const glass=top.trimOn(ring);
    glass.pole(0,1.46+i*.395,0,2.912-Math.abs(4-i)*.253,.19,p.mirror,{shape:'disc'});
  }
  for(let i=0;i<16;i++){
    const a=Q*.25*i,s=Math.sin(a),c=Math.cos(a);
    const post=top.pole(2.963*s,2.794,2.963*c,.107,3.596,p.ironBlue);
    const frame=top.trimOn(post);
    const yaw=a+Q*.125;
    const u=Math.sin(yaw),v=Math.cos(yaw);
    frame.box(2.903*u,2.781,2.903*v,1.138,3.417,.031,p.glass,{ry:yaw});
    for(const y of [1.328,2.897,4.236])frame.box(2.903*u,y,2.903*v,1.149,.048,.067,p.verdigris,{ry:yaw});
  }
  for(const i of sides){
    const lens=top.box(0,2.81,1.56*i,1.183,2.364,.16,p.light);
    const frame=top.box(0,2.81,1.43*i,1.478,2.667,.2,p.brass);
    top.animate(lens,0,2.81,0,'y',.72,1.07);
    top.animate(frame,0,2.81,0,'y',.72,1.07);
  }
  const cap=top.pole(0,4.636,0,7.253,.348,p.ironBlue,{shape:'disc'});
  const edge=top.trimOn(cap);
  edge.pole(0,4.821,0,7.377,.149,p.verdigris,{shape:'disc'});
  edge.pole(0,4.924,0,7.443,.056,p.lead,{shape:'disc'});
  top.box(0,4.793,0,7.311,5.107,7.311,p.patina,{shape:'dome'});
  const exhaust=top.pole(0,7.445,0,.817,.662,p.ironBlue);
  top.trimOn(exhaust).pole(0,7.808,0,1.139,.163,p.verdigris);
  top.pole(0,8.514,0,.114,1.637,p.bronze);
  top.orb(0,9.418,0,.264,.264,.264,p.brass);
  top.box(-1.053,8.825,0,2.146,.681,.039,p.redAwning,{rz:.089});
}

export function lighthouse(city:Frame){
  const f=city.at(0,0,beacon.z,2);
  f.visit('faro','Faro de Letras','Ribera','La escalera arranca a la derecha según miras el faro. Sube dos vueltas hasta la linterna.',undefined,0,15.4);
  const {rise,levels}=beacon;
  compass(f,8.35);
  for(let i=0;i<levels;i++){
    flight(f.at(0,i*rise,0,i%4),i);
    for(let j=0;j<4;j++){
      const side=f.at(0,i*rise,0,j);
      returns(side,i);
      if(i===0)portico(side,j===0);
      else sideLight(side,i);
    }
  }
  const top=f.at(0,rise*levels,0);
  balcony(top);
  lantern(top);
  // Four bearing markers sit in the granite compass rose.
  for(let i=0;i<4;i++){
    const edge=f.at(0,0,0,i);
    for(const s of sides){
      const shoe=edge.pole(7.7*s,.251,5.38,.898,.441,p.curb);
      const post=edge.trimOn(shoe);
      post.pole(7.7*s,.481,5.38,1.041,.118,p.limestone);
      edge.pole(7.7*s,.717,5.38,.361,.657,p.iron);
      edge.pole(7.7*s,1.059,5.38,.476,.089,p.bronzeDark);
    }
  }
}
