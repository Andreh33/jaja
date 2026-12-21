import { Frame, Q, p, sides, trim, type Paint } from './kit';
import { stroke } from './masonry';

function mainsail(f:Frame,paint:Paint){
  const cloth=f.box(0,0,0,5.376,9.957,.056,p.linen,{shape:'wedge',...trim});
  const seams=f.trimOn(cloth);
  for(const s of sides){
    stroke(seams,-2.683,-4.959,2.681,4.954,s*.029,.047,.03,p.paper);
    seams.box(2.643,0,s*.029,.058,9.819,.033,p.paper);
    for(let i=0;i<8;i++){
      const left=-2.614+i*.614;
      seams.box((2.686+left)*.5,-4.851+i*1.126,s*.029,2.68-left,.019,.027,p.dust);
    }
    const panel=seams.at(1.411,.506,.052*s);
    panel.box(0,0,0,.137,1.386,.027,paint);
    panel.box(.191,-.638,0,.526,.129,.027,paint);
    panel.box(.606,-.108,0,.118,1.099,.028,paint,{rz:.279});
  }
}

function sailboat(f:Frame,paint:Paint){
  const mast=f.pole(0,10.084,.111,.251,14.028,p.oak);
  const a=f.trimOn(mast);
  for(const y of [3.691,5.619,7.372,11.114,14.062,16.154,16.771]){
    a.pole(0,y,.111,.291,.102,p.bronzeDark);
  }
  a.box(0,10.138,.111,5.124,.113,.126,p.maple);
  for(const s of sides){
    a.box(2.283*s,6.553,.107,.041,7.621,.042,p.iron,{rz:-.067*s});
    a.box(1.283*s,13.336,.106,.043,6.861,.042,p.iron,{rz:.376*s});
  }
  f.box(0,5.604,-2.539,.169,.177,6.216,p.walnut);
  f.box(0,10.804,-2.708,.044,12.319,.043,p.iron,{rx:.482,...trim});
  f.box(0,10.079,3.713,.046,14.621,.047,p.bronzeDark,{rx:-.522,...trim});
  mainsail(f.at(0,10.763,-2.844,-1),paint);
  const jib=f.at(0,9.826,3.559,1);
  const foresail=jib.box(0,0,0,5.838,10.703,.041,p.paper,{shape:'wedge',...trim});
  const seams=jib.trimOn(foresail);
  for(const s of sides){
    stroke(seams,-2.904,-5.332,2.889,5.302,.023*s,.039,.037,p.curb);
    stroke(seams,-2.879,-5.279,2.847,-5.279,.023*s,.084,.037,paint);
    for(let i=-1;i<=1;i++)seams.box(.739+i*.279,-2.253,.034*s,.078,3.336,.036,p.dust,{rz:-.469});
  }
  const flag=f.at(0,16.454,-1.031,-1);
  flag.box(0,0,0,1.841,.614,.044,p.redAwning);
  f.pole(0,17.119,.111,.133,.281,p.light);
}

function cabin(f:Frame){
  const trunk=f.box(0,3.558,-2.491,2.719,.814,3.547,p.dressed);
  const trim=f.trimOn(trunk);
  trim.box(0,3.209,-2.46,2.863,.136,3.71,p.walnut);
  trim.box(0,3.934,-2.46,2.809,.148,3.683,p.timber);
  for(const s of sides){
    const t=f.at(1.296*s,0,-2.451,s);
    const panel=t.box(0,4.333,0,3.502,.799,.064,p.sea);
    const windows=t.trimOn(panel);
    for(const i of [-1.701,-.838,0,.838,1.701])windows.box(i,4.326,.039,.088,.757,.094,p.oak);
    for(const x of [-1.06,0,1.06]){
      t.pole(x,3.612,.077,.374,.131,p.bronzeDark,{rx:Q});
      t.pole(x,3.612,.156,.284,.063,p.sea,{rx:Q,opaque:true});
    }
    const front=f.at(0,0,-2.451+1.709*s,s>0?0:2);
    const glass=front.box(0,4.343,0,2.668,.831,.071,p.sea);
    const grid=front.trimOn(glass);
    for(let i=-2;i<=2;i++)grid.box(i*.646,4.368,.047,.091,.879,.107,p.oak);
  }
  const hatch=f.box(0,4.785,-2.471,3.163,.169,3.917,p.putty);
  const roof=f.trimOn(hatch);
  for(const i of sides)roof.box(1.506*i,4.771,-2.471,.093,.194,3.946,p.timber);
  roof.box(0,4.923,-2.428,1.049,.14,1.174,p.walnut);
  roof.box(0,5,-2.428,.791,.077,.932,p.mirror,{opaque:true});
}

function cradle(f:Frame){
  for(const s of sides){
    const girder=f.box(0,.633,s*3.614,5.921,.411,.742,p.timber);
    const brace=f.trimOn(girder);
    for(const i of sides){
      f.box(i*1.973,.227,s*3.614,.614,.454,.722,p.walnut);
      f.box(i*2.013,1.036,s*3.608,.347,1.81,.499,p.oak,{rz:-.521*i});
      brace.box(i*2.491,1.592,s*3.633,.528,.237,.677,p.walnut,{rz:.384*i});
      for(const z of sides)brace.pole(i*2.178,.619,s*3.613+.376*z,.117,.086,p.ironBlue,{rx:Q});
    }
  }
}

export function boat(f:Frame,paint:Paint,boarding=false){
  const hue:Paint=['steel',paint[1]];
  cradle(f);
  for(const s of sides){
    // The bow already has a true oriented hull contact. Split the flare
    // vertically so that the wide rail cannot block the feet on the quay.
    const group='borda-'+f.city.parts.length;
    const angle=-s*.358;
    for(const i of [-1,0,1]){
      const x=s*2.006-Math.sin(angle)*i*.778;
      const y=2.144+Math.cos(angle)*i*.778;
      const gate=boarding&&s===1&&i===1;
      const side=f.box(x,y,-1.241,.369,gate?.618:.778,9.372,hue,{rz:angle,group,map:'esmalte'});
      if(gate)side.y-=.072;
      const plank=f.trimOn(side);
      if(i<0)plank.box(s*1.917,1.42,-1.242,.388,.497,9.386,p.ironBlue,{rz:angle});
      if(i>0)plank.box(s*2.281,2.784,-1.242,.382,.161,9.412,p.white,{rz:angle});
      for(let j=-4;j<=4;j++)plank.pole(x+.188*s,y+.026,j*.988-1.241,
        .042,.051,p.bronzeDark,{rz:Q+angle,detail:'near'});
    }
    const bow=f.box(s*1.199,2.344,5.41,.349,2.217,5.154,hue,{ry:-s*.497,map:'esmalte'});
    f.trimOn(bow).box(s*1.202,2.811,5.423,.363,.164,5.201,p.white,{ry:-s*.497});
    if(boarding&&s===1){
      // A low coaming level with the deck, split between the opening posts.
      f.box(s*2.428,3.247,-2.899,.371,.181,6.072,p.ivory);
      f.box(s*2.428,3.247,2.796,.371,.181,1.369,p.ivory);
      const plank=f.box(s*2.302,3.083,1.126,.792,.161,1.977,p.walnut,{map:'cubierta'});
      const lip=f.trimOn(plank,'near');
      for(const z of [.257,1.997])lip.box(2.315,3.162,z,.789,.019,.062,p.bronzeDark);
    }else f.box(s*2.428,3.247,-1.23,.371,.181,9.425,p.ivory);
    f.box(s*1.197,3.379,5.39,.373,.217,5.166,p.ivory,{ry:-s*.497});
    const edge=f.at(2.429*s,0,0,s);
    const gangway=boarding&&s===1;
    const guard=edge.box(gangway?-2.736:1.074*s,4.017,0,gangway?1.289:8.924,.048,.048,p.lead,trim);
    const stern=gangway?edge.box(2.916,4.017,0,5.534,.048,.048,p.lead,trim):guard;
    for(const j of [-5.412,-3.23,-1.173,.561,1.827,3.192]){
      if(boarding&&s===1&&j>.1&&j<1.997)continue;
      edge.trimOn(gangway&&j<.1?stern:guard).box(-s*j,3.681,0,.056,.746,.055,p.nickel);
    }
  }
  f.box(0,1.619,-.211,3.511,.877,10.674,p.ironBlue);
  f.box(0,2.957,-1.239,4.619,.395,9.389,p.oak,{map:'cubierta'});
  for(const i of sides){
    f.at(0,0,0,1).box(-5.586,3.073,1.131*i,4.337,2.266,.201,p.maple,{shape:'wedge',map:'cubierta',rx:i*Q});
  }
  const transom=f.box(0,2.198,-5.797,4.429,2.219,.41,p.ironBlue);
  const rear=f.trimOn(transom);
  rear.box(0,3.19,-5.967,4.609,.201,.218,p.walnut);
  for(const side of sides){
    rear.pole(1.76*side,2.798,-6.037,.349,.114,p.nickel,{rx:Q});
    rear.pole(1.76*side,2.798,-6.087,.27,.11,p.sea,{rx:Q,opaque:true});
  }
  cabin(f);
  sailboat(f,hue);
}
