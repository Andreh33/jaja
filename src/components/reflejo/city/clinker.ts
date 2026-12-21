import { Frame, Q, p, sides, type Paint } from './kit';
import { hullPoint, keel, lofts, offset, plankExtent, sheer, stations } from './lines';
import type {Part} from './types';

const bootTop:Paint=['steel','#d3c7a6'];
const black:Paint=['steel','#292f32'];
const brass:Paint=['gold','#bb9653'];
const larch:Paint=['wood','#815438'];
const varnish:Paint=['wood','#7e4c2b'];
type XYZ=[number,number,number];

/** Align a lathed part with a pair of surveyed endpoints. */
export function stay(f:Frame,a:XYZ,b:XYZ,diameter:number,paint:Paint,braid=false){
  const [x,y,z]=a;
  const dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  const h=Math.hypot(dx,dy,dz);
  const c=Math.cos(f.yaw),s=Math.sin(f.yaw);
  const u=(dx*c+dz*s)/h,w=(dz*c-dx*s)/h;
  const cable=f.pole(x+dx*.5,y+dy*.5,z+dz*.5,diameter,h,paint,braid?{shape:'hemp',map:'tela'}:{});
  cable.ry=0;
  cable.rx=Math.atan2(w,dy/h);
  cable.rz=-Math.asin(Math.max(-1,Math.min(1,u)));
  return cable;
}

function frames(f:Frame,host:Part,s:number,a:number,b:number){
  const ribs=f.trimOn(host,'medium');
  for(let i:number=a;i<b;i++){
    const [z]=stations[i],[end]=stations[i+1];
    const middle=(z+end)*.5;
    const {x}=offset(middle);
    const c=ribs.at(0,0,middle);
    c.box(s*x*.404,3.019,0,x*.776,.163,.084,p.timber);
    for(const [a,b] of [[.171,.33],[.33,.547],[.547,.936]]){
      const [x0,y0]=hullPoint(middle,a),[x1,y1]=hullPoint(middle,b);
      const u=(x1-x0)*.757,v=y1-y0;
      c.box(s*(x0+x1)*.3785,(y0+y1)*.5,0,.066,Math.hypot(u,v),.068,larch,{rz:-s*Math.atan2(u,v)});
    }
  }
}

function brace(f:Frame,s:number,z:number){
  const {x,bottom}=offset(z);
  const deck=f.box(s*x*.566,2.612+.21*(bottom-keel),z,x*.221,.763,.122,larch,{rz:-s*.157});
  const t=f.trimOn(deck,'near');
  for(const k of [.49,.72,.91])t.pole(s*x*k,3.012,z,.036,.191,brass);
  return deck;
}

function bodySection(f:Frame,side:number,id:number,paint:Paint,boarding:boolean){
  const [a,b]=lofts[id];
  const extent=plankExtent(id);
  const mid=id===2?5.162:extent.z;
  const primary=brace(f,side,mid);
  const timber=f.trimOn(primary);
  const shape=side>0?(['portAft','portBeam','portBow'] as const)[id]:
      (['starAft','starBeam','starBow'] as const)[id];
  timber.box(side*extent.x,extent.y,extent.z,extent.w,extent.h,extent.d,paint,{shape,map:'esmalte',detail:'far'});
  frames(f,primary,side,a,b);
  const fittings=f.trimOn(primary,'medium');
  for(let i:number=a;i<b;i++){
    const [z,w,down]=stations[i],[end,width,up]=stations[i+1];
    const center=(z+end)*.5;
    const yaw=Math.atan2(side*(width-w),end-z);
    const d=Math.hypot(width-w,end-z);
    const offsetX=side*(w+width)*.5;
    const low=keel+.5*(up+down);
    const gate=boarding&&side===1&&i>=6&&i<=7;
    // The true contact at foot height is a buried strake, pitched inwards.
    // The top rail is independent so breaking it opens another boarding point.
    if(i<13){
      const d0=Math.max(.16,d-.112);
      const pitch=Math.atan2(.211*Math.abs(offsetX),.517*(sheer-low));
      const wall=f.box(offsetX*.81,low+(sheer-low)*.707,center,.124,(sheer-low)*.549,d0,
        larch,{ry:yaw,rz:-side*pitch});
      const inner=f.trimOn(wall,'near');
      inner.box(offsetX*.659,low+(sheer-low)*.545,center,.056,.072,d0,black,{ry:yaw});
    }
    if(i<12){
      const [x0,y0]=hullPoint(z,.304),[x1,y1]=hullPoint(end,.304);
      const yaw=Math.atan2(side*(x1-x0),end-z);
      const len=Math.hypot(x1-x0,end-z);
      const rib=f.box(side*(x0+x1)*.411,(y0+y1)*.5+.109,center,.068,.313,len-.093,larch,
        {ry:yaw,rz:-side*.882});
      const c=f.trimOn(rib,'near');
      c.box((x0+x1)*.401*side,.5*(y0+y1)+.176,center,.069,.112,len-.18,p.oak,{ry:yaw,rz:-side*.882});
    }
    const railHeight=gate?3.128:3.248;
    const rail=f.box(offsetX*.986,railHeight,center,.167,gate?.052:.188,d+.029,gate?p.oak:p.putty,
      {ry:yaw,map:gate?'cubierta':'losa'});
    const coaming=f.trimOn(rail);
    if(!gate)coaming.box(offsetX*.987,3.354,center,.192,.064,d+.044,varnish,{ry:yaw});
    const edgeX=side*((w+width)*.5+.011);
    fittings.box(edgeX,3.112,center,.067,.078,d+.037,black,{ry:yaw});
    fittings.box(edgeX,3.071,center,.042,.024,d+.042,brass,{ry:yaw});
    const point=hullPoint(z,.848),next=hullPoint(end,.848);
    const stripeX=side*(point[0]+next[0])*.5;
    const pitch=-Math.asin((next[1]-point[1])/d);
    const band=fittings.box(stripeX,.5*(point[1]+next[1]),center,.061,.099,d+.038,bootTop,{ry:yaw});
    band.rx=pitch*Math.cos(band.ry??0);
    if(i<12){
      const wet=f.trimOn(primary,'near');
      wet.box(stripeX,.5*(point[1]+next[1])-.046,center,.063,.017,d+.036,p.ochre,{ry:yaw});
    }
    if(!gate){
      const anchor:[number,number,number]=[side*w*.986,4.027,z];
      const next:[number,number,number]=[side*width*.986,4.027,end];
      stay(coaming,anchor,next,.046,p.zinc);
      stay(coaming,[anchor[0],3.748,z],[next[0],3.748,end],.019,black);
      for(const [x,v] of [[anchor[0],z],[next[0],end]]){
        if(v===end&&!(boarding&&i===5)&&i!==13)continue;
        coaming.pole(x,3.68,v,.053,.753,p.nickel);
        coaming.pole(x,3.433,v,.092,.146,p.lead);
        coaming.orb(x,4.027,v,.073,.073,.073,p.zinc);
      }
    }
    if(i%2===0&&i!==6){
      const fast=f.trimOn(rail,'near');
      const px=side*(w+width)*.5;
      for(const h of [3.116,3.241])fast.pole(px+.054*side,h,center,.042,.035,brass,{rz:Q});
    }
  }
}

function stern(f:Frame,hue:Paint,boarding:boolean){
  const z=-5.873;
  const brace=f.box(0,2.361,z,2.54,.996,.092,p.oak);
  const sill=f.trimOn(brace);
  sill.box(0,2.136,-6.098,4.697,2.032,.104,hue,{shape:'transom',map:'esmalte'});
  sill.box(0,3.263,-6.037,4.826,.195,.241,p.putty);
  sill.box(0,3.395,-6.062,4.872,.073,.236,varnish);
  sill.box(0,2.894,-6.156,4.462,.061,.123,bootTop);
  sill.box(0,2.811,-6.151,4.333,.023,.116,brass);
  sill.box(0,1.764,-6.132,2.493,.037,.117,black);
  const panel=f.at(0,2.421,-6.171,2);
  const plate=panel.sign(0,0,0,2.613,.509,boarding?'ALBORÁN':'CALIMA',p.petrol,p.ivory);
  plate.serif=true;
  const panelTrim=panel.trimOn(plate,'near');
  for(const i of sides){
    panelTrim.box(0,.248*i,.068,2.616,.029,.048,brass);
    panelTrim.box(i*1.3,0,.066,.029,.518,.051,brass);
  }
  for(const side of sides){
    const window=f.at(1.68*side,2.501,-6.113,2);
    window.pole(0,0,0,.472,.119,p.bronzeDark,{rx:Q});
    window.pole(0,0,.071,.368,.087,p.sea,{rx:Q,opaque:true});
    const brasswork=window.trimOn(brace,'near');
    for(let i=0;i<8;i++){
      const a=i*Q*.5;
      brasswork.pole(.207*Math.cos(a),.207*Math.sin(a),.067,.03,.021,p.brass,{rx:Q});
    }
    const stay=f.pole(side*1.914,3.677,-6.029,.059,.713,p.zinc);
    const aft=f.trimOn(stay,'medium');
    aft.box(side*1.32,4.028,-6.029,2.053,.052,.061,p.zinc);
    aft.box(side*1.32,3.738,-6.029,2.053,.017,.029,black);
  }
  const tiller=f.pole(0,1.234,-6.19,.114,1.496,p.zinc);
  const rudder=f.box(0,1.064,-6.511,.112,1.227,.731,p.walnut,{shape:'rudder',map:'roble'});
  const t=f.trimOn(rudder);
  for(const y of [.743,1.322,1.621]){
    t.pole(0,y,-6.19,.147,.093,brass);
    t.box(0,y,-6.409,.141,.073,.505,p.ironBlue);
  }
  f.pole(0,1.748,-6.023,.211,.413,p.lead,{rx:Q});
  f.trimOn(tiller).pole(0,1.814,-6.177,.172,.074,p.bronzeDark);
}

export function plankHull(f:Frame,hue:Paint,boarding:boolean){
  for(const s of sides)for(let i=0;i<3;i++)bodySection(f,s,i,hue,boarding);
  stern(f,hue,boarding);
  const stem=f.box(0,2.482,7.833,.173,1.334,.166,varnish,{shape:'seat'});
  const beak=f.trimOn(stem,'medium');
  beak.box(0,2.592,7.917,.057,1.131,.031,brass);
  for(const y of [2.171,2.336,2.571,2.877]){
    beak.pole(0,y,7.948,.041,.046,black,{rx:Q});
  }
  beak.box(0,3.396,7.761,.286,.319,.342,p.ironBlue,{shape:'seat'});
  beak.pole(0,3.561,7.759,.119,.162,brass);
  beak.pole(0,3.643,7.759,.186,.063,p.ironBlue);
  const spine=f.box(0,1.235,-.482,.196,.793,10.122,larch);
  const bottom=f.trimOn(spine);
  bottom.box(0,1.398,.883,.202,1.49,13.863,p.ironBlue,{shape:'antifoul'});
  for(let i=-2;i<3;i++){
    const w=i===-2?2.796:2.989;
    const web=f.box(0,1.971,-1.207+i*1.897,w,.169,.242,p.oak);
    f.box(0,1.677,-1.207+i*1.897,.153,.587,.123,p.timber);
    f.trimOn(web).box(0,2.342,-1.207+i*1.897,.169,1.513,.133,p.timber);
  }
  const bearing=f.box(0,2.957,-1.174,4.581,.395,9.418,larch,{map:'cubierta'});
  const deck=f.trimOn(bearing);
  deck.box(0,3.129,-1.285,5.114,.062,9.51,p.maple,{shape:'deckStern',map:'cubierta'});
  for(const i of sides)f.at(0,0,0,1).box(-5.586,3.068,1.11*i,4.337,2.178,.191,larch,
    {shape:'wedge',map:'cubierta',rx:i*Q});
  deck.box(0,3.133,5.638,4.829,.067,4.337,p.maple,{shape:'deckBow',map:'cubierta'});
  if(boarding){
    const plank=f.box(2.302,3.083,1.126,.792,.161,1.977,p.walnut,{map:'cubierta'});
    const lip=f.trimOn(plank,'near');
    for(const z of [.257,1.997])lip.box(2.315,3.162,z,.789,.019,.062,p.bronzeDark);
  }
}
