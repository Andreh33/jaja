import { Frame, Q, p, sides, type Paint } from './kit';
import { cornice, pilaster, railing, shutter, stroke } from './masonry';

type Elevation={
  width:number;
  depth:number;
  paint:Paint;
  tile:Paint;
  party?:-1|1;
  upper:number;
  terrace:boolean;
  variation:number;
};

function parapet(f:Frame,w:number,n:number){
  const guard=f.box(0,.141,.763,w+.193,.193,1.675,p.cornice);
  const a=f.trimOn(guard);
  a.box(0,.044,.729,w+.081,.143,1.571,p.dust);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*w/n;
    a.box(x,-.097,.642,.127,.097,1.293,p.ironBlue);
    a.box(x,-.381,.494,.127,.108,1.37,p.ironBlue,{rx:-.515});
  }
  for(const s of sides)f.box(s*(w*.5-.014),.778,1.492,.071,1.053,.089,p.ironBlue);
  const rail=f.box(0,1.259,1.491,w,.078,.115,p.ironBlue);
  const upright=f.trimOn(rail);
  railing(upright.at(0,.278,1.491),w,.958,Math.ceil(w/.223));
  for (const i of sides)railing(upright.at(i*w*.497,.278,.819,1),1.344,.961,6);
}

// A recessed shutter has a second set of panels behind the reflective glass.
// The virtual room is a shallow painted niche in an inaccessible upper floor.
export function casement(f:Frame,w:number,h:number,paint:Paint,seed:number,fine=false){
  const reveal=f.box(0,0,.065,w+.211,h+.147,.237,p.walnut);
  const joinery=f.trimOn(reveal);
  joinery.box(0,.039,.183,w,h-.054,.055,p.soot);
  const lining=seed%5===1?p.paper:seed%3===2?p.sage:p.plaster;
  const open=.153+.613*Math.abs(Math.sin(seed*35.163));
  const fabric=w*open;
  joinery.box((w-fabric)*.5-.097,.003,.218,fabric-.079,h-.146,.034,lining);
  if(fine&&open>.27)for(let i=0;i<5;i++){
    joinery.box(w*.5-fabric*(.16+.174*i),0,.237,.027,h-.163,.023,p.dressed);
  }
  const glass=f.box(0,.02,.254,w-.069,h-.102,.039,p.sea);
  const muntin=f.trimOn(glass);
  muntin.box(0,.039,.276,.074,h-.078,.129,paint);
  for(const s of sides){
    muntin.box((w*.5-.031)*s,.022,.284,.091,h+.05,.093,paint);
    muntin.box(0,(h*.5-.054)*s+.018,.283,w,.086,.093,paint);
    muntin.box(0,h*.188*s,.283,w,.047,.052,paint);
  }
  const cap=f.box(0,h*.5+.137,.186,w+.479,.124,.517,p.limestone);
  const drip=f.trimOn(cap);
  drip.box(0,h*.5+.081,.205,w+.356,.079,.404,p.dust);
  drip.box(0,h*.5+.202,.184,w+.537,.044,.567,p.cornice);
  drip.box(0,h*.5+.237,.171,w+.571,.028,.642,p.lead);
  joinery.box(0,-h*.5-.066,.205,w+.397,.116,.536,p.cornice);
  for(const s of sides){
    joinery.box((w*.5+.103)*s,0,.127,.177,h+.109,.273,p.dressed);
    if(fine){
      const offset=seed%4===0&&s===1?-.204:.194;
      shutter(joinery.at((w*.745+offset)*s,.017,.19),w*.449,h*.982,paint,10);
    }
  }
}

function bay(f:Frame,w:number,h:number,paint:Paint,index:number){
  const light=f.box(0,h*.5,.074,w-.219,h,.116,p.sea);
  const a=f.trimOn(light);
  a.box(0,h*.5,.011,w-.121,h+.19,.064,p.soot);
  for(const i of [-1,0,1]){
    a.box((w*.5-.03)*i,h*.5,.193,.071,h+.083,.21,paint);
    a.box(0,h*(.5+.491*i),.223,w,.08,.134,paint);
  }
  a.box(0,h*.712,.235,w,.048,.118,paint);
  a.box(0,-.071,.106,w+.301,.126,.477,p.cornice);
  a.box(0,h+.053,.119,w+.343,.136,.449,p.limestone);
  if(index%2===0){
    const slats=f.box(0,h*.849,.238,w-.158,h*.253,.038,p.verdigris);
    const louver=f.trimOn(slats);
    for(let i=0;i<5;i++)louver.box(0,h*(.76+.045*i),.277,w-.173,.059,.042,p.patina);
  }
}

export function eave(f:Frame,width:number,depth:number,run:number,pitch=.221){
  // The roof is split longitudinally so that a damaged cornice leaves part
  // of the rafters visible from below.
  const length=run/Math.cos(pitch);
  const top=run*Math.tan(pitch);
  for(const i of sides){
    const s=f.at(0,0,i*(depth*.5-run*.5),i===1?0:2);
    for(let j=0;j<3;j++){
      const section=s.at((j-1)*width/3,0,0);
      const tiles=section.box(0,top*.5+.097,0,width/3,.137,length,p.terracotta,{rx:pitch,map:'teja'});
      const edge=section.trimOn(tiles);
      edge.box(0,0,run*.5-.069,width/3,.156,.182,p.timber);
      edge.box(0,.032,run*.5+.043,width/3,.162,.083,p.lead);
      edge.box(0,.01,run*.5+.121,width/3,.085,.136,p.ironBlue);
      for(let k=0;k<6;k++)edge.box((k-2.5)*width/18,-.147,run*.5-.277,.134,.161,.614,p.timber,{rx:pitch});
    }
    const corner=f.at(i*(width*.5-.168),0,0,i);
    if(depth===run*2){
      const apex=corner.box(0,top*.25,0,.282,top*.54,.117,p.brickDark);
      const ends=corner.trimOn(apex);
      for(const s of sides){
        ends.box(s*run*.5,top*.5,.071,run,top,.226,p.dressed,{shape:'wedge',ry:s===1?2*Q:0});
        stroke(ends,0,top+.035,s*run,.014,.278,.175,.273,p.cornice);
      }
    }
  }
  if(depth===run*2)f.pole(0,top+.179,0,.242,width+.133,p.rust,{rz:Q});
}

export function flue(f:Frame,wide=false){
  const w=wide?.982:.607;
  const masonry=f.box(0,1.33,0,w,2.652,.876,p.brick);
  const t=f.trimOn(masonry);
  t.box(0,1.593,0,w+.072,.063,.95,p.iron);
  t.box(0,2.39,0,w+.083,.073,.958,p.brickDark);
  t.box(0,2.506,0,w+.117,.125,1.036,p.brickDark);
  t.box(0,2.611,0,w+.143,.081,1.07,p.dust);
  const vent=f.box(0,2.707,0,w+.009,.199,.847,p.soot);
  const cap=f.trimOn(vent);
  for(const x of sides)for(const z of sides)cap.box((w*.5-.024)*x,2.753,.377*z,.134,.289,.148,p.brick);
  cap.box(0,2.926,0,w+.227,.115,1.082,p.limestone);
  cap.box(0,3.012,0,w+.284,.066,1.142,p.lead);
}

export function house(f:Frame,{width:w,depth:d,paint,tile,upper,party,terrace,variation}:Elevation){
  const shutters=tile===p.cobalt?p.blue:tile===p.red?p.walnut:p.verdigris;
  for(let i=0;i<upper;i++){
    const a=f.at(0,i*3.69,0);
    for(const j of [-1,0,1]){
      const x=j*w/3;
      const body=a.box(x,1.727,-d*.5,w/3,3.438,d,paint);
      const moulding=a.trimOn(body);
      if(j!==0){
        pilaster(moulding.at(j*(w*.5-.283),.063,.043),.412,3.261,p.dressed);
        if(party!==j)for(const sx of [-.29,0,.29]){
          const facade=a.at(w*.5*j,1.102,d*(sx-.5),j);
          bay(facade,1.886,1.789,shutters,i+j+Math.round(sx*11));
        }
      }
      const floor=a.box(x,3.556,-d*.5,w/3,.267,d+.346,p.limestone);
      const trim=a.trimOn(floor);
      trim.box(x,3.449,.15,w/3,.089,.314,p.dust);
      trim.box(x,3.597,.146,w/3,.128,.471,p.cornice);
      const g=a.at(x,1.711,0);
      casement(g,1.584,2.287,shutters,variation+i*5+2*j,true);
      if(j===0&&i!==0)parapet(g.at(0,-1.701,0),2.455,2);
      const back=a.at(x,.979,-d,2);
      bay(back,1.977,1.733,p.ironBlue,variation+j+i);
    }
    if(i===0)parapet(a,w-1.837,7);
    for(const j of sides)if(party!==j){
      const pipe=a.pole(j*(w*.5+.068),1.851,-d+.719,.149,3.713,p.lead);
      const clips=a.trimOn(pipe);
      for(const y of [.527,2.972])clips.pole(j*(w*.5+.069),y,-d+.719,.196,.07,p.iron);
    }
  }
  const roof=f.at(0,3.69*upper,-d*.5);
  for(const s of sides){
    const wall=roof.at(0,0,s*d*.5,s===1?0:2);
    const point=wall.box(0,.121,0,w+.176,.239,.445,p.dust);
    cornice(wall.trimOn(point).at(0,.097,.068),w+.136,.439,p.cornice);
  }
  if(!terrace){
    eave(roof.at(0,.277,0),w+.597,d+1.062,(d+1.062)*.5,.247);
    for(const s of sides)flue(roof.at(s*(w*.5-2.037),.892,s*2.514),s>0);
  }
  return roof;
}
