import { Yard } from './puebla';
import * as T from 'three';

type Point=[number,number,number];
const {sin,cos,PI}=Math;
const tau=2*PI;

// Pale peeling bark and wind-shaped crowns. The sprays share the existing
// leaf atlas; their anchors and normals are local to the individual bough.
export function eucalyptus(mobile:boolean){
  const f=new Yard();
  const leafPositions:number[]=[],normals:number[]=[],colors:number[]=[],uv:number[]=[],indices:number[]=[];
  let base:Point=[0,-.16,0],radius=.323;
  for(let i=0;i<5;i++){
    const a=2.4*i;
    const next:Point=[.14+.16*cos(a),2.42+i*1.87,.14*sin(a)+i*.094];
    const end=.248-.042*i;
    f.rod(base,next,radius,[0x665848,0x93806a,0xac9f87,0xafa993,0x988b78][i],0,end,mobile?5:7);
    if(i>0){
      const height=base[1]+2.04-.74*f.random();
      const reach=1.44+.51*f.random();
      const stem:Point=[base[0]+reach*cos(a),height,base[2]+reach*sin(a)];
      f.rod(base,stem,end*.51,0x988973,0,.049,5);
      const n=mobile?32:47;
      for(let j=0;j<n;j++){
        // A radial spray with rolled leaf planes. No horizontal strip
        // crosses a whole bough or hangs below a passing paddler's head.
        const angle=2.399*j+a,h=2*(j+f.random())/n-1;
        const r=Math.sqrt(1-h*h),dx=r*cos(angle),dz=r*sin(angle);
        const spread=.46+.64*f.random();
        const x=stem[0]+dx*spread,y=height+.75+spread*h,z=stem[2]+dz*spread;
        const roll=2.14*(f.random()-.5);
        const w=.47+.61*f.random(),d=1.21+.84*f.random();
        const u=w*(-sin(angle)*cos(roll)-cos(angle)*h*sin(roll));
        const v=w*(cos(angle)*cos(roll)-sin(angle)*h*sin(roll));
        const lift=w*r*sin(roll);
        const tipY=y+d*h+.17-.39*f.random();
        const light=.63+.28*h+.27*f.random();
        const k=leafPositions.length/3;
        const tipX=x+dx*d,tipZ=z+dz*d;
        leafPositions.push(x-u,y-lift,z-v,x+u,y+lift,z+v,tipX+u,tipY+lift,tipZ+v,tipX-u,tipY-lift,tipZ-v);
        for(let l=0;l<4;l++){
          normals.push(dx,h+.36,dz);
          const s=light*(l<2?.78:1);
          colors.push(.72*s,.92*s,.75*s);
        }
        uv.push(.006,.506,.494,.506,.494,.994,.006,.994);
        indices.push(k,k+1,k+2,k,k+2,k+3);
      }
    }
    radius=end;
    base=next;
  }
  for(let i=0;i<6;i++){
    const x=cos(i*2.4),z=sin(i*2.4);
    f.rod([.64*x,-.08,.64*z],[.12*x,.34+.43*f.random(),.12*z],.092,0x67533d,0,.046,4);
  }
  const leaves=new T.BufferGeometry();
  leaves.setIndex(indices);
  leaves.setAttribute('position',new T.Float32BufferAttribute(leafPositions,3));
  leaves.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  leaves.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  leaves.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return {leaves,bark:f.finish()};
}

export function aquaticPlants(mobile:boolean){
  const f=new Yard();
  for(let j=0;j<(mobile?7:13);j++){
    const a=j*2.4,x=.86*cos(a)*f.random(),z=.77*sin(a)*f.random();
    const h=.01+.018*f.random(),w=.091+.128*f.random();
    const point=(t:number):Point=>[x+w*cos(t),h+.011*sin(2*t),z+w*.81*sin(t)];
    for(let i=0;i<3;i++){
      const b=a+i*1.93;
      f.quad([x,h-.009,z],point(b+1.93),point(b+.96),point(b),j%3===0?0x849b48:0x56753e,3);
    }
    if(!j)for(let i=0;i<5;i++){
      const b=i*tau/5;
      f.quad([x,h,z],[x+.038*cos(b-.61),h+.031,z+.038*sin(b-.61)],
        [x+.068*cos(b),h+.065,z+.068*sin(b)],[x+.038*cos(b+.61),h+.031,z+.038*sin(b+.61)],0xffe9aa,3);
    }
  }
  return f.finish();
}

// Contour rings follow a rounded section. A leaning axis and narrowing nose
// give different profiles to hulls, birds, garments and the ends of branches.
function oval(f:Yard, p:Point, w:number,h:number,d:number,tint:number, n=8, tilt=0,rough=0) {
  function at(i:number,j:number):Point{
    const a=i*tau/n, b=j*PI/4, k=(.035+.965*sin(b))*(1+rough*sin(4*a+1.6*j));
    const z=d*k*sin(a);
    return [p[0]+w*k*cos(a),p[1]-h*cos(b)+tilt*z,p[2]+z];
  }
  for(let i=0;i<n;i++)for(let j=0;j<4;j++)
    f.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),tint,0,.71+.094*j);
}

export function skiff(mobile:boolean){
  const f=new Yard(), teal=0x406459, cream=0xe6dcb9, chestnut=0x945e38;
  const n=mobile?8:13;
  // Waterline, strakes, rubbing rail and a continuous inner well.
  for(const s of [-1,1]){
    const section=(i:number,j:number):Point=>{
      const t=i/n;
      const r=.747*(.81+.22*sin(t*PI)-.788*t**4);
      const keel=.106*t*t+.168*t**7;
      return [s*r*[.56,.923,1,1.008,.925,.734][j],[-.117,.169,.336,.388,.369,.111][j]+keel,3.911*t-1.855];
    };
    for(let i=0;i<n;i++)for(let j=0;j<5;j++){
      const a=section(i,j),b=section(i+1,j),c=section(i+1,j+1),d=section(i,j+1);
      const col=[0x243b36,teal,cream,chestnut,0x839187][j];
      if(s>0)f.quad(a,b,c,d,col);
      else f.quad(a,d,c,b,col);
    }
    if(s>0)for(const z of [-1.23,.12,.941])f.box(0,.334,z,1.15,.059,.289,0x95764e);
    f.rod([s*.552,.399,-1.482],[s*.701,.444,.723],.031,0xbd9861);
    f.rod([s*.699,.443,.703],[s*.718,.481,1.151],.033,0xb08a54,0,.066);
  }
  f.box(0,.093,-.082,.989,.062,3.17,0x696b58);
  f.box(0,.192,-1.848,1.081,.31,.053,teal);
  f.box(0,.414,-1.898,.323,.344,.33,0x2d3536);
  f.box(0,.577,-1.898,.331,.056,.335,0xd7d3bf);
  f.box(-.292,.253,-.612,.433,.284,.347,0x8eaa9b);
  f.box(-.292,.395,-.612,.453,.031,.363,cream);
  for(let j=0;j<3;j++)f.ring(.243,.378,-1.176,.127+.032*j,.011,0xd5b586,0,10);
  // A seated angler, knees forward, both hands meeting the cork grip.
  const skin=0xa66443, shirt=0x425760, life=0xcc6834, jeans=0x374551;
  oval(f,[0,.716,.144],.219,.328,.171,shirt,9,.16);
  oval(f,[0,.785,.16],.236,.25,.188,life,9,.21);
  f.rod([0,.71,.163],[0,.767,.163],.213,0x423e36,0,.22,10);
  for(const s of [-1,1]){
    const x=s*.127;
    f.rod([x,.451,.114],[x,.516,.571],.103,jeans,0,.099,7);
    f.rod([x,.516,.571],[x,.199,.562],.098,jeans,0,.063);
    oval(f,[x,.178,.641],.071,.068,.143,0x332f29,6);
    f.rod([s*.186,.914,.186],[s*.262,.681,.336],.092,shirt,0,.058,7);
    f.rod([s*.262,.681,.336],[s*.054,.805,.579+s*.058],.059,skin,0,.039);
    oval(f,[s*.039,.806,.578+s*.058],.048,.053,.064,skin,6);
    f.rod([s*.135,.88,.304],[s*.127,.959,.267],.042,cream);
  }
  f.rod([0,.953,.201],[0,1.104,.219],.073,skin);
  oval(f,[0,1.157,.217],.11,.139,.118,skin,9);
  oval(f,[0,1.142,.326],.024,.029,.03,skin,6);
  f.box(0,1.169,.331,.176,.041,.016,0x292a27);
  f.rod([0,1.223,.219],[0,1.248,.219],.189,0xbfa16a,0,.184,14);
  f.rod([0,1.245,.219],[0,1.334,.219],.127,0xd3b982,0,.108,12);
  f.rod([0,1.248,.219],[0,1.272,.219],.131,teal,0,.124,12);
  f.rod([-.019,.752,.434],[.11,.932,.951],.022,chestnut);
  f.rod([.11,.932,.951],[.705,1.677,2.967],.018,0x262a24,0,.01,5);
  f.rod([.705,1.677,2.967],[1.21,1.984,4.36],.011,0x3e4641,0,.006,5);
  if(!mobile)f.rod([1.21,1.984,4.36],[1.43,.017,4.934],.003,0xa7beb8,0,.002,3);
  f.rod([1.43,.008,4.934],[1.43,.072,4.934],.029,0xd4502f,0,.019);
  return f.finish();
}

export function duck(){
  const f=new Yard();
  oval(f,[0,.081,0],.133,.116,.289,0x93806a,8,-.078);
  oval(f,[0,.146,.179],.114,.119,.14,0x654130,7);
  f.rod([0,.129,.215],[0,.274,.251],.067,0x26554a,0,.072,7);
  f.rod([0,.189,.23],[0,.208,.235],.074,0xe5e5d7);
  oval(f,[0,.289,.246],.088,.083,.113,0x1d5346,8);
  oval(f,[0,.274,.374],.054,.022,.077,0xe9aa3c,6);
  for(const s of [-1,1]){
    oval(f,[s*.095,.127,-.043],.05,.069,.203,0x65594f,6,-.029);
    f.rod([s*.131,.155,-.084],[s*.138,.138,.048],.015,0x325473);
    f.rod([s*.079,.308,.28],[s*.087,.308,.28],.014,0x211c13);
    f.quad([s*.121,.014,.017],[s*.136,.014,.017],[s*.367,.012,-.768],[s*.348,.012,-.729],0x769692);
  }
  return f.finish();
}

export function heron(){
  const f=new Yard(), ash=0xb3b4ad;
  oval(f,[0,0,0],.091,.108,.362,0x929996,7);
  f.rod([0,.023,.24],[0,.172,.181],.064,ash,0,.041);
  f.rod([0,.172,.181],[0,.194,.408],.041,ash,0,.038);
  oval(f,[0,.193,.422],.051,.049,.107,0xe2dbca,6);
  f.rod([0,.174,.486],[0,.136,.677],.019,0xde9d4b,0,.002);
  for(const s of [-1,1]){
    f.rod([s*.037,-.031,-.23],[s*.061,-.074,-.709],.012,0x493932,4,.007,4);
    for(let j=0;j<10;j++){
      const x=j*.084,r=.212+.11*sin(j*.47);
      f.quad([s*x,.051,.151],[s*(x+.097),.051,.15],[s*(x+.18),.013,-r],
        [s*(x+.03),.013,-r-.017],j<6?ash:0x434a4c,1);
    }
  }
  return f.finish();
}

export function clump(mobile:boolean){
  const f=new Yard();
  for(let j=0;j<(mobile?18:32);j++){
    const a=f.random()*tau,x=.472*cos(a)*f.random(),z=.462*sin(a)*f.random(),h=.42+f.random()*.77;
    const dx=.039*sin(a),dz=-.039*cos(a),tone=[0x64723a,0x8c9646,0xb2a953][j%3];
    f.quad([x-dx,-.026,z-dz],[x+dx,-.026,z+dz],[x*1.63+.007,h,z*1.53],[x*1.63,h,z*1.53+.007],tone,2);
    if(j%8===0){
      f.rod([x,.01,z],[x+.07,1.17,z],.011,0xa9a255,2,.007,3);
      f.rod([x+.068,.939,z],[x+.084,1.147,z],.034,0x71442b,2,.027,5);
    }
  }
  return f.finish();
}
// Distant sprays use the same foliage atlas as the near bank. Six crossed
// planes per clump keep the silhouettes broken even when seen from a canoe.
export function distantGrove(){
  const f=new Yard(),uv:number[]=[];
  function tuft(x:number,y:number,z:number,r:number,h:number,tint:number){
    const phase=f.random()*tau;
    const colour=f.ink.setHex(tint);
    for(let i=0;i<6;i++){
      const a=phase+2.4*i,u=cos(a),v=sin(a),tilt=.72*f.random()-.36;
      const w=r*(.78+.28*f.random()),high=h*(.77+.22*f.random());
      const start=f.pos.length/3,offset=.36*r+.22*r*f.random();
      for(const [side,top] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const l=top*high,across=side*w,depth=offset+l*tilt;
        f.pos.push(x+across*u-depth*v,y+l-tilt*across*.47,z+across*v+depth*u);
        f.normal.push(-v,.38+.44*top,u);
        const light=1.15+.28*top+.19*f.random();
        f.tone.push(colour.r*light,colour.g*light,colour.b*light);
        f.material.push(0);
        uv.push(.25+side*.244,.75+top*.244);
      }
      f.ids.push(start,start+1,start+2,start,start+2,start+3);
    }
  }
  tuft(.39,7.77,.17,3.62,4.07,0x305534);
  tuft(1.13,11.38,.33,2.38,2.74,0x507942);
  tuft(-1.39,10.17,-1.62,2.67,2.51,0x426b37);
  tuft(2.42,8.88,-1.81,2.33,2.46,0x346137);
  tuft(.34,8.93,2.18,2.46,2.88,0x426d3f);
  tuft(2.16,6.45,.64,2.41,2.12,0x285635);
  tuft(-2.39,5.44,.78,3.08,3.94,0x345d32);
  tuft(-3.89,6.49,-.93,2.43,2.34,0x487039);
  tuft(-3.22,2.87,2.41,3.54,3.88,0x4d6536);
  const tree=f.finish();
  tree.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return tree;
}
