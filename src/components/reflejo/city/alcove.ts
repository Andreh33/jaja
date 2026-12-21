import { Frame, Q, p, sides, type Paint } from './kit';
import { arc, stroke } from './masonry';

const bronze:Paint=['gold','#8e6d3e'];
const moss:Paint=['steel','#275449'];
const upright:Paint=['steel','#272b28'];
const marble:Paint=['stone','#ded3b6'];

/** Radial timber framed overlight. The panel is behind the iron edge, letting
 * the shadows of twelve curved glazing strips move over the counter. */
export function crownRibs(f:Frame,index:number,paint:Paint){
  const n=16;
  for(let i=0;i<n;i++){
    const angle=(i+.5)*4*Q/n;
    const c=Math.cos(angle),s=Math.sin(angle);
    const cap=f.box(3.43*s,3.911,3.43*c,.049,.511,.047,paint,{ry:angle});
    const rail=f.trimOn(cap,'medium');
    for(let j=0;j<6;j++){
      const delta=Q/7;
      const a=delta*(j+.619),b=a+delta;
      const x0=3.572*Math.cos(a),x1=3.572*Math.cos(b);
      const y0=3.542+2.059*Math.sin(a),y1=3.542+2.059*Math.sin(b);
      const r=(x0+x1)*.5;
      const length=Math.hypot(x1-x0,y1-y0);
      // The local Y axis is the tangent; its horizontal component points inward.
      rail.box(r*s,(y0+y1)*.5,r*c,.061,length+.051,.048,paint,
        {ry:angle-Q,rz:Math.atan2(x0-x1,y1-y0)});
    }
    const cornice=f.box(3.61*s,3.579,3.61*c,1.447,.214,.132,paint,{ry:angle});
    const dentil=f.trimOn(cornice,'medium');
    dentil.box(s*3.644,3.657,c*3.644,1.474,.062,.141,bronze,{ry:angle});
    dentil.box(s*3.587,3.467,c*3.587,1.447,.061,.084,upright,{ry:angle});
    for(let j=-2;j<=2;j++){
      const x=s*3.677+j*.274*c,z=c*3.677-j*.274*s;
      dentil.box(x,3.574,z,.086,.117,.053,j===0?bronze:paint,{ry:angle});
    }
    if(i%2===index){
      const theta=angle+.061;
      const x=Math.sin(theta),z=Math.cos(theta);
      dentil.box(3.633*x,3.515,3.633*z,.244,.079,.173,upright,{ry:theta});
      dentil.box(3.644*x,3.431,3.644*z,.087,.166,.081,bronze,{shape:'drop'});
    }
  }
}

function panelling(f:Frame,s:number,paint:Paint){
  const detail=f.box(.421*s,.974,2.617,.798,.502,.102,paint);
  const a=f.trimOn(detail,'near');
  for(const t of sides){
    a.box(.419*s,.974+.217*t,2.693,.769,.043,.083,bronze);
    a.box(.421*s+.356*t,.973,2.69,.041,.453,.082,bronze);
    a.box(.421*s+.282*t,.971,2.677,.104,.364,.051,upright);
  }
  a.box(.419*s,.975,2.684,.437,.348,.079,paint);
  a.pole(.416*s,.974,2.729,.227,.03,bronze,{shape:'disc',rx:Q});
  a.pole(.416*s,.974,2.752,.204,.031,paint,{shape:'disc',rx:Q});
  for(let j=0;j<6;j++){
    const a0=j*Q*2/3;
    a.box(.416*s+.053*Math.sin(a0),.974+.053*Math.cos(a0),2.778,.028,.064,.037,bronze,{shape:'drop',rz:-a0});
  }
}

function corbel(f:Frame,s:number){
  const post=f.box(s*2.293,2.297,.349,.089,1.646,.103,moss);
  const frame=f.trimOn(post,'medium');
  frame.box(s*2.286,1.738,.341,.174,.484,.154,upright);
  frame.box(s*2.293,1.987,.341,.198,.061,.189,bronze);
  frame.box(s*2.293,3.074,.34,.175,.397,.191,moss);
  frame.box(s*2.292,2.839,.342,.223,.071,.213,bronze);
  frame.box(s*2.28,3.189,.341,.347,.077,.321,bronze);
  frame.box(s*2.296,2.939,.334,.188,.441,.396,upright,{shape:'bracket'});
  arc(frame.at(s*1.791,2.726,.359),.487,.43,0,.042,.062,upright,9,s===1?0:Q,s===1?Q:2*Q);
  stroke(frame,2.29*s,2.711,1.723*s,3.178,.366,.036,.058,bronze);
  frame.pole(2.121*s,2.928,.384,.067,.044,bronze,{rx:Q});
}

export function radialStalls(f:Frame,tone:Paint){
  for(let i=0;i<4;i++){
    const section=f.at(0,0,0,i);
    for(const s of sides){
      panelling(section,s,tone);
      corbel(section.at(0,0,.923),s);
    }
    const far=section.box(0,2.702,1.222,1.654,.889,.163,p.walnut);
    const timber=section.trimOn(far,'near');
    timber.box(0,2.739,1.319,1.523,.789,.059,marble);
    timber.box(0,2.738,1.357,1.422,.681,.094,moss);
    for(const s of sides){
      timber.box(.66*s,2.749,1.401,.037,.643,.051,bronze);
      timber.box(0,2.749+.301*s,1.403,1.312,.023,.052,bronze);
      for(const x of sides)timber.box(.557*x,2.752+.226*s,1.429,.043,.041,.037,marble,{rz:Q*.5});
    }
    for(let j=-1;j<=1;j++){
      timber.box(-.197,2.739+.143*j,1.424,.617+(j+1)*.102,.019,.016,marble);
      timber.box(.406,2.742+.143*j,1.422,.142,.017,.024,marble);
    }
  }
}

export function crockery(f:Frame,fruit:boolean){
  for(const s of sides){
    const saucer=f.pole(1.643*s,1.538,1.943,.24,.036,p.ivory,{shape:'disc'});
    const porcelain=f.trimOn(saucer,'near');
    porcelain.pole(1.644*s,1.621,1.943,.119,.133,p.ivory,{shape:'stoneUrn'});
    porcelain.pole(1.644*s,1.68,1.943,.097,.012,fruit?p.clay:p.limestone);
    porcelain.pole(1.749*s,1.586,1.749,.186,.126,s>0?p.teal:p.cobalt,{shape:'vessel'});
    porcelain.pole(1.747*s,1.829,1.749,.035,.444,p.ivory,{rz:-.137*s});
    arc(porcelain.at(1.699*s,1.626,1.938),.049,.041,0,.013,.015,p.ivory,7,s>0?-Q:Q,s>0?Q:3*Q);
  }
}
