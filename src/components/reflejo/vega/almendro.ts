import type { Part } from '../city';
import type { Yard } from './puebla';
import { fresnoSolids } from './fresno-plano';
import { barrierBase } from './barriers';
import { claim, type Slice } from './masking';

type V = [number,number,number];
const { sin, cos, PI, atan2, hypot } = Math;
const tau=2*PI;
const ox=3209.57,oz=836.57,soil=6,metal=3,reflect=4;
const red=0xb73b35,white=0xf3ebdf,iron=0x5f6060,black=0x323234;
const bays=48;
const point=(i:number):[number,number] => [32.08*sin(i*tau/bays),-41.81*cos(i*tau/bays)];
const open=(i:number)=>i===12||i===36;
const trees=Array.from({length:20},(_,i)=>tau*(i+.5)/20);
const seats=[.083,.911,2.01,2.962,3.951,5.9];
const lights=[.245,1.016,1.93,2.721,3.526,4.267,5.146,5.966];
const signX=-6.66,signZ=-41.94;

export function almendroSolids():Part[]{
  const parts:Part[]=[];
  function wall(x:number,z:number,w:number,h:number,d:number,a=0){
    parts.push({x:ox+x,z:oz+z,w,h,d,y:h*.5,ry:-a,fixed:true,surface:'stone',color:'#e4ddce'});
  }
  for(let i=0;i<bays;i++){
    const [x,z]=point(i),[u,v]=point(i+1);
    if(open(i))continue;
    wall((x+u)*.5,(z+v)*.5,hypot(u-x,v-z)+.19,2.23,.38,atan2(v-z,u-x));
    parts[parts.length-1].breakaway=barrierBase.almendro+i;
  }
  for(const a of seats){
    wall(23.8*sin(a),-31.4*cos(a),1.96,1.13,.63,a);
    wall(23.8*sin(a)+1.58*cos(a),-31.4*cos(a)+1.58*sin(a),.44,1.18,.44,a);
  }
  for(const a of lights)wall(28.5*sin(a),-37.1*cos(a),.146,4.33,.146);
  wall(signX,signZ,.112,2.73,.112);
  for(const a of trees)parts.push({
    x:ox+26.312*cos(a),z:oz+34.157*sin(a),w:.367,d:.367,h:2.41,y:1.501,
    shape:'cylinder',surface:'wood',color:'#847461',fixed:true,
  });
  parts.push(...fresnoSolids());
  return parts;
}

function fence(f:Yard,mobile:boolean,slices:Slice[]){
  for(let i=0;i<bays;i++){
    const first=f.ids.length;
    const [x,z]=point(i),[u,v]=point(i+1);
    f.place(x,z,atan2(v-z,u-x));
    f.box(0,1.332,0,.402,2.077,.393,white);
    f.box(0,2.364,0,.479,.073,.464,0xb7a692);
    f.box(0,2.419,0,.424,.054,.412,white);
    if(!mobile){
      for(const s of [-1,1])for(let j=1;j<=7;j++)
        f.panel(0,.587+.229*j,s*.197,.4,.008,0xbbaa9c);
    }
    if(open(i))continue;
    const w=f.face(x,z,u,v);
    f.box(0,.631,0,w,.669,.294,white);
    f.box(0,.369,0,w,.14,.322,0x806d63);
    f.box(0,.978,0,w,.072,.337,0x786052);
    for(const y of [1.062,2.166])f.box(0,y,0,w,.039,.037,red,metal);
    for(const a of [-w*.5+.206,-.036,.036,w*.5-.206])
      f.box(a,1.604,0,.039,1.161,.04,red,metal);
    // Fine welded panels, open through to the paths from either side.
    const n=Math.ceil((w-.44)/(mobile?.132:.079));
    for(let j=1;j<n;j++)
      f.panel((j/n-.5)*(w-.44),1.617,0,mobile?.012:.009,1.074,0x703e37,metal);
    for(let j=1;j<6;j++)f.panel(0,1.043+.185*j,.005,w-.412,.009,0x713b33,metal);
    // Overlapping steel hoops in the narrow bed outside the perimeter.
    const loops=Math.round(w/.439),steps=mobile?5:8;
    const at=(x:number,j:number,r:number):V=>
      [x+cos(j*PI/steps)*(.309+r),.561+sin(j*PI/steps)*(.295+r),-.695];
    for(let k=0;k<loops;k++){
      const a=w*((k+.5)/loops-.5);
      for(const s of [-1,1])f.panel(a+s*.317,.432,-.695,.017,.278,iron,metal);
      for(let j=0;j<steps;j++)f.quad(at(a,j,0),at(a,j,.017),at(a,j+1,.017),at(a,j+1,0),iron,metal);
    }
    claim(slices,barrierBase.almendro+i,first,f.ids.length);
  }
  f.place();
}

function turnSign(f:Yard){
  f.place(signX,signZ,PI-.193);
  f.rod([0,.297,0],[0,2.734,0],.042,iron,metal,.037,8);
  f.rod([0,2.639,.028],[0,2.639,.081],.332,white,metal,.332,28);
  f.rod([0,2.639,.082],[0,2.639,.088],.312,0x245198,reflect,.312,28);
  const p=(a:number,r:number):V=>[cos(a)*r,2.639+sin(a)*r,.091];
  for(let i=0;i<3;i++){
    const a=PI*.5+tau*i/3;
    for(let j=0;j<7;j++){
      const u=a+.195*j,v=u+.196;
      f.quad(p(u,.155),p(u,.196),p(v,.196),p(v,.155),white,reflect);
    }
    const b=a+1.359;
    f.quad(p(b,.105),p(b,.252),p(b+.472,.178),p(b+.472,.177),white,reflect);
  }
  f.place();
}

function seat(f:Yard,a:number){
  f.place(23.8*sin(a),-31.4*cos(a),a);
  for(const x of [-.753,.753]){
    for(const s of [-1,1]){
      f.rod([x,.312,s*.256],[x,.739,s*.141],.033,black,metal);
      f.rod([x,.659,s*.16],[x,.659,0],.032,black,metal);
    }
    f.rod([x,.716,-.165],[x,1.201,-.286],.031,black,metal);
    f.rod([x,.691,.184],[x,.921,.161],.021,black,metal);
    f.rod([x,.921,.161],[x,.926,-.212],.021,black,metal);
  }
  for(let j=0;j<4;j++)f.box(0,.746,j*.112-.145,1.879,.052,.098,red);
  for(let j=0;j<3;j++)f.box(0,.92+.111*j,-.179-.026*j,1.879,.097,.046,red);
  f.rod([1.58,.309,0],[1.58,1.173,0],.052,iron,metal);
  f.rod([1.58,.524,.071],[1.58,1.099,.071],.151,red,metal,.21,12);
  f.rod([1.58,1.091,.071],[1.58,1.136,.071],.219,black,metal,.219,12);
  f.ring(1.58,1.139,.071,.221,.038,red,metal,12);
  f.place();
}

function pollard(f:Yard,h:number,mobile:boolean){
  const tone=f.random()>.5?0x947b60:0x83715a;
  const x=.23*f.random()-.114,z=.13*f.random()-.065;
  f.rod([0,.27,0],[x,1.345,z],.179,tone,0,.126,7);
  f.rod([x,1.333,z],[0,h,0],.128,tone,0,.163,7);
  f.ring(0,.309,0,.686,.68,0x967650,soil,9);
  for(let j=0;j<5;j++){
    const a=j*1.257+f.random()*.684,u=sin(a),v=cos(a),end=.976+.792*f.random();
    const p:V=[u*.613,h+.239*f.random(),v*.613];
    const q:V=[u*end,h+.182+.399*f.random(),v*end];
    f.rod([0,h-.19,0],p,.107,tone,0,.082,5);
    f.rod(p,q,.084,tone,0,.046,5);
    f.rod(q,[q[0]+u*.079,q[1]+.163,q[2]+v*.101],.052,tone,0,.038,5);
    f.rod(p,[p[0]+v*.243,h+.409,p[2]-u*.287],.041,tone,0,.033,5);
    if(!mobile){
      f.rod(q,[q[0]+v*.181,q[1]+.054,q[2]-u*.127],.038,tone,0,.031,4);
      f.rod([u*.309,.307,v*.309],[0,.681,0],.063,0x796248,0,.102,5);
    }
  }
}

export function almendro(f:Yard,mobile:boolean,slices:Slice[]=[]){
  fence(f,mobile,slices);
  turnSign(f);
  for(const a of seats)seat(f,a);
  for(const a of lights){
    const x=28.5*sin(a),z=-37.1*cos(a);
    f.rod([x,.304,z],[x,4.316,z],.078,iron,metal,.039,7);
    f.rod([x,4.218,z],[x,4.494,z],.067,0xf5ebca,reflect,.228,10);
    f.rod([x,4.481,z],[x,4.54,z],.294,0x454947,metal,.174,12);
  }
  for(const a of trees){
    f.place(26.312*cos(a),34.157*sin(a),f.random()*tau);
    pollard(f,2.374+.572*f.random(),mobile);
  }
  f.place();
  // Packed earth and a narrow, raised concrete edge around the inner walk.
  const path=(a:number,d:number,h:number):V=>[cos(a)*(22.92+d),h,sin(a)*(30.17+d)];
  for(let j=0;j<112;j++){
    const a=tau*j/112,b=tau*(j+1)/112;
    const band=(d:number,h:number,k:number,l:number,c:number,t=0)=>
      f.quad(path(a,d,h),path(b,d,h),path(b,k,l),path(a,k,l),c,t);
    band(-2.436,.306,.02,.306,0xd5b892,soil);
    band(0,.307,.083,.392,0x9a8673);
    band(.083,.392,.232,.392,0xd4c4ae);
    band(.232,.392,.254,.293,0x8e7866);
  }
}
