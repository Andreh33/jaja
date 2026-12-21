import { Frame, Q, p, sides } from './kit';
import { alto as c, climb, guard, ledge, line, rotate, span, tau } from './alto-kit';

/** Coordinates in world metres. The two public galleries line up with the
 * aqueduct walk and the old glass market, including the last stair riser. */
export const tower = { x:202,z:-76,steps:56,radius:4.64,width:2.44,market:6.3,water:10.5,terrace:16.8,top:21 };
const angle=tau/tower.steps;
export function helixHeight(i:number){
  const {market,water,terrace,top}=tower;
  if(i<0)return 0;
  if(i<40)return i*market/40;
  if(i<=44)return market;
  if(i<68)return market+(i-44)*(water-market)/24;
  if(i<=72)return water;
  if(i<110)return water+(i-72)*(terrace-water)/38;
  if(i<=114)return terrace;
  return i<139?terrace+(i-114)*(top-terrace)/25:top;
}
export function stepAt(i:number,radius=tower.radius){
  const a=-Q-i*angle;
  return {x:tower.x+Math.sin(a)*radius,z:tower.z+Math.cos(a)*radius,y:helixHeight(i),yaw:a+Q};
}

function core(f:Frame) {
  const shaft=6.737;
  for(let i=0;i<7;i++){
    const wall=f.pole(0,1.5+3*i,0,shaft,3,i%3===0?c.brick:p.brickDark,{map:'ladrillo'});
    const t=f.trimOn(wall,'medium').at(0,i*3,0);
    t.pole(0,.15,0,shaft+.088,.31,c.biscuit,{shape:'outerRing'});
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      const x=Math.sin(a),z=Math.cos(a);
      t.box(3.284*x,1.693,3.284*z,.684,2.218,.158,i%2?c.brick:p.clay,{ry:a,map:'ladrillo'});
      if((j+2*i)%3)continue;
      t.box(3.327*x,1.868,3.327*z,.496,1.323,.099,c.bluestone,{ry:a,shape:'shutterDoor'});
      t.box(3.344*x,1.192,3.344*z,.623,.091,.119,p.cornice,{ry:a});
    }
  }
  f.pole(0,21.081,0,6.803,.165,c.chalk,{shape:'disc'});
}

/** Clockwise self-supporting treads. Each tread has a true tangent yaw;
 * the tiny overlaps are below one stride even at the inner stringer. */
function staircase(f:Frame){
  const {width,radius}=tower;
  const depth=2*(radius+width*.5)*Math.tan(angle/2)+.018;
  const outer=radius+width*.5-.035;
  for(let i=1;i<=180;i++){
    const a=-Q-angle*i;
    const x=Math.sin(a),z=Math.cos(a),yaw=a+Q;
    const y=helixHeight(i),rise=y-helixHeight(i-1);
    const thick=rise>0?.203:.226;
    const ink=i%7===0?c.chalk:i%3===0?p.salt:c.biscuit;
    const host=f.box(x*radius,y-thick*.5,z*radius,width,thick,depth,ink,
      {shape:'saltSlab',ry:yaw,...(rise>0?{tread:rise}:{})});
    const trim=f.trimOn(host,'medium');
    trim.box(x*(outer-.087),y-.132,z*(outer-.087),.281,.22,depth*.967,
      i%7===0?p.ochre:c.slate,{ry:yaw,map:'granito'});
    if(i%4===0){
      trim.box(x*(radius-.164),y-.284,z*(radius-.164),width-.09,.163,.09,p.ironBlue,{ry:yaw});
      trim.box(x*(radius-.141),y-.584,z*(radius-.141),2.139,.076,.067,p.steel,{ry:yaw,rz:-.286});
    }
    const breakAt=(i<4||Math.abs(i-42)<3||Math.abs(i-70)<3||Math.abs(i-112)<3||Math.abs(i-154)<3);
    if(breakAt)continue;
    const rail=tower.width*.5-.122+radius;
    trim.pole(x*rail,y+.477,z*rail,.053,1.054,p.ironBlue);
    trim.pole(x*rail,y+.046,z*rail,.099,.151,p.steel,{detail:'near'});
    const c0=y+.978,c1=helixHeight(i+1)+.978;
    const middle=a-angle*.5;
    const r=rail*Math.cos(angle*.5);
    const run=2*rail*Math.sin(angle*.5);
    const h=Math.hypot(run,c1-c0);
    const pitch=Math.atan2(c1-c0,run);
    // Rotate a horizontal member in its local XY plane. This preserves
    // both endpoints through every landing without accumulating turn error.
    const u=Math.sin(middle)*r,v=Math.cos(middle)*r;
    trim.box(u,(c0+c1)*.5,v,h+.017,.062,.062,c.deep,{ry:middle,rz:-pitch});
    trim.box(u,(c0+c1)*.5-.53,v,h+.017,.031,.027,p.lead,{ry:middle,rz:-pitch});
    if(i%7===0){
      trim.pole(x*rail,y+1.052,z*rail,.092,.146,c.amber,{shape:'finial',detail:'near'});
    }
  }
}

function balcony(f:Frame,width:number){
  const slab=ledge(f,0,0,6.38,width,1.507,c.biscuit,.251);
  const t=f.trimOn(slab,'medium');
  t.box(0,-.165,7.144,width+.063,.187,.134,p.cornice,{shape:'castLedge'});
  for(const s of sides){
    const x=width*.422*s;
    t.box(x,-.627,6.314,.121,.186,1.587,c.deep,{rx:-.49});
    t.box(x,-.312,6.351,.163,.173,1.605,c.deep);
  }
  return slab;
}

function gallery(f:Frame) {
  const count=32;
  const radius=6.666;
  const reach=2*Math.tan(Math.PI/count);
  for(let i=0;i<count;i++){
    const a=tau*i/count;
    const x=Math.sin(a),z=Math.cos(a);
    const r=radius*1.117;
    const wide=(radius+.93)*reach;
    const slab=f.box(x*radius,-.119,z*radius,wide,.238,1.879,i%2?p.dust:c.chalk,
      {shape:'saltSlab',ry:a});
    const trim=f.trimOn(slab,'medium');
    trim.box(x*r,-.303,z*r,wide,.166,.231,c.brick,{ry:a,map:'ladrillo'});
    if(i>9&&i<23||i===0)continue;
    if(i%8===0)continue;
    trim.box(x*r,.527,z*r,wide-.043,.75,.062,c.deep,{shape:'pickets',ry:a});
    trim.box(x*r,.942,z*r,wide,.068,.074,c.copper,{ry:a});
    trim.pole(x*r,.522,z*r,.082,1.031,p.ironBlue);
  }
  for(const s of sides){
    const deck=f.at(0,0,0,s===1?1:-1);
    ledge(deck,0,-.013,8.33,3.54,1.86,p.salt);
    for(const k of sides)guard(deck.at(1.71*k,0,8.372,1),1.788);
    if(s===1)climb(deck.at(0,-tower.top,9.276),tower.top,.089);
    else guard(deck.at(0,0,9.161),3.42,c.copper);
  }
}

function crown(f:Frame){
  const n=12, radius=6.82;
  const cells=2*radius*Math.sin(Math.PI/n);
  const lip=radius*Math.cos(Math.PI/n);
  for(let i=0;i<n;i++){
    const a=tau*(i-.5)/n;
    const x=radius*Math.sin(a),z=radius*Math.cos(a);
    const p0=f.pole(x,1.751,z,.481,3.51,c.biscuit,{map:'losa'});
    const t=f.trimOn(p0,'medium');
    t.pole(x,.294,z,.711,.588,c.chalk,{shape:'flutedStone'});
    t.pole(x,.617,z,.639,.099,p.cornice);
    t.pole(x,2.638,z,.593,.382,c.copper,{shape:'flutedStone'});
    t.box(x,2.911,z,.749,.207,.726,p.cornice,{ry:a,shape:'castLedge'});
    const mid=tau*i/n;
    rotate(f,lip*Math.sin(mid),2.983,lip*Math.cos(mid),mid,q=>{
      span(q,cells-.418,1.475,.608,i%3?c.brick:p.brickDark);
      const pier=q.box(cells*.5,.733,0,.487,1.478,.589,c.brick);
      const trim=q.trimOn(pier,'medium');
      trim.box(cells*.5,.715,.295,.382,.75,.173,c.biscuit,{shape:'keystone'});
      trim.box(cells*.5,.793,.427,.162,.463,.059,c.teal,{rz:.212});
      trim.box(cells*.5,.793,.432,.162,.463,.061,c.teal,{rz:-.212});
      const rail=q.box(0,1.571,0,cells+.259,.231,.732,c.biscuit);
      const frieze=q.trimOn(rail,'medium');
      frieze.box(0,1.59,.377,cells+.143,.199,.067,c.teal,{shape:'brickInlay'});
      if(i%3===0){
        frieze.pole(0,1.01,0,.033,.632,c.deep);
        frieze.orb(0,.728,0,.248,.322,.248,p.light);
        frieze.pole(0,.948,0,.314,.11,c.deep,{shape:'cone'});
      }
    });
  }
  const ceiling=f.pole(0,4.783,0,14.71,.328,c.biscuit,{shape:'disc'});
  const t=f.trimOn(ceiling,'medium');
  t.pole(0,4.781,0,14.91,.413,c.chalk,{shape:'outerRing'});
  t.pole(0,4.976,0,14.797,.34,c.brick,{shape:'scallop'});
  const drum=f.pole(0,5.673,0,13.153,1.703,c.brick,{map:'ladrillo'});
  const skin=f.trimOn(drum);
  skin.pole(0,5.687,0,13.477,1.722,c.brick,{shape:'terraDrum',map:'ladrillo'});
  skin.pole(0,6.389,0,13.397,.88,c.chalk,{shape:'clayCrown'});
  skin.pole(0,6.751,0,12.827,.189,c.copper,{shape:'outerRing'});
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    skin.box(6.676*Math.sin(a),5.633,6.676*Math.cos(a),1.519,.677,.173,c.chalk,
      {shape:i%2?'shutterDoor':'brickInlay',ry:a,detail:'medium'});
  }
  const dome=f.box(0,6.542,0,12.931,9.486,12.931,c.copper,{shape:'dome',map:'bronce'});
  const ribs=f.trimOn(dome);
  ribs.pole(0,8.934,0,12.959,4.795,c.copper,{shape:'copperDome',map:'bronce'});
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    const x=Math.sin(a),z=Math.cos(a);
    for(let j=0;j<7;j++){
      const lo=Q*j/7,hi=Q*(j+1)/7;
      const l=6.526*Math.cos(lo),h=6.526*Math.cos(hi);
      const low=6.542+4.807*Math.sin(lo),high=6.542+4.807*Math.sin(hi);
      const d=(l+h)*.5;
      ribs.box(x*d,(low+high)*.5,z*d,Math.hypot(l-h,high-low)+.039,.089,.092,
        c.bluestone,{ry:a-Q,rz:Math.atan2(low-high,l-h),detail:'medium'});
    }
  }
  const mast=f.pole(0,12.379,0,.123,2.873,p.bronzeDark);
  const top=f.trimOn(mast);
  top.pole(0,11.316,0,1.438,.436,c.deep,{shape:'flutedStone'});
  top.pole(0,11.797,0,.738,.877,p.brass,{shape:'finial'});
  top.orb(0,13.781,0,.292,.317,.292,p.gold);
  top.box(-.543,13.316,0,1.068,.469,.076,c.deep,{canvas:'sheet'});
}

export function cistern(city:Frame){
  const f=city.at(tower.x,0,tower.z);
  core(f); staircase(f);
  balcony(f.at(0,tower.market,0),3.73);
  balcony(f.at(0,tower.water,0,2),3.73);
  const overlook=f.at(0,tower.terrace,0,3);
  balcony(overlook,3.52);
  guard(overlook.at(0,0,7.079),3.33);
  for(const s of sides)guard(overlook.at(1.71*s,0,6.334,1),1.542);
  gallery(f.at(0,tower.top,0));
  crown(f.at(0,tower.top,0));
  const porch=f.at(0,0,0,3);
  const arch=porch.box(0,4.173,7.624,6.37,.856,.862,c.brick,{map:'ladrillo'});
  const iron=porch.trimOn(arch,'medium');
  iron.box(0,4.646,7.624,6.699,.24,1.163,c.biscuit,{shape:'castLedge'});
  iron.box(0,3.673,7.624,6.197,.168,.952,c.biscuit,{shape:'castLedge'});
  for(const s of sides){
    const wall=porch.box(2.761*s,1.84,7.624,.824,3.68,.862,c.brick,{map:'ladrillo'});
    const coat=porch.trimOn(wall,'medium');
    for(let i=0;i<5;i++)coat.box(2.759*s,.361+.703*i,7.624,.916,.143,.933,c.biscuit);
    coat.box(2.761*s,.197,7.624,.967,.393,1.034,c.slate,{shape:'saltSlab'});
    line(coat,2.391*s,2.796,1.708*s,3.59,7.642,.094,c.deep);
  }
  span(porch.at(0,2.124,7.624),4.698,1.541,.791,c.brick);
  porch.sign(0,4.171,8.079,4.855,.64,'DEPÓSITO DE LOS ALTOS',c.deep,p.ivory).serif=true;
}
