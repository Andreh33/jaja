import {p, Q, sides, type Frame} from '../city/kit';
import {westHeight} from './terrain';

const {cos,sin,hypot,PI}=Math;
const width=3.56;
const radius=2.46;
type Landing=readonly [x:number,z:number,y:number];

export const paseo:readonly Landing[]=[
  [-155,-97,.12],[-175,-97,6.12],[-195,-117,17.04],[-195,-121.68,19.16]
];

export function lantern(f:Frame,x:number,y:number,z:number,h=2.86){
  const host=f.pole(x,y+h/2,z,.135,h,p.ironBlue);
  const t=f.trimOn(host,'medium').at(x,y,z);
  t.pole(0,.27,0,.323,.55,p.ironBlue,{shape:'turning'});
  t.pole(0,.59,0,.184,.073,p.gold);
  t.pole(0,h-.107,0,.228,.226,p.gold,{shape:'turning'});
  t.pole(0,h+.016,0,.395,.101,p.ironBlue,{shape:'footing'});
  const bulb=f.pole(x,y+h+.265,z,.286,.415,p.light,{shape:'cloche'});
  const lamp=f.trimOn(bulb,'medium').at(x,y+h,z);
  lamp.pole(0,.535,0,.47,.273,p.ironBlue,{shape:'copperDome'});
  lamp.pole(0,.739,0,.118,.218,p.brass,{shape:'finial'});
  for(const a of sides)for(const b of sides)lamp.pole(.11*a,.279,.11*b,.022,.49,p.ironBlue);
}

// Stair treads follow -Z in their own frame. Arches and parapets use +X,
// letting the physics solver see the actual opening under each landing.
function flight(f:Frame,from:Landing,to:Landing,bays:number,count:number){
  const [x0,z0,y0]=from,[x1,z1,y1]=to;
  const length=hypot(x1-x0,z1-z0),ry=Math.atan2(z0-z1,x1-x0);
  const dx=cos(ry),dz=-sin(ry);
  const at=(u:number,v=0)=>[x0+dx*u-dz*v,z0+dz*u+dx*v] as const;
  const run=length-radius-(bays?radius:0);
  const slope=(y1-y0)/run;
  const span=run/Math.max(1,bays);
  const pitch=span/count;
  const rise=pitch*slope;
  const column=.855;
  for(let i=0;i<Math.max(bays,1);i++){
    const start=radius+(bays?span*i:0);
    const y=y0+(start-radius)*slope;
    const floor=y-.376;
    const [xa,za]=at(start);
    if(bays){
      const size=(span-column)/2,depth=width-.418;
      const bottom=Math.min(westHeight(xa,za)-.54,floor-.76);
      if(floor>.25){
        const pier=f.box(xa,(bottom+floor)/2,za,column,floor-bottom,depth+.07,p.sand,{ry,map:'granito'});
        const t=f.trimOn(pier,'medium');
        t.box(xa,floor-.346,za,column+.208,.285,depth+.261,p.cornice,{ry,shape:'moulding'});
        t.box(xa,floor-.555,za,column+.167,.127,depth+.218,p.cobalt,{ry,map:'azulejo'});
      }
      const arch=Math.min(2.27,size*.925);
      for(const s of sides){
        const [x,z]=at(start+span*.5+s*size*.5);
        const angle=ry+(s===1?0:PI);
        const half=f.box(x,floor-arch*.5,z,size+.012,arch,depth,p.cream,{ry:angle,shape:'spandrel'});
        const t=f.trimOn(half,'medium');
        for(const edge of sides){
          t.box(x-dz*edge*depth*.5,floor-arch*.51,z+dx*edge*depth*.5,size+.02,arch,.19,p.limestone,{ry:angle,shape:'voussoir'});
        }
      }
      const [x,z]=at(start+.5*span);
      const lintel=f.box(x,floor+.075,z,span,.19,width-.261,p.dust,{ry});
      const t=f.trimOn(lintel,'medium');
      for(const side of sides){
        const [xx,zz]=at(start+span*.5,side*(width*.5-.122));
        t.box(xx,floor+.05,zz,span,.216,.072,p.brick,{ry,shape:'moulding'});
        t.box(xx,floor-.22,zz,.42,.792,.19,p.chalk,{ry,shape:'keystone'});
      }
    }
    for(let j=0;j<count;j++){
      const u=start+(j+.5)*pitch;
      const [x,z]=at(u);
      const top=y+rise*(j+1);
      const h=bays?top-floor-.15:top-y0+.5;
      const stair=f.box(x,top-h/2,z,width-.226,h,pitch+.001,j%4?p.sand:p.limestone,{ry:ry-Q,tread:rise,map:'losa'});
      const t=f.trimOn(stair,'medium');
      const [xx,zz]=at(u-pitch/2);
      t.box(xx,top-rise*.51,zz,width-.249,rise*.926,.026,j%3?p.teal:p.cobalt,{ry:ry-Q,map:'azulejo'});
      t.box(xx,top-.026,zz,width-.21,.052,.082,p.cornice,{ry:ry-Q,shape:'moulding'});
      if(!(j%3)){
        for(const s of sides){
          const [a,b]=at(u-pitch/2,s*.721);
          t.box(a,top-rise*.521,b,.093,.092,.032,p.brass,{ry:ry-Q,rz:Q/2,detail:'near'});
        }
      }
    }
    const rz=Math.atan(slope),distance=pitch*count;
    for(const s of sides){
      const offset=s*(width*.5-.093);
      const [x,z]=at(start+distance/2,offset);
      const middle=y+slope*distance*.5;
      const wall=f.box(x,middle-.127,z,distance/cos(rz),.602,.318,p.chalk,{ry,rz,roof:true,map:'granito'});
      const t=f.trimOn(wall,'medium');
      t.box(x,middle+.198,z,distance/cos(rz),.062,.353,p.teal,{ry,rz,map:'azulejo'});
      const rail=f.pole(x,middle+1.068,z,.081,distance/cos(rz),p.bronzeDark,{ry,rz:rz-Q});
      const guard=f.trimOn(rail,'medium');
      guard.pole(x,middle+.365,z,.045,distance/cos(rz),p.petrol,{ry,rz:rz-Q});
      const uprights=Math.ceil(distance/.219);
      for(let j=0;j<uprights;j++){
        const d=(j+.5)*distance/uprights;
        const [u,v]=at(start+d,offset);
        const heavy=j%6===0;
        guard.pole(u,y+slope*d+.627,v,heavy?.084:.031,.831,p.petrol);
        if(heavy){
          guard.pole(u,y+slope*d+.943,v,.119,.19,p.gold,{shape:'turning'});
          guard.pole(u,y+slope*d+.36,v,.14,.212,p.ironBlue,{shape:'footing'});
        }
      }
      if(i%2===0&&bays&&s===1)lantern(f,xa-dz*offset,y+.164,za+dx*offset);
    }
  }
}

function landing(f:Frame,[x,z,y]:Landing,index:number){
  const q=f.at(x,0,z);
  const h=index?y-westHeight(x,z)+.39:.267;
  const pier=q.pole(0,y-h*.5,0,index?4.22:7.8,h,p.sand,{shape:'disc',map:'granito'});
  const t=q.trimOn(pier,'medium');
  if(index){
    t.pole(0,y-.605,0,radius*2+.036,.825,p.cream,{shape:'outerRing'});
    t.pole(0,y-1.071,0,4.478,.135,p.cobalt,{shape:'outerRing'});
    t.pole(0,y-1.231,0,4.375,.192,p.cornice,{shape:'outerRing'});
  }
  const cap=q.pole(0,y-.126,0,radius*2,.24,p.limestone,{shape:'disc'});
  const finish=q.trimOn(cap,'medium');
  finish.pole(0,y+.004,0,3.795,.019,p.cobalt,{shape:'outerRing'});
  finish.pole(0,y+.016,0,3.31,.015,p.brass,{shape:'outerRing'});
  if(index){
    const a=index===1?-.477: -1.179;
    lantern(q,2.14*sin(a),y,2.14*cos(a));
    const b=a+PI;
    lantern(q,2.14*sin(b),y,2.14*cos(b));
  }
}

export function approach(f:Frame){
  const [foot,first,second,top]=paseo;
  landing(f,foot,0);
  landing(f,first,1);
  landing(f,second,2);
  flight(f,foot,first,3,10);
  flight(f,first,second,4,14);
  flight(f,second,top,0,10);
  f.box(-195,19.045,-123.61,3.62,.23,3.875,p.limestone,{map:'losa'});
  for(const s of sides)lantern(f,-195+s*1.94,19,-123.71);
}
