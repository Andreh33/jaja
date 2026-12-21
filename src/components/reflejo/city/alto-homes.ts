import type { Frame, Paint } from './kit';
import { Q, p, sides } from './kit';
import { alto as c, guard, ledge, pier, seedOf, climb, span } from './alto-kit';
import { flue } from './houses';
import { umbrella } from './streets';

/** Homes along Calle de la Seda, joined by a walk of intact cellar roofs.
 * Enclosed blocks are hollow so an opening reveals the neighbour's patio.
 * Sectioning walls at each pier rather than sealing them in one collision box
 * keeps doors, terraces and demolition independent. */
const deep=c.deep;
const warm:Paint=['lime','#dac39f'];
const sienna:Paint=['brick','#8c4230'];
const saffron:Paint=['lime','#cca167'];

function laundry(q:Frame,w:number,seed:number){
  const next=seedOf(seed);
  const clothes=[p.linen,p.sage,c.wine,p.paper,p.yellow,p.sage,p.linen];
  const host=q.pole(0,0,0,.026,w,p.maple,{rz:Q});
  const t=q.trimOn(host,'medium');
  const n=Math.floor(w/1.1);
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5),h=.341+.467*next();
    const color=clothes[(seed+i)%clothes.length];
    const d=.515+.164*next();
    t.box(x,-h*.5,-.029,d,h,.042,color,{canvas:'sheet',rz:(next()-.5)*.117});
    t.box(x,-h+.066,-.016,d,.051,.041,p.linen,{canvas:'hem'});
    for(const s of sides)t.box(x+s*d*.341,-.021,0,.034,.112,.049,p.oak,{detail:'near'});
  }
}

function pot(f:Frame,x:number,z:number,paint:Paint=p.terracotta){
  const host=f.pole(x,.294,z,.792,.569,paint,{shape:'clayPot',map:'losa'});
  const t=f.trimOn(host,'near');
  t.pole(x,.546,z,.672,.032,p.walnut);
  f.orb(x,.851,z,.843,.871,.867,p.weed,{foliage:'pot'});
}

function oldShutter(f:Frame,w:number,h:number,ink:Paint,seed:number){
  const host=f.box(0,0,.041,w,h,.176,ink,{shape:'shutterDoor'});
  const t=f.trimOn(host,'medium');
  for(const s of sides){
    t.box(w*.49*s,0,.111,.072,h+.112,.128,p.walnut);
    t.box(w*.41*s,.011,.134,.047,h-.114,.061,p.oak);
  }
  t.box(0,h*.5+.056,.017,w+.311,.159,.354,c.chalk,{shape:'castLedge'});
  t.box(0,-h*.5,.087,w+.183,.097,.424,c.biscuit,{shape:'saltSlab'});
  t.box(0,0,.115,.058,h,.067,p.walnut);
  if(seed%3===0)t.box(.041,.177,.121,w+.019,.171,.089,c.copper,{shape:'brickInlay'});
  if(seed%4===0){
    t.box(0,-h*.41,.267,w*.873,.242,.233,p.clay,{shape:'steppedPot'});
    t.orb(0,-h*.31,.269,w*.81,.254,.306,p.weed,{foliage:'vine'});
  }
}

function lintel(f:Frame,width:number,body:Paint,band:Paint,h:number){
  const host=f.box(0,h-.168,0,width,.366,.418,body);
  const t=f.trimOn(host,'medium');
  t.box(0,h-.214,.219,width+.067,.153,.129,band,{shape:'castLedge'});
  t.box(0,h-.042,.31,width+.103,.121,.308,c.chalk,{shape:'saltSlab'});
  return host;
}

function house(f:Frame,w:number,d:number,level:number,ink:Paint,index:number){
  const high=level*3.13;
  const shutter=index%2?deep:p.patina;
  for(let j=0;j<level;j++){
    const y=3.13*j;
    for(const side of sides){
      const ceil=f.box(side*w*.25,y+3.015,0,w*.5,.23,d,p.cornice);
      const inner=f.trimOn(ceil,'medium');
      inner.box(side*w*.21,y+2.831,0,.103,.147,d,p.timber);
      const end=f.at((w*.5-.158)*side,y,0,side===1?1:3);
      for(const wing of sides){
        end.box(wing*(d*.25-.076),1.439,0,d*.5-.133,2.878,.315,ink);
        oldShutter(end.at(wing*d*.247,1.72,.154),1.012,1.445,shutter,index+j+wing+3);
      }
      lintel(end,d,ink,c.biscuit,3.126);
      const g=f.at(0,y,(d*.5-.178)*side,side===1?0:2);
      for(const s of sides){
        const wall=g.box(s*(w*.25+.537),1.419,0,w*.5-1.071,2.853,.336,ink);
        const t=g.trimOn(wall,'medium');
        t.box(s*(w*.25+.537),.213,.181,w*.5-1.086,.424,.075,c.slate,{map:'granito'});
        t.box(s*(w*.5-.186),1.437,.171,.271,2.884,.166,c.chalk);
        oldShutter(g.at(s*w*.316,1.689,.181),1.008,1.323,shutter,index+j+s+2);
      }
      lintel(g,w,ink,c.biscuit,3.133);
      const top=g.box(0,2.708,0,2.167,.418,.331,ink);
      const trim=g.trimOn(top,'medium');
      trim.box(0,2.478,.118,2.218,.174,.36,c.biscuit,{shape:'castLedge'});
      for(const s of sides)trim.box(s*1.077,1.211,.162,.148,2.426,.202,c.biscuit);
      if(j===0&&side===1){
        const door=g.box(.967,1.192,-.547,1.328,2.37,.124,p.walnut,{ry:Q});
        const trim=g.trimOn(door,'medium');
        for(const y of [.357,1.116,1.879])trim.box(.886,y,-.566,.089,.581,1.004,c.tobacco);
        trim.orb(.818,1.195,-1.03,.099,.111,.109,p.brass);
      }
      if(j>0){
        const sill=ledge(g,0,.008,1.071,3.039,1.927,p.dust,.171);
        const t=g.trimOn(sill,'medium');
        for(const s of sides){
          t.box(1.166*s,-.351,.896,.116,.118,1.412,deep,{rx:-.429});
          guard(g.at(s*1.474,.008,1.089,1),1.811,deep,true);
        }
        if(index%2===0||j>1)guard(g.at(0,.01,1.956),2.921,deep);
      }
    }
  }
  // Facing the hills, a shaded tiled roof. Leave a full terrace on
  // the other side, wide enough to run round the chimney stacks.
  const length=d*.43;
  for(const sign of sides){
    const slope=sign*.209;
    const run=w*.518;
    const x=-sign*run*.493;
    const y=high+.682;
    const roof=f.box(x,y,-d*.293,run/Math.cos(slope),.167,length,c.clay,{rz:slope,roof:true,map:'teja'});
    const t=f.trimOn(roof,'medium');
    for(let i=-1;i<=1;i++)t.box(x+run*.315*i,y+.103+run*.315*i*Math.tan(slope),-d*.293,
      run*.354,.094,length,p.terracotta,{shape:'barrelTile',rz:slope,map:'teja'});
    const lip=f.box((w*.5-.089)*sign,high+.232,1.952,.261,.464,d*.512,ink);
    f.trimOn(lip,'medium').box((w*.5-.089)*sign,high+.489,1.952,.299,.122,d*.527,c.biscuit);
  }
  flue(f.at(w*.319,high,-d*.327),index%2===0);
  if(index%2){
    const z=2.27;
    for(const s of sides)f.pole(w*.391*s,high+.923,z,.071,1.831,c.deep);
    laundry(f.at(0,high+1.777,z),w*.782,927+index);
  }else{
    pot(f.at(0,high,0),-w*.31,1.47);
  }
}

function tables(f:Frame,cover=false) {
  const rim=f.pole(0,.757,0,1.197,.084,c.biscuit,{shape:'cylinder',map:'losa'});
  const extra=f.trimOn(rim,'near');
  extra.pole(0,.395,0,.102,.744,deep);
  extra.pole(0,.074,0,.594,.086,deep);
  for(const s of sides){
    const x=.317*s;
    extra.pole(x,.817,.139,.256,.028,p.ivory,{shape:'cylinder'});
    extra.pole(x,.897,.139,.148,.146,p.ivory,{shape:'cylinder'});
    extra.pole(x,.97,.139,.126,.008,p.walnut,{shape:'cylinder'});
    extra.box(x,.804,-.127,.231,.019,.138,p.linen);
    const chair=f.box(s*.947,.447,-.065,.551,.058,.536,p.oak,{shape:'backSlat'});
    const t=f.trimOn(chair,'medium');
    t.box(s*1.124,.797,-.064,.061,.341,.538,p.timber,{ry:.017});
    for(const n of sides)for(const d of sides){
      const h=n===1?.718:.442;
      t.pole(s*(.966+.171*n),h*.5,-.073+.182*d,.041,h,c.deep);
    }
  }
  if(cover)umbrella(f,c.thyme);
}

/** A two-level public terrace, accessible from the old watercourse
 * on the roof or by the back stairs. The main passage stays open. */
function cafe(f:Frame) {
  const tones=[saffron,warm,c.cream];
  const depth=12.8;
  const w=17.831;
  for(let i=0;i<3;i++){
    const wall=f.at(0,i*3.5,0);
    const top=3.5;
    for(let n=-1;n<=1;n++){
      for(const s of sides){
        wall.box(n*w/3,top-.12,depth*.25*s,w/3,.24,depth*.5,i?p.oak:p.timber);
      }
    }
    for(const s of sides){
      const end=wall.at(s*(w*.5-.213),0,0,s===1?1:3);
      for(const j of sides) {
        const panel=end.box(j*3.614,1.64,0,5.312,3.271,.393,tones[i]);
        const t=end.trimOn(panel,'medium');
        t.box(4.541*j,.306,.122,3.711,.61,.201,c.cobalt,{shape:'azulejos'});
        oldShutter(end.at(3.841*j,1.826,.193),1.284,1.609,deep,i+j+2);
      }
      lintel(end,depth,tones[i],p.dust,top);
      if(!i)continue;
      end.box(0,2.788,0,1.931,.961,.371,c.cream);
      end.box(0,1.211,0,1.96,2.422,.144,p.glass,{group:'vidriera-fonda-'+s+'-'+i});
      ledge(end,0,.002,1.33,3.402,2.338,c.chalk,.18);
      for(const j of sides)guard(end.at(j*1.622,0,1.353,1),2.13);
    }
    const back=wall.at(0,0,-6.184,2);
    for(const s of sides) {
      back.box(5.036*s,1.649,0,7.739,3.279,.367,tones[i]);
      oldShutter(back.at(5.121*s,1.734,.173),1.236,1.631,c.deep,i+s+1);
    }
    back.box(0,2.922,0,2.423,.798,.361,tones[i]);
    if(i>0)back.box(0,1.233,0,2.215,2.457,.114,p.glass,{group:'vidriera-patio-'+i});
    lintel(back,w,tones[i],c.chalk,top);
    const south=wall.at(0,0,6.189);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*5.685;
      pier(south.at(x,0,0),.671,.601,2.388,i?sienna:c.slate);
      south.box(x,2.839,0,.679,.926,.612,i?sienna:c.slate);
      if(j===3)continue;
      span(south.at(x+2.842,2.369,0),5.031,1.043,.589,i?c.cream:c.brick);
    }
    lintel(south,w,tones[i],c.biscuit,top);
    if(i){
      for(let j=-1;j<=1;j++){
        ledge(south,j*5.848,.011,1.276,5.844,2.318,c.slate,.191);
        if(j)guard(south.at(j*5.87,0,2.361),5.776,deep);
        if(i===1&&j!==0)tables(south.at(j*5.8,0,1.273));
      }
    }
    if(i===2){
      laundry(south.at(5.516,1.896,2.379),5.888,523);
      pot(south,-3.865,1.392);
    }
    // A long diagonal shaft of daylight crosses the room near the bar.
    for(const s of sides){
      const col=wall.pole(s*4.748,1.638,-2.348,.197,3.292,c.copper);
      const detail=wall.trimOn(col,'medium');
      detail.pole(4.748*s,.156,-2.348,.414,.312,deep);
      detail.pole(4.748*s,3.108,-2.348,.489,.398,deep,{shape:'flutedStone'});
    }
    if(i===1)for(const s of sides)tables(wall.at(4.984*s,0,2.473));
  }
  const front=f.at(0,0,6.834);
  const floor=f.pave(0,0,17.844,12.722,p.ivory,.071);
  floor.map='azulejo';
  const interior=f.trimOn(floor,'medium');
  interior.box(-5.482,1.392,-4.531,4.277,2.687,.178,p.timber,{map:'roble'});
  for(const s of sides){
    interior.pave(s*2.293,0,.148,12.602,c.cobalt,.077);
    interior.pave(s*2.448,0,.081,12.602,c.teal,.078);
    const f0=f.at(0,0,0,s>0?0:2);
    for(const k of sides)interior.box(7.783*k,.536,-5.941*s,1.591,1.089,.134,c.cobalt,{shape:'azulejos'});
    const light=f0.pole(s*3.941,2.673,-1.558*s,.031,1.211,c.deep);
    const t=f0.trimOn(light,'near');
    t.pole(s*3.941,2.248,-1.558*s,.536,.296,p.brass,{shape:'cone'});
    t.orb(s*3.941,2.079,-1.558*s,.179,.176,.175,p.light);
  }
  front.sign(0,3.031,0,5.379,.517,'LA ÚLTIMA RONDA',p.ivory,deep).serif=true;
  const counter=f.box(-5.131,.577,.632,4.994,1.11,1.032,c.teal,{map:'azulejo'});
  const t=f.trimOn(counter,'medium');
  t.box(-5.131,1.186,.632,5.172,.145,1.274,p.oak);
  for(let i=0;i<8;i++){
    t.pole(-7.197+i*.587,1.447,.332,.181,.446,i%2?c.teal:p.ivory,{shape:'vessel',detail:'near'});
  }
  for(const s of sides){
    const shelf=f.box(-5.395,1.718+s*.361,-4.38,4.118,.083,.696,p.oak);
    const t=f.trimOn(shelf,'near');
    for(let i=0;i<9;i++){
      t.pole(-7.098+i*.416,1.965+s*.361,-4.398,.189,.497,i%3?p.ivory:p.teal,{shape:'vessel'});
    }
    t.box(-5.212+s*1.626,1.693,-4.63,.081,2.692,.094,c.deep);
  }
  for(let n=-1;n<=1;n++){
    const x=-5.122+1.577*n;
    const stool=f.pole(x,.412,1.981,.106,.841,deep);
    const leg=f.trimOn(stool,'medium');
    leg.pole(x,.842,1.981,.424,.127,c.tobacco);
    leg.pole(x,.094,1.981,.532,.153,c.deep);
  }
  for(const s of sides){
    tables(front.at(s*5.141,0,3.581),true);
    tables(front.at(s*5.141,0,5.899));
  }
  // Three alternating exterior runs leave an open slot above every tread.
  // The rear balcony serves two upper doorways and the watch terrace.
  const length=6.881,rise=3.5,stepWidth=2.28;
  for(let level=0;level<3;level++){
    const sign=level%2?-1:1;
    const run=level%2?-9.21:-11.824;
    const h=level*rise;
    const at=f.at(0,h,run,sign===1?3:1);
    for(let i=0;i<16;i++){
      const d=(i+.5)/16,z=length*(.5-d);
      const stair=at.box(0,rise*d,z,stepWidth,rise/16,length/16,p.salt,{tread:rise/16});
      const t=at.trimOn(stair,'medium');
      t.box(0,rise*(i+1)/16-.011,z+.175,stepWidth-.067,.023,.052,p.ochre);
      for(const s of sides){
        t.box(s*1.092,rise*d-.174,z,.115,.267,.525,c.deep,{rx:.472});
        t.box(s*1.096,rise*d+1.068,z,.046,.066,.512,c.deep,{rx:.472});
        if(i%2===0)t.pole(s*1.096,rise*d+.496,z,.036,1.128,c.deep);
      }
    }
    const landing=f.at(sign*4.761,h+rise,-9.821);
    const plate=landing.box(0,-.116,0,2.658,.232,6.821,c.slate);
    const iron=landing.trimOn(plate,'medium');
    iron.box(0,-.303,-.294,2.649,.191,6.271,c.deep);
    guard(landing.at(sign*1.283,0,0,1),6.56);
    guard(landing.at(0,0,-3.292),2.416);
    const bridge=f.box(0,h+rise-.122,-7.244,length+.011,.244,1.801,c.biscuit);
    const frame=f.trimOn(bridge,'medium');
    for(const s of sides){
      frame.box(3.045*s,h+rise-.394,-7.148,.163,.189,1.816,c.deep,{rx:-.429});
    }
    if(level>0)f.box(-sign*4.761,h+rise-.121,-7.245,2.654,.242,1.789,c.biscuit);
  }
  for(const a of sides){
    for(const b of sides){
      const x=5.823*a,z=-9.786+2.931*b;
      const column=f.pole(x,5.183,z,.177,10.367,deep);
      const t=f.trimOn(column,'medium');
      t.pole(x,.494,z,.369,.974,p.curb,{shape:'flutedStone'});
      for(let j=1;j<=3;j++)t.box(x,j*3.5-.287,z,.348,.151,.353,c.leaf);
    }
  }
  climb(f.at(3.919,0,8.631),7.019,.13);
  for(const s of sides){
    const edge=f.at(0,10.5,0,s===1?3:1);
    guard(edge.at(0,0,8.731),12.374,deep,true);
    const north=f.at(s*5.578,10.5,-6.24);
    if(s<0)guard(north,5.924,deep,true);
  }
  for(const a of [-4.33,4.33])pot(f.at(0,10.5,0),a,4.881,p.clay);
  const canopy=f.at(-4.132,10.504,1.719);
  tables(canopy,true);
}

export function roofs(city:Frame){
  cafe(city.at(150.526,0,-118.877));
  const span=10.423;
  const link=city.at(150.526,0,-102.3);
  for(let i=0;i<4;i++){
    const z=-(i+.5)*span/4;
    const plank=link.box(0,10.394,z,2.43,.212,span/4,p.timber,{map:'roble'});
    const t=link.trimOn(plank,'medium');
    for(const s of sides){
      t.box(1.09*s,10.164,z,.177,.312,span/4,c.deep);
      t.box(1.139*s,10.135,z,.221,.067,span/4,p.steel);
      if(i===1||i===2)t.box(1.178*s,10.741,z,.046,.712,.063,c.deep);
    }
    if(i===1||i===2)guard(link.at(-1.178,10.487,z,1),span/4,deep,true);
  }
  const next=seedOf(842);
  for(let i=0;i<4;i++){
    const x=167.86+i*12.459;
    const h=i===1||i===3?2:3;
    const f=city.at(x,0,-118.99);
    house(f,10.664,9.296,h,[warm,c.apricot,c.cream,c.ochre][i],i);
    for(const s of sides){
      const g=f.at(0,h*3.13,0,s===1?1:3);
      if(next()<.67)pot(g,next()*1.97-1,4.132,c.chalk);
    }
    if(i===0||i===3)climb(f.at(0,0,4.656),h*3.13,.124);
  }
}
