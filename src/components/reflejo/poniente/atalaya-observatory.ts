import {p, Q, sides, type Frame, type Paint} from '../city/kit';
import type {Part} from '../city/types';
import {lantern} from './atalaya-paseo';

const {PI,sin,cos}=Math;
const tau=2*PI;
const metal=['steel','#eee8d8'] as const;
const porcelain=['tile','#ece0ca'] as const;
const ink=['steel','#163f45'] as const;
const verdigris=['steel','#377472'] as const;

// Picked up by the shared mechanical clock. Shutters, cradle, optics and
// finder share the same azimuth, with no second animation/update loop.
function instrument(f:Frame){
  const bearing=6.29;
  const drive=(part:Part,group:string)=>{
    part.group='meridian-'+group;
    f.animate(part,0,bearing,0,'y',.135,.91,-.83);
  };
  for(const s of sides){
    drive(f.box(0,bearing+3.312,s*3.911,13.248,6.624,5.438,metal,
      {shape:'meridianShutter',ry:s===1?0:PI,map:'bronce'}),'shell');
  }
  const pier=f.pole(0,1.311,0,2.52,2.632,p.limestone,{shape:'turning'});
  const t=f.trimOn(pier,'medium');
  t.pole(0,.183,0,3.257,.36,p.sand,{shape:'outerRing'});
  t.pole(0,.421,0,2.782,.179,ink,{shape:'outerRing'});
  t.pole(0,2.374,0,2.581,.173,p.gold,{shape:'outerRing'});
  t.pole(0,2.76,0,2.75,.413,p.ironBlue,{shape:'disc'});
  t.pole(0,2.903,0,2.808,.098,p.brass,{shape:'outerRing'});
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    t.box(1.381*sin(a),2.72,1.381*cos(a),.044,i%4?.074:.162,.021,p.brass,{ry:a});
  }
  drive(f.pole(0,3.227,0,2.97,.569,verdigris,{shape:'footing'}),'cradle');
  for(const s of sides){
    drive(f.box(0,4.814,s*1.082,1.22,3.301,.428,ink,{shape:'cornerStone',map:'esmalte'}),'cradle');
    drive(f.pole(0,bearing,s*1.104,1.496,.686,p.gold,{rx:Q,shape:'footing'}),'cradle');
    drive(f.pole(0,bearing,s*1.492,1.017,.118,p.steel,{rx:Q,shape:'disc'}),'axle');
    drive(f.pole(0,bearing,s*1.56,.62,.074,p.brass,{rx:Q,shape:'outerRing'}),'axle');
  }
  const tilt=.735;
  // Cylinders point along local Y, rolled toward the open meridian.
  function tube(group:string,d:number,w:number,h:number,paint:Paint,shape:Part['shape']='disc',lift=0){
    const x=cos(tilt)*d-sin(tilt)*lift,y=bearing+sin(tilt)*d+cos(tilt)*lift;
    drive(f.pole(x,y,0,w,h,paint,{rz:tilt-Q,shape} ),group);
  }
  tube('body',.93,1.32,7.88,p.chalk);
  tube('body',-.61,1.47,1.47,ink);
  tube('body',-2.612,1.518,1.135,p.petrol);
  tube('body',-3.294,1.24,.473,p.gold,'footing');
  tube('body',-3.692,.626,.556,p.steel,'turning');
  tube('collars',-2.048,1.571,.134,p.brass);
  tube('collars',.106,1.61,.156,p.brass);
  tube('collars',-1.312,1.526,.152,p.brass);
  tube('collars',2.57,1.429,.228,p.bronze);
  tube('collars',4.653,1.515,.356,p.brass);
  tube('lens',6.192,1.645,2.88,verdigris);
  tube('lens',6.15,1.746,.17,p.gold);
  tube('lens',7.336,1.796,.19,p.brass);
  tube('lens',8.082,2.172,1.727,metal,'meridianLens');
  tube('finder',1.598,.244,2.482,p.ironBlue,'cylinder',.952);
  tube('finder',2.812,.33,.32,p.brass,'meridianLens',.952);
  for(const d of [.59,2.418]){
    drive(f.pole(d*cos(tilt)-.797*sin(tilt),bearing+d*sin(tilt)+.797*cos(tilt),0,.147,.282,p.gold,{rz:tilt}),'finder');
  }
}

function arcade(f:Frame){
  const radius=6.35;
  const half=PI/12;
  const chord=radius*sin(half),r=radius*cos(half);
  for(let i=0;i<12;i++){
    const a=i*half*2;
    const x=radius*sin(a+half),z=radius*cos(a+half);
    const shaft=f.pole(x,1.701,z,.738,3.458,p.limestone,{shape:'flutedStone'});
    const t=f.trimOn(shaft,'medium').at(x,0,z);
    t.pole(0,.286,0,.957,.608,p.dust,{shape:'footing'});
    t.pole(0,.548,0,.851,.112,p.gold,{shape:'outerRing'});
    t.pole(0,3.173,0,.844,.22,p.gold,{shape:'turning'});
    t.pole(0,3.356,0,1.03,.292,p.cornice,{shape:'footing'});
    t.box(0,3.494,0,.949,.181,.932,p.limestone,{ry:a+half,shape:'moulding'});
    if(i%2===0){
      const lantern=f.pole(x*.924,2.628,z*.924,.282,.471,p.light,{shape:'cloche'});
      const trim=f.trimOn(lantern,'medium').at(x*.924,2.628,z*.924);
      trim.pole(0,.244,0,.367,.2,p.brass,{shape:'footing'});
      trim.pole(0,-.243,0,.32,.176,ink,{shape:'turning'});
      trim.box(0,-.224,0,.108,.089,.54,p.gold,{ry:a+half});
    }
    const size=chord-.305;
    for(const s of sides){
      const angle=a+(s===1?0:PI);
      const u=r*sin(a)+s*.5*size*cos(a),v=r*cos(a)-s*.5*size*sin(a);
      const host=f.box(u,4.317,v,size+.018,1.655,.965,p.chalk,{shape:'spandrel',ry:angle});
      const trim=f.trimOn(host,'medium');
      for(const side of sides){
        trim.box(u+sin(a)*.475*side,4.269,v+cos(a)*.475*side,size+.013,1.662,.214,p.sand,{shape:'voussoir',ry:angle});
        for(let j=1;j<=6;j++){
          const theta=j*Q/7;
          const d=s*size*.926*sin(theta);
          trim.box((r+.587*side)*sin(a)+d*cos(a),3.49+1.339*cos(theta),(r+.587*side)*cos(a)-d*sin(a),
            .067,.204,.039,j%2?p.cobalt:p.brick,{ry:a,rz:-s*theta,detail:'near'});
        }
      }
    }
    const band=f.box(r*sin(a),5.528,r*cos(a),chord*2+.29,.976,1.029,p.sand,{ry:a});
    const trim=f.trimOn(band,'medium');
    for(const side of sides){
      const face=a+(side>0?0:PI);
      trim.box((r+.541*side)*sin(a),5.494,(r+.541*side)*cos(a),chord*2+.12,.496,.121,p.teal,{ry:face,shape:'brickInlay',map:'azulejo'});
      trim.box((r+.551*side)*sin(a),4.971,(r+.551*side)*cos(a),.368,.572,.226,p.chalk,{ry:face,shape:'keystone'});
      trim.box((r+.594*side)*sin(a),5.184,(r+.594*side)*cos(a),chord*2+.187,.083,.101,p.brass,{ry:a});
    }
  }
  const mount=f.pole(0,5.944,0,14.126,.429,p.limestone,{shape:'outerRing',solid:false});
  const t=f.trimOn(mount);
  t.pole(0,6.197,0,13.935,.216,p.ironBlue,{shape:'outerRing'});
  t.pole(0,6.283,0,13.886,.086,p.brass,{shape:'outerRing'});
  t.pole(0,5.793,0,14.123,.067,p.terracotta,{shape:'outerRing'});
  f.sign(0,5.511,6.856,3.448,.565,'LA ATALAYA',ink,p.brass).serif=true;
}

// A perspective puzzle. From the small rose, at the standing eye height,
// the black moon exactly covers the solar disk except for a fiery annulus.
function eclipse(f:Frame){
  const eye=1.578;
  const foot=f.pole(0,.007,0,1.405,.024,p.petrol,{shape:'disc'});
  const t=f.trimOn(foot,'medium');
  t.pole(0,.027,0,1.368,.014,porcelain,{shape:'meridianRose'});
  t.pole(0,.036,0,.213,.008,p.brass,{shape:'disc'});
  f.at(-.049,0,1.054,-1).sign(0,.982,0,2.007,.338,'ALINEA EL ECLIPSE',ink,p.ivory);
  f.pole(-.049,.498,1.054,.102,.976,p.ironBlue);
  for(const [i,d] of [2.67,4.38,6.24,9.21].entries()){
    const top=eye+.019;
    const r=[.23,.113,.193,.143][i]*d;
    const stem=f.pole(d,(top-r)*.5,0,.188,top-r+.013,p.ironBlue);
    const trim=f.trimOn(stem,'medium').at(d,0,0);
    trim.pole(0,.159,0,.564,.34,p.gold,{shape:'footing'});
    trim.pole(0,top-r-.074,0,.268,.203,p.bronze,{shape:'turning'});
    const disc=i===1||i===3;
    const face=f.pole(d,top,0,r*2,.141,i===1?p.shadow:i===3?p.light:p.brass,{shape:disc?'disc':'outerRing',rz:Q,solid:disc});
    const rim=f.trimOn(face,'medium').at(d,top,0);
    if(i===1)rim.pole(-.078,0,0,2*r,.034,ink,{shape:'outerRing',rz:Q});
    if(i!==3)continue;
    rim.pole(.066,0,0,2*r+.1,.112,p.brass,{shape:'outerRing',rz:Q});
    for(let j=0;j<48;j++){
      const a=j*tau/48;
      const len=j%2?.164:.318;
      rim.pole(.083,(r+len/2)*cos(a),(r+len/2)*sin(a),.078,len,p.brass,{shape:'cone',rx:a});
    }
  }
}

export function observatory(f:Frame){
  const floor=f.pole(0,-.237,0,26.326,.474,p.limestone,{shape:'disc',map:'plaza'});
  const t=f.trimOn(floor);
  t.pole(0,.012,0,25.92,.025,p.cornice,{shape:'outerRing'});
  t.pole(0,.027,0,25.438,.019,p.terracotta,{shape:'scallop'});
  t.pole(0,.009,0,15.123,.017,p.teal,{shape:'outerRing'});
  t.pole(0,.029,0,15.006,.028,p.cobalt,{shape:'scallop'});
  t.pole(0,.026,0,11.114,.033,porcelain,{shape:'meridianRose'});
  arcade(f);
  instrument(f);
  eclipse(f.at(-5.143,0,-9.288));
  for(const a of [-1.23,.747,1.528,2.26,-2.131,-.578]){
    lantern(f,12.436*sin(a),0,12.436*cos(a),2.46);
  }
}
