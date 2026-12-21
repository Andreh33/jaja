import { Frame, Q, ground, p, sides, type Paint } from '../kit';
import { compass } from '../square';
import { lamp, bench, cypress, orangeTree } from '../streets';
import { palm } from '../boulevard';
import { fountain } from '../courts';
import { drainage, seasonal, wetjoint } from '../weathering';
import { alabaster, breccia, gilt, copper, biscuit, maroon, pale } from './layout';

const black:Paint=['slate','#313537'];
const shade:Paint=['stone','#868783'];
const evergreen:Paint=['plant','#4e6432'];
const crocus:Paint=['plant','#b96749'];
const ivory:Paint=['tile','#e5d7b8'];

function court(f:Frame,w:number,d:number,mid:boolean){
  const flags=f.pave(0,0,w,d,mid?p.salt:p.paving,.067);
  flags.map='plaza';
  const lines=f.trimOn(flags,'medium');
  for(const s of sides){
    lines.pave(0,s*(d*.5-.318),w,.235,breccia,.073).map='granito';
    lines.pave(s*(w*.5-.33),0,.225,d-.668,shade,.073).map='granito';
    lines.pave(s*(w*.5-.561),0,.043,d-.541,maroon,.078).map='granito';
    lines.pave(0,s*(d*.5-.515),w-.823,.046,black,.081).map='granito';
  }
  // Alternate granite pins and thin bands of ceramic inlay break up the
  // otherwise uniform grid of ashlar. The walking surface stays planar.
  const cols=Math.floor(w/3.441),rows=Math.floor(d/3.201);
  const x=(w-1.42)/Math.max(1,cols),z=(d-1.521)/Math.max(1,rows);
  for(let i=1;i<cols;i++){
    const dx=(i-cols*.5)*x;
    lines.pave(dx,0,.066,d-1.146,shade,.071).map='losa';
    for(let j=1;j<rows;j++){
      const dz=(j-rows*.5)*z;
      lines.pave(dx,dz,.366,.366,breccia,.077,Q*.5).map='losa';
      lines.pave(dx,dz,.253,.253,(i+j)%3===1?maroon:copper,.082,Q*.5).map='losa';
      lines.pave(dx,dz,.087,.087,ivory,.086,Q*.5).map='losa';
    }
  }
  for(let j=1;j<rows;j++)lines.pave(0,(j-rows*.5)*z,w-1.411,.063,shade,.073).map='losa';
  const close=f.trimOn(flags,'near');
  for(const s of sides){
    const dx=(w*.5-.893)*s,dz=(d*.5-.886)*s;
    drainage(close.at(dx,0,dz),.079,.631,.366);
    seasonal(close,dx*.917,.079,dz*.882,.728);
    wetjoint(close,dx*.824,.078,dz*.793);
  }
}

function hedge(f:Frame,w:number,d:number,accent:boolean){
  const stone=f.box(0,.381,0,w,.721,d,biscuit,{map:'losa',shape:'parterre'});
  const soil=f.trimOn(stone,'medium');
  soil.box(0,.474,0,w*.914,.211,d*.904,p.walnut,{shape:'ashlar',map:'corcho'});
  soil.box(0,.184,0,w*.982,.116,d*.989,breccia,{shape:'parterre',map:'granito'});
  f.box(0,.931,0,w*.866,.849,d*.822,evergreen,{foliage:'bush'});
  const count=Math.floor(w*.97);
  const petals=f.trimOn(stone,'near');
  for(let i=0;i<count;i++){
    const x=(i+.5-count*.5)*.775,z=.231*Math.sin(2.714*i);
    for(let j=0;j<3;j++){
      const a=i+j*2.094;
      petals.orb(x+.118*Math.sin(a),1.223+.092*Math.cos(a*2),z+.11*Math.cos(a),.128,.104,.144,accent?crocus:ivory);
    }
  }
}

function Urn(f:Frame,bright=false) {
  const block=f.box(0,.601,0,.971,1.106,.929,breccia,{map:'granito',shape:'ashlar'});
  const s=f.trimOn(block);
  s.box(0,.951,.021,1.076,.318,1.092,biscuit,{map:'losa',shape:'moulding'});
  s.box(0,1.141,0,1.166,.164,1.176,p.cornice,{map:'losa',shape:'ashlar'});
  for(let i=0;i<4;i++){
    const side=s.at(0,0,0,i);
    side.box(0,.536,.467,.622,.403,.083,pale,{shape:'plaque',map:'losa'});
  }
  f.box(0,1.793,0,1.296,1.194,1.036,bright?p.cornice:alabaster,{shape:'urn',map:'losa'});
}

function terrace(f:Frame) {
  // A rounded seat wall and two stand-alone benches leave four ways out of
  // each garden. No continuous planter runs across the subway approaches.
  fountain(f,true);
  const spray=f.box(0,1.509,0,4.192,1.404,4.192,['glass','#d9efe8'],{shape:'fanJet'});
  f.animate(spray,0,1.509,0,'y',.206);
  for(const s of sides){
    bench(f.at(s*5.049,0,0,-s));
    bench(f.at(0,0,s*5.301,s===1?2:0));
    for(const z of [-4.546,4.546]){
      palm(f.at(s*4.793,0,z),7.718+.374*s+(z>0?.47:0));
      hedge(f.at(3.683*s,0,z+(z>0?1.874:-1.874)),5.551,1.614,s===1);
    }
    lamp(f.at(s*6.811,0,-1.621));
    lamp(f.at(s*6.811,0,1.621));
  }
}

function paving(f:Frame){
  court(f.at(0,0,10.305),25.844,23.475,true);
  // These strips flank the two original apertures at x=±[13,23] in the
  // permanent ground plane. Their edge stops outside the station balusters.
  for(const s of sides){
    court(f.at(s*18.049,0,4.313),10.087,15.121,false);
    court(f.at(s*18.049,0,20.135),10.087,3.825,false);
    court(f.at(s*34.739,0,9.322),23.111,25.436,false);
    court(f.at(s*41.953,0,-25.239),8.897,43.561,false);
    for(let j=0;j<3;j++){
      const x=18.069*s,z=(4.543+j*2.987);
      const host=f.box(x,.082,z,3.519,.027,1.398,breccia,{...ground,map:'losa',shape:'ashlar'});
      f.trimOn(host,'medium').box(x,.099,z,3.34,.031,1.212,p.salt,{map:'losa',shape:'ashlar'});
    }
  }
  compass(f.at(0,0,12.841),5.462);
  // A third service path along the rear arcade.
  const rear=f.pave(0,-50.637,87.419,6.182,p.paving,.073);
  rear.map='adoquin';
}

function wind(f:Frame,hand:number){
  const pedestal=f.box(0,.641,0,1.256,1.154,1.178,biscuit,{map:'losa',shape:'ashlar'});
  const t=f.trimOn(pedestal,'medium');
  t.box(0,.138,0,1.447,.214,1.373,breccia,{shape:'ashlar',map:'granito'});
  t.box(0,1.193,0,1.523,.277,1.493,p.cornice,{shape:'moulding',map:'losa'});
  const mast=f.pole(0,2.966,0,.195,3.515,p.bronzeDark,{shape:'casting'});
  f.trimOn(mast).pole(0,4.587,0,.484,.359,gilt,{shape:'turning'});
  // The cutwork rotor and its paired oxidised petals cast shifting shadows
  // on the sun-washed marble. One shaft carries all four breakable leaves.
  const group='brisas-'+hand;
  for(let i=0;i<4;i++){
    const a=i*Q;
    const petal=f.box(Math.sin(a)*.719,4.572+Math.cos(a)*.719,.237,.374,1.463,.093,i%2?copper:gilt,
      {shape:'hemmedFlag',ry:0,rz:-a,group});
    f.animate(petal,0,4.572,.237,'z',hand*-.926);
  }
  f.pole(0,4.572,.245,.462,.482,gilt,{rx:Q,shape:'turning'});
}

export function gardens(f:Frame){
  paving(f);
  for(const s of sides){
    const inner=f.at(10.73*s,0,0);
    for(const z of [6.91,18.941])lamp(inner.at(0,0,z));
    for(const z of [9.44,15.81])bench(inner.at(.233*s,0,z,-s));
    orangeTree(inner.at(.568*s,0,12.588));
    Urn(f.at(s*7.096,0,3.293),true);
    wind(f.at(s*15.421,0,5.761),s);
    cypress(f.at(s*17.528,0,.818),6.457);
    cypress(f.at(s*23.851,0,.553),5.729);
    hedge(f.at(s*20.628,0,.771),4.058,1.741,true);
    lamp(f.at(s*26.344,0,6.369));
    terrace(f.at(s*35.442,0,10.734));
    for(let i=0;i<6;i++) {
      const along=f.at(s*43.276,0,-43.075+6.673*i);
      if(i===3)continue;
      if(i%2)orangeTree(along);else cypress(along,6.12+i*.581);
      if(i%2===0)bench(along.at(0,0,2.346,-s));
    }
    for(const x of [9.704,24.441,36.996]){
      const rear=f.at(s*x,0,-51.347);
      if(x<10)lamp(rear);else orangeTree(rear);
    }
  }
}
