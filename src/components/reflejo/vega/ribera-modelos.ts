import { Yard } from './puebla';

type Point=[number,number,number];
const {sin,cos,PI}=Math;
const tau=2*PI;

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
    f.rod([s*.037,-.031,-.23],[s*.061,-.074,-.709],.012,0x493932,0,.007,4);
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
export function willow(mobile:boolean){
  const f=new Yard();
  f.rod([0,-.153,0],[.263,1.916,.041],.314,0x736047,0,.179,7);
  for(let i=0;i<5;i++){
    const a=i*tau/5,x=cos(a),z=sin(a),h=2.76+f.random()*1.073;
    f.rod([.17,1.411,.038],[1.61*x,h,1.66*z],.164,0x756449,0,.058,6);
    oval(f,[1.403*x,h+.371,1.45*z],1.832,1.418,1.614,i%2?0x687a42:0x7d8e52,mobile?6:9,.043,.15);
    for(let j=0;j<(mobile?6:12);j++){
      const t=a+f.random()-.5,r=2.2+f.random()*.638,u=r*cos(t),v=r*sin(t);
      const low=.68+f.random()*1.47;
      f.quad([u*.76,h+.642,v*.76],[u*.76+.32,h+.638,v*.76+.21],
        [u+.046,low+.196,v+.066],[u,low,v],j%3?0x778944:0x8c995a,2);
    }
  }
  return f.finish();
}
