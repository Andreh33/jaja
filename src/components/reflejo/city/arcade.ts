import { patched, shoe, oxidation, utility } from './repair';
import { doorway } from './weathering';
import { villas } from './villa';
import { frontage, portfolio } from './shopfront';
import { Frame, Q, p, sides, trim, type Paint } from './kit';
import type { Motif } from './facades';
import { house } from './houses';


type Arcade = {
  motif: Motif;
  brand:string;
  width:number;
  depth:number;
  paint:Paint;
  tile:Paint;
  label:string;
  opening?:number;
  shade?:Paint;
  upper?:number;
  party?: -1|1;
  rear?: boolean;
};

function screen(f:Frame,w:number,h:number,paint:Paint,gothic=false){
  const pane=f.box(0,0,-.041,w,h,.119,p.glass);
  const a=f.trimOn(pane);
  for(const s of sides){
    a.box((w*.5-.062)*s,0,.026,.097,h,.177,paint);
    a.box(0,(h*.5-.031)*s,.007,w,.066,.176,paint);
  }
  a.box(0,h*.259,.063,w,.068,.144,paint);
  if(gothic)for(let i=-1;i<=1;i++)a.box(w*.237*i,0,.064,.043,h,.128,paint);
  else a.box(0,0,.054,.064,h,.128,paint);
}

function sideStreet(f:Frame,span:number,paint:Paint,tile:Paint,shaded:boolean){
  for(const i of [-1,0,1]){
    const bay=f.at(i*span,0,0);
    const sill=bay.box(0,.82,0,span,1.64,.52,i===0?paint:p.dressed);
    const a=bay.trimOn(sill);
    const weather=bay.trimOn(sill,'near');
    if(i===0)utility(weather,-.79,1.199,.263,false);
    if(i!==0)oxidation(weather,-.826,1.463,.259,.173,.247,p.stone);
    if(i%2)weather.box(.517,.675,.314,1.347,.134,.012,p.paving,{shape:'saltBloom',map:'losa'});
    a.box(0,.827,.266,span,.081,.099,p.curb);
    a.box(0,1.56,.226,span,.095,.311,p.dust);
    a.box(0,.407,.195,span,.796,.232,tile);
    bay.box(0,4.01,0,span,1.18,.49,paint);
    if(i===0){
      const wall=bay.box(0,2.53,0,span,1.79,.49,paint);
      const vent=bay.trimOn(wall);
      const w=Math.min(span-.56,2.699);
      vent.box(0,2.52,.245,w,1.5,.161,p.limestone);
      vent.box(0,2.52,.31,w-.175,1.287,.139,p.iron);
      for(let j=0;j<7;j++)vent.box(0,2.019+.16*j,.4,w-.23,.147,.175,p.verdigris,{rx:-.446});
      vent.box(0,2.521,.489,.076,1.325,.076,p.ironBlue);
      if(shaded)vent.box(0,3.319,.476,w+.404,.105,.837,p.lead,{rx:.176});
    }else{
      screen(bay.at(0,2.53,0),span,1.79,p.ironBlue,true);
      bay.box(0,1.67,.07,span,.17,.69,p.limestone);
    }
    const post=bay.box(-span*.5,2.345,.061,.302,4.689,.608,paint);
    const mullion=bay.trimOn(post);
    mullion.box(-span*.5,2.771,.346,.273,3.245,.151,p.dressed);
    mullion.box(-span*.5,1.048,.292,.433,.147,.277,p.dust);
    mullion.box(-span*.5,4.257,.296,.386,.168,.34,p.cornice);
  }
  const foot=f.box(0,.216,.11,span*3+.031,.432,.42,p.curb);
  const wet=f.trimOn(foot,'near');
  wet.box(0,.401,.313,3*span,.107,.079,p.paving,{shape:'sett',map:'losa'});
  if(shaded)patched(wet.at(0,.081,.323),Math.min(3.692,span-.13),.285,1);
  f.pole(0,4.641,.379,.148,span*3+.033,p.lead,{rz:Q});
  for(const s of sides){
    const x=s*(span*1.5-.168);
    const drain=f.pole(x,2.402,.417,.108,4.516,p.lead);
    const pipe=f.trimOn(drain,'near');
    shoe(f.at(x,0,0),drain,.417,s);
    for(const y of [2.426,3.712,4.536]){
      pipe.pole(x,y,.417,.151,.064,p.ironBlue);
      pipe.box(x,y,.329,.089,.033,.162,p.zinc);
    }
  }
}

function endWall(f:Frame,w:number,paint:Paint,tile:Paint,rear:boolean){
  const wall=f.box(0,2.32,0,w,4.64,.42,paint);
  const trim=f.trimOn(wall);
  trim.box(0,.387,.128,w,.774,.305,tile);
  trim.box(0,.782,.168,w,.099,.311,p.dust);
  trim.box(0,4.381,.238,w,.089,.222,p.limestone);
  if(!rear)return;
  trim.box(0,2.748,.159,w*.751,2.107,.229,p.cornice);
  trim.box(0,2.748,.281,w*.711,1.83,.198,p.soot);
  screen(f.at(0,2.74,.432),w*.718,1.856,p.ironBlue,true);
  f.box(0,1.719,.357,w*.789,.158,.687,p.cornice);
  f.box(0,3.796,.439,w*.804,.094,1.21,p.lead,{rx:.191});
}

function parapet(f:Frame,w:number,d:number,tile:Paint){
  for(const s of sides){
    const brim=f.at(0,0,d*.5*s,s===1?0:2);
    const coping=brim.box(0,.304,0,w+.368,.607,.567,p.dressed);
    const a=brim.trimOn(coping);
    a.box(0,.611,.013,w+.453,.086,.754,tile);
    a.box(0,.668,.021,w+.469,.046,.823,p.lead);
    a.box(0,.118,.218,w+.4,.073,.28,p.cornice);
  }
}

export function arcade(f:Frame,{motif,brand,width:w,depth:d,paint,tile,label,opening=3.36,shade,upper=0,party,rear=true}:Arcade){
  const workshop=motif==='key'||motif==='motor'||motif==='estate';
  frontage(f,motif,w,opening,label,brand);
  doorway(f,w,opening,workshop);
  portfolio(f,brand,d,w,workshop?p.ironBlue:p.oak,['silk','orange-blossom','mirror'].includes(motif));
  f.pave(0,-d/2,w,d,p.paving,.092).map=workshop?'losa':'plaza';
  f.pave(0,.764,w+.37,1.779,p.curb,.077).map='plaza';
  f.pave(0,1.612,w+.37,.143,p.slate,.084).map='losa';
  for(const s of sides){
    const x=(w+opening)*.25*s;
    f.box(x,4.21,-.07,(w-opening)*.5,1.24,.53,paint);
    const side=f.at(s*(w/2-.17),0,-d/2+.92,s);
    if(party===s)side.box(0,2.3,0,d-2.22,4.6,.49,paint);
    else sideStreet(side,(d-2.22)/3,paint,tile,!workshop);
    f.box(s*(w/2-.17),2.31,-d+1.079,.54,4.62,1.996,paint);
    f.box(s*(w/2-.17),2.31,-d+.24,.58,4.62,.52,tile);
    endWall(f.at(s*(1.55+(w-3.1)/4),0,-d,2),(w-3.1)/2,paint,tile,rear);
  }
  f.box(0,4.16,0,opening,1.39,.48,paint);
  f.box(0,3.88,-d,3.2,1.4,.51,paint);
  for(let i=0;i<3;i++)f.box((i-1)*w/3,4.73,-d*.5,w/3,.33,d+.12,paint);
  if(shade)for(const s of sides){
    awning(f.at(s*(w+opening)*.25,3.368,.434),(w-opening)*.5-.564,1.957,shade,11,.19,motif==='grill'?p.iron:undefined);
  }
  const roof=f.at(0,4.89,-d*.5);
  if(motif==='sails'||motif==='terrace')return villas(f.at(0,4.89,0),w,d,motif==='sails');
  if(upper>0)return house(f.at(0,4.89,0),{width:w,depth:d,paint,tile,upper,party,terrace:motif==='silk',variation:label.length});
  parapet(roof,w,d,workshop?p.ironBlue:p.terracotta);
  return roof;
}

/** Awning projects in +Z from its highest point. */
export function awning(f:Frame,w:number,d:number,paint:Paint,n=9,slope=.19,secondary:Paint=p.linen){
  const step=w/n;
  for(let i=0;i<n;i++){
    const x=step*(i-(n-1)/2);
    const color=i%2?secondary:paint;
    f.box(x,-d*Math.tan(slope)*.5,d*.5,step,.105,d/Math.cos(slope),color,{rx:slope,canvas:'sheet'});
    f.box(x,-d*Math.tan(slope)-.166,d,step,.374,.11,color,{canvas:'hem'});
  }
  for(const s of sides){
    const beam=f.box((w/2-.39)*s,-d*Math.tan(slope)*.5-.123,d*.5,.11,.13,d/Math.cos(slope),p.steel,{rx:slope,...trim});
    const joints=f.trimOn(beam,'near');
    for(const z of [.083,d*.5,d-.083])joints.pole((w/2-.39)*s,-z*Math.tan(slope)-.107,z,.169,.087,p.ironBlue,{rz:Math.PI*.5});
  }
}

export function pergola(f:Frame,w:number,d:number,color:Paint=p.maple,canopy=true){
  for(const x of sides)for(const z of sides)f.box(x*(w/2-.15),1.64,z*(d/2-.15),.17,3.28,.17,p.oak);
  for(const z of sides)f.box(0,3.3,z*(d/2-.15),w+.72,.24,.21,p.timber);
  for(let i=-4;i<=4;i++)f.box((w/8)*i,3.52,0,.2,.26,d+1,color);
  if(canopy)for(let i=-1;i<=1;i++)f.box(w*.3*i,3.69,0,w*.25,.1,d,color===p.maple?p.linen:color);
}

export function shed(f:Frame,w:number,d:number,h:number,body:Paint,roof:Paint=p.clay,walkable=false){
  const foundry=walkable||body===p.zinc;
  const bayPaint=foundry?p.lead:body;
  const trimPaint=foundry?p.ironBlue:p.timber;
  // A pair of independently supported gable ends. Seven short slabs per
  // pitch on the hangar keep the roof walkable across the stair landing.
  for(const i of sides){
    const wall=f.box(i*(w/2-.15),h/2,0,.36,h,d,body);
    const shell=f.trimOn(wall);
    shell.box(i*(w/2-.113),.384,0,.493,.768,d,p.curb);
    shell.box(i*(w/2-.064),h-.309,0,.395,.298,d+.32,trimPaint);
    const rear=f.box(i*w*.34,h/2,-d*.5,w*.32,h,.31,bayPaint);
    const plinth=f.trimOn(rear);
    plinth.box(i*w*.34,.417,-d*.5-.144,w*.32,.834,.196,p.curb);
    plinth.box(i*w*.34,h-.288,-d*.5-.141,w*.32,.157,.211,trimPaint);
    const pillar=f.box(i*w*.42,h/2,d*.48,w*.15,h,.43,bayPaint);
    const lining=f.trimOn(pillar);
    lining.box(i*w*.42,.471,d*.48,w*.15,.942,.567,p.curb);
    for(const j of sides)lining.box(i*w*.42+j*(w*.075-.06),h*.509,d*.48+.217,.111,h*.982,.124,trimPaint);
    const leaves=walkable?7:1;
    const slope=Math.atan(2.4/w);
    for(let n=0;n<leaves;n++){
      const progress=(n+.5)/leaves;
      const cover=f.box(i*w*.5*(1-progress),h+1.2*progress,0,w*.5/(leaves*Math.cos(slope)),.25,d+.97,roof,
        {rz:-i*slope,map:foundry?'acero':'teja',roof:walkable?undefined:true,tread:walkable?1.2/leaves:undefined});
      if(!n){
        const edge=f.trimOn(cover);
        edge.box(i*w*.497,h-.139,0,.207,.229,d+1.074,p.lead);
        edge.box(i*w*.497,h-.209,0,.223,.139,d+1.078,p.ironBlue);
      }
    }
    for(const z of sides){
      const offset=z*(d*.5-.047);
      const transom=f.box(i*w*.25,h+.547,offset,w*.5,1.228,.267,body,{shape:'wedge',ry:i>0?2*Q:0});
      const c=f.trimOn(transom);
      c.box(i*w*.25,h+.589,offset+.216*z,w*.5/Math.cos(slope),.193,.168,trimPaint,{rz:-i*slope});
      c.box(i*w*.25,h+.031,offset+.159*z,w*.5,.096,.239,trimPaint);
      c.box(.557*i,h+.533,offset+.136*z,.911,.619,.117,p.ironBlue);
      c.box(.557*i,h+.547,offset+.199*z,.844,.533,.049,p.lead,{shape:'louver'});
    }
  }
  f.box(0,h,d*.47,w,.46,.54,trimPaint);
  if(walkable){
    // A folded ridge cap sits flush with the last corrugation. A trim-only
    // profile avoids a second rectangular collision above the seam.
    for(const i of sides){
      const cover=f.box(i*.426,h+1.213,0,.872,.147,d+1.12,p.zinc,{rz:-i*.226,tread:.194});
      const lip=f.trimOn(cover,'near');
      lip.box(i*.839,h+1.129,0,.048,.077,d+1.12,p.lead);
      for(let j=-5;j<=5;j++)lip.pole(i*.716,h+1.232,j*(d+.26)/10,.047,.067,p.nickel);
    }
  }else f.box(0,h+1.25,0,.413,.264,d+1.12,foundry?p.zinc:p.brickDark);
}

export function crate(f:Frame,w=1.16,color:Paint=p.oak){
  const body=f.box(0,w*.46,0,w,w*.92,w,color,{map:'cubierta'});
  const t=f.trimOn(body);
  for(const s of sides){
    f.box(s*w*.34,w*.46,.02,.08,w*.94,w+.08,p.maple);
    for(const y of [.088,.831])t.box(0,y*w,s*w*.511,w*.991,.086,.055,p.maple);
  }
  t.box(0,.438*w,.54*w,.973*w,.092,.068,p.timber,{rz:.657});
}

export function wheel(f:Frame,r:number,side=false){
  const pair='hub-'+f.city.parts.length;
  const detail=side?{rz:Q,group:pair}:{rx:Q,group:pair};
  f.pole(0,0,0,r*2,r*.66,p.rubber,detail);
  f.pole(0,0,0,r*1.33,r*.69,p.nickel,detail);
  f.pole(0,0,0,r*.91,r*.71,p.steel,detail);
  f.pole(0,0,0,r*.39,r*.75,p.gold,detail);
}

export function counter(f:Frame,w:number,tile:Paint=p.teal){
  f.box(0,.52,0,w,1.04,1.15,tile);
  f.box(0,1.1,0,w+.28,.17,1.4,p.maple);
  f.box(0,.14,0,w+.08,.27,1.26,p.walnut);
}
