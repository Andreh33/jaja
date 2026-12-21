import {millstones,storehouse} from './litoral-storehouse';
import {Q,p,sides,type Frame} from '../city/kit';
import {guard} from '../city/alto-kit';
import {throughArch} from '../city/arcades';
import {bench} from '../city/streets';
import {mill} from './litoral-mill';

const top=12.43;
const low=6.83;
const width=11.64;
const start=-198.18;
const pitch=.3;
const count=27;
const end=start+count*pitch;
const lamp=['light','#ffce83'] as const;
const slate=['stone','#97816d'] as const;

function beacon(f:Frame,x:number,z:number){
  const plinth=f.pole(x,.351,z,.423,.712,p.dust,{shape:'footing'});
  const t=f.trimOn(plinth,'medium').at(x,0,z);
  t.pole(0,.691,0,.461,.113,p.ironBlue);
  t.pole(0,1.158,0,.488,.104,p.petrol);
  t.pole(0,1.221,0,.452,.089,p.gold,{shape:'footing'});
  for(const s of sides)for(const d of sides)t.pole(s*.136,.921,d*.136,.029,.447,p.bronzeDark);
  f.pole(x,.93,z,.358,.422,lamp,{shape:'cloche'});
}

function terrace(f:Frame){
  const pier=f.at(-204,0,153.6);
  const a=pier.at(0,top,0);
  // Four rows rest on the mill core and lower arcade. The extra landing
  // reaches the break between two existing roadside barriers.
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const pitch=width*.25;
    const plate=a.box((i-1.5)*pitch,-.187,(j-1.5)*pitch,pitch,.374,pitch,p.limestone,{map:'losa'});
    if(j===3){
      const t=a.trimOn(plate,'medium').at((i-1.5)*pitch,0,width*.5);
      t.box(0,-.339,0,pitch,.257,.153,p.cream,{shape:'moulding'});
      t.box(0,-.152,0,pitch,.143,.097,p.cobalt,{shape:'brickInlay',map:'azulejo'});
      t.box(0,.021,-.305,pitch,.038,.182,p.teal,{map:'azulejo'});
    }
  }
  const neck=a.box(.76,-.397,-6.734,3.98,.794,1.829,p.sand,{map:'plaza'});
  const entry=a.trimOn(neck,'medium');
  for(const s of sides)entry.box(.76+1.784*s,.017,-6.734,.158,.037,1.804,p.teal,{map:'azulejo'});
  for(let i=0;i<3;i++){
    const host=pier.box((i-1)*3.864,7.608,-1.774,3.864,8.913,7.912,p.sand,{map:'granito'});
    const t=pier.trimOn(host,'medium');
    t.box((i-1)*3.864,9.276,2.185,3.861,5.638,.139,p.cream,{shape:'quayAshlar',map:'granito'});
    if(i===1)continue;
    const side=i-1;
    t.box(5.801*side,9.081,-1.774,7.912,5.939,.081,p.sand,{ry:side*Q,shape:'quayAshlar'});
  }
  const west=pier.box(-5.38,8.261,3.815,.864,7.605,3.852,p.sand,{map:'granito'});
  pier.trimOn(west,'medium').box(-4.912,9.184,3.815,3.783,5.531,.141,p.cream,{ry:Q,shape:'quayAshlar'});
  const bay=3.588;
  for(let i=0;i<=3;i++){
    const x=(i-1.5)*bay;
    const shaft=pier.box(x,7.655,5.774,.747,5.084,.768,slate,{map:'granito'});
    const t=pier.trimOn(shaft,'medium').at(x,0,5.774);
    t.box(0,7.124,0,1.074,.678,0.983,p.cream,{shape:'cornerStone'});
    t.box(0,7.467,0,.994,.126,.922,p.cobalt,{shape:'moulding'});
    t.box(0,9.987,0,1.041,.219,1.045,p.cornice,{shape:'moulding'});
    if(i<3)throughArch(pier.at(x+bay*.5,10.051,5.774),bay-.693,.815,2.037,p.chalk,p.dust);
  }
  // Facing the sea, with an opening to the return stair at the east end.
  guard(a.at(0,0,5.671),11.451,p.petrol);
  guard(a.at(-5.671,0,0,1),11.39,p.petrol);
  guard(a.at(5.671,0,-1.821,1),7.691,p.petrol);
  guard(a.at(5.671,0,4.911,1),1.492,p.petrol);
  guard(a.at(-3.557,0,-5.56),4.208,p.petrol);
  guard(a.at(4.244,0,-5.56),2.924,p.petrol);
  for(const s of sides){
    beacon(a,5.319*s,5.293);
    beacon(a,.76+s*1.826,-6.321);
  }
  bench(a.at(-3.41,0,3.753));
  bench(a.at(3.233,0,3.813));
  mill(a);
}

function stair(f:Frame){
  const h=(top-low)/count;
  for(let i=0;i<count;i++){
    const y=top-(i+1)*h;
    const x=start+(i+.5)*pitch;
    const base=.391;
    const step=f.box(x,(y+base)*.5,156.627,1.974,y-base,pitch,p.sand,{ry:Q,tread:h,map:'granito'});
    const t=f.trimOn(step,'medium');
    t.box(x+pitch*.5,y-.029,156.627,.067,.058,1.986,p.limestone);
    t.box(x+pitch*.5,y-.132,156.627,.024,.139,1.935,i%3?p.teal:p.cobalt,{map:'azulejo'});
    if(i%3===0)t.box(x+pitch*.5+.013,y-.112,156.627,.024,.082,.084,p.brass,{rx:.742});
  }
  const length=end-start,angle=Math.atan2(low-top,length);
  for(const s of sides){
    const z=156.627+s*0.983;
    const x=start+length*.5;
    const y=(top+low)*.5+.867;
    const rail=f.pole(x,y,z,.082,Math.hypot(length,top-low),p.ironBlue,{rz:angle-Q});
    const t=f.trimOn(rail,'medium');
    t.pole(x,y-.561,z,.041,Math.hypot(length,top-low),p.brass,{rz:angle-Q});
    for(let i=0;i<count;i++){
      const u=start+(i+.499)*pitch;
      t.pole(u,top-(i+.55)*h+.384,z,.041,.994,p.ironBlue);
      if(i%3===0)t.pole(u,top-(i+.55)*h+.796,z,.11,.173,p.gold,{shape:'turning'});
    }
  }
  const balcony=f.at(0,low,0);
  const landing=balcony.box(end+1.244,-3.412,157.965,2.49,6.824,4.73,p.sand,{map:'losa'});
  const t=balcony.trimOn(landing,'medium');
  t.box(end+2.493,-.694,157.965,4.719,1.374,.129,p.cream,{ry:Q,shape:'quayAshlar'});
  guard(balcony.at(end+2.387,0,157.965,1),4.469,p.ironBlue);
  guard(balcony.at(end+1.244,0,155.702),2.312,p.ironBlue);
  beacon(balcony,end+2.051,159.881);
  for(let i=0;i<3;i++){
    const x=start+(i+.5)*2.7;
    const slab=balcony.box(x,-.213,158.934,2.711,.426,2.759,slate,{map:'losa'});
    const t=balcony.trimOn(slab,'medium');
    t.box(x,-.246,160.296,2.694,.372,.128,p.cream,{shape:'moulding'});
    t.box(x,.018,159.955,2.69,.035,.191,p.teal,{map:'azulejo'});
    balcony.box(x,-3.636,158.914,.797,6.531,1.832,p.stone,{map:'granito'});
  }
  guard(balcony.at(-192.948,0,160.141),10.398,p.ironBlue);
  for(const s of sides){
    const brim=balcony.pole(end+1.948,.217,157.944+s*1.168,.529,.477,p.clay,{shape:'clayPot'});
    const t=balcony.trimOn(brim,'medium');
    t.box(end+1.948,.602,157.944+s*1.168,.607,.504,.584,['plant','#99a884'],{shape:'westAgave'});
    t.pole(end+1.948,.42,157.944+s*1.168,.454,.063,p.walnut,{shape:'disc'});
  }
  for(let i=0;i<3;i++){
    const x=-204+(i-1)*3.882;
    const block=balcony.box(x,-3.359,157.972,3.882,6.718,4.681,p.sand,{map:'losa'});
    const t=balcony.trimOn(block,'medium');
    t.box(x,-3.365,160.268,3.87,6.606,.168,p.dust,{shape:'quayAshlar',map:'granito'});
    t.box(x,-.257,160.289,3.866,.318,.156,p.cornice,{shape:'moulding'});
    guard(balcony.at(x,0,160.107),3.812,p.petrol);
  }
}

export function litoral(frame:Frame){
  terrace(frame);
  stair(frame);
  millstones(frame.at(-204,top,153.6));
  storehouse(frame.at(-204,low,155.934));
}
