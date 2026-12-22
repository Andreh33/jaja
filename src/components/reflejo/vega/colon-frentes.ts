import type { Yard } from './puebla';
import type { Lettering } from './colon-rotulos';
import { fuel, islands, line, monolith, patios, railings, schoolFence, type Pose } from './colon-plano';
import { brick, lens, timber, zinc, type Spray } from './avenidas-acabados';
import { paintBar } from '../road-wear';

const {sin,PI}=Math;
const ivory=0xf6efde,dark=0x252a30,iron=0x373f43,silver=0x9ea3a0,red=0xc52c24;
type Point=[number,number,number];

function dispenser(f:Yard,p:Pose,mobile:boolean){
  f.place(p.x,p.z,p.a);
  f.box(0,.176,0,.91,.192,2.733,0xb7b0a2);
  f.box(0,.287,0,.84,.061,2.721,0xcec4af);
  f.box(0,2.477,-.801,.447,4.379,.374,0x55595a,zinc);
  f.box(0,.812,.233,.586,1.057,.859,silver,zinc);
  f.box(0,1.496,.233,.641,.752,.855,ivory);
  f.box(0,1.877,.233,.698,.132,.942,red);
  for(const s of [-1,1]){
    f.box(s*.322,1.544,.249,.025,.411,.663,dark);
    f.box(s*.341,1.626,.249,.018,.137,.455,0xc0e1cd);
    f.box(s*.344,1.42,.221,.016,.099,.206,iron);
    f.box(s*.301,.714,.252,.023,.541,.707,0xfd8b24);
    f.rod([s*.31,.302,1.149],[s*.31,.879,1.149],.041,iron,zinc,.041,6);
    for(let i=0;i<2;i++){
      const z=.015+i*.5;
      const at=(t:number):Point=>[s*(.321+.123*sin(t*PI)),1.089+.162*t-.637*sin(t*PI),z+.23*t];
      const n=mobile?4:8;
      for(let j=0;j<n;j++)f.rod(at(j/n),at((j+1)/n),.019,dark,0,.019,4);
      f.rod(at(1),[s*.344,1.406,z+.205],.033,i?0x4c8242:0x171b1b,0,.046,5);
    }
  }
}

export function station(f:Yard,label:Lettering,mobile:boolean){
  f.place(fuel.x,fuel.z,fuel.a);
  for(let i=0;i<9;i++){
    const z=(i-4)*3.206;
    f.quad([-4.982,.121,z-1.603],[-4.982,.121,z+1.603],[4.074,.121,z+1.603],[4.074,.121,z-1.603],
      i%3===0?0xa9a397:0xaaa79f);
  }
  for(const side of [-1,1]){
    for(let j=0;j<5;j++)paintBar(f,-3.498,.132,side*12.254+(j-2)*.692,2.512,.368,ivory);
    for(let j=0;j<4;j++)paintBar(f,side*1.381,.132,(j-1.5)*6.12,.081,4.644,ivory);
  }
  // Slim aluminium blades, recessed light wells and slightly raised ribs.
  f.box(0,4.817,0,8.086,.452,23.486,dark,zinc);
  f.box(0,5.057,0,7.828,.088,23.093,0x999995,zinc);
  f.box(0,4.601,0,7.898,.057,23.262,0xddd8c9);
  f.box(0,4.577,0,8.141,.089,23.526,red);
  f.box(0,4.523,0,7.849,.026,23.26,ivory);
  for(let i=-6;i<=6;i++){
    f.box(0,4.497,i*1.823,7.84,.041,.088,silver,zinc);
    if(i%2!==0)for(const d of [-2.782,2.782])f.box(d,4.461,i*1.823,.764,.04,.32,ivory,lens);
  }
  for(const p of islands)dispenser(f,p,mobile);
  for(const s of [-1,1]){
    f.place(fuel.x,fuel.z,fuel.a+(s===1?0:PI));
    label(0,0,4.816,11.754,2.362,.397);
    f.place(fuel.x,fuel.z,fuel.a+s*PI/2);
    label(0,7.913,4.82,4.055,2.463,.398);
    label(0,-7.913,4.82,4.055,2.463,.398);
  }
  f.place(monolith.x,monolith.z,monolith.a+PI/2);
  f.box(0,3.257,0,1.46,6.374,.575,dark,zinc);
  f.box(0,.249,0,1.599,.343,.71,0x8e8d85);
  for(const s of [-1,1]){
    f.place(monolith.x,monolith.z,monolith.a+s*PI/2);
    label(7,0,5.752,.303,1.397,1.126);
    f.box(0,4.969,.299,1.438,.069,.023,red);
    for(let j=0;j<4;j++){
      f.panel(0,4.612-j*.612,.304,1.258,.47,0x343e43);
      f.panel(-.468,4.612-j*.612,.311,.191,.43,[0xebba42,0x71a44a,0xc54434,0x939fa1][j]);
      // Blank price displays have a perforated face.
      if(!mobile)for(let k=0;k<5;k++)f.panel(.11,4.757-j*.612-k*.068,.312,.794,.013,0x151b1e);
    }
  }
}

function shop(f:Yard,label:Lettering,index:number,a:number,b:number,x:number,z:number){
  const w=f.face(x,z,a,b),color=[0,0xbf3023,0x242327,0x154486][index];
  f.box(0,1.578,.069,w-.11,3.007,.142,index===2?0xd4c4a0:0xc2bbb1);
  const bays=Math.max(2,Math.floor(w/2.5)),pitch=(w-.45)/bays;
  for(let j=0;j<bays;j++){
    const u=pitch*(j+.5-bays*.5);
    f.box(u,1.354,.162,pitch-.077,2.342,.057,dark);
    f.panel(u,1.383,.201,pitch-.142,2.201,0x375058,zinc);
    f.box(u,1.371,.219,.039,2.195,.044,iron,zinc);
    f.box(u,.521,.226,pitch-.11,.037,.031,silver,zinc);
    f.box(u,2.157,.224,pitch-.11,.034,.031,color);
    if(j===0)f.box(u+.109,1.117,.274,.026,.55,.033,silver,zinc);
    const reach=1.338;
    f.quad([u-pitch*.496,2.981,.176],[u+pitch*.496,2.981,.176],
      [u+pitch*.496,2.506,reach],[u-pitch*.496,2.506,reach],color);
    f.box(u,2.414,reach,pitch-.017,.212,.031,color);
    for(const s of [-1,1])f.rod([u+s*pitch*.464,2.131,.186],[u+s*pitch*.464,2.46,reach],.018,silver,zinc,.019,5);
  }
  f.box(0,3.29,.156,w-.141,.674,.245,color);
  label(index,0,3.29,.291,Math.min(w-.311,4.758),.584);
  f.box(0,3.654,.201,w-.104,.044,.379,ivory);
}
export function frontage(f:Yard,label:Lettering,mobile:boolean){
  // West-facing segments of shells 7043, 5941 and 5998. The active
  // threshold of 7043 faces the side street and stays clear of the awning.
  shop(f,label,1,3170.58,-36.79,3171.56,-40.92);
  shop(f,label,2,3151.32,39.54,3153.89,22.5);
  shop(f,label,3,3148.69,53.31,3151.32,39.54);
  for(const p of patios){
    f.place(p.x,p.z,p.a);
    f.rod([0,.099,0],[0,.829,0],.053,iron,zinc,.044,6);
    f.rod([0,.123,0],[0,.146,0],.272,dark,zinc,.261,8);
    f.rod([0,.82,0],[0,.871,0],.426,ivory,0,.419,mobile?9:15);
    for(const s of [-1,1]){
      const x=.672*s;
      f.box(x,.542,0,.411,.051,.435,0x8a5939,timber);
      for(const r of [-1,1]){
        f.rod([x-.199,.083,r*.174],[x-.157,.529,r*.174],.023,iron,zinc,.018,4);
        f.rod([x+.199,.083,r*.174],[x+.157,.529,r*.174],.023,iron,zinc,.018,4);
      }
      f.box(x+.209*s,.749,0,.041,.381,.438,0xaf7953,timber);
    }
  }
}

export function school(f:Yard,label:Lettering,heads:Spray[],mobile:boolean){
  const clay=0xc36a40,cap=0xe7a26e,mesh=0x232522;
  for(const [index,[l,r]] of schoolFence.entries()){
    const w=f.face(l.x,l.z,r.x,r.z);
    // Each bay is a complete short unit, including its coping. This avoids
    // long quads crossing a change of grade at a different height to the piers.
    const bays=(start:number,end:number)=>{
      const n=Math.max(1,Math.round((end-start)/2.74)),pitch=(end-start)/n;
      const width=Math.min(2.023,pitch-.368),jamb=(pitch-width)/2;
      for(let j=0;j<n;j++){
        const x=start+(j+.5)*pitch-w/2;
        f.box(x,.314,0,pitch,.522,.247,clay,brick);
        f.box(x,.593,0,pitch,.049,.272,cap);
        for(const s of [-1,1]){
          f.box(x+s*(pitch-jamb)*.5,1.295,0,jamb,1.36,.247,clay,brick);
          f.box(x+s*(width-.04)*.5,1.294,.014,.042,1.36,.052,mesh,zinc);
        }
        f.box(x,2.048,0,pitch,.154,.247,clay,brick);
        f.box(x,2.155,0,pitch,.062,.293,cap);
        const wires=Math.ceil(width/(mobile?.156:.101));
        for(let i=1;i<wires;i++)
          f.box(x+width*(i/wires-.5),1.299,.014,.014,1.362,.016,mesh,zinc);
        for(let i=0;i<=6;i++)
          f.box(x,.636+i*.219,.029,width,i%6?.014:.036,.018,mesh,zinc);
        if(index>1){
          const [u,y,v]=f.point(x,1.71,-1.61);
          heads.push([u,y,v,2.45,2.9,2.287,x,0x849f62]);
        }
      }
    };
    if(index!==0){bays(0,w);continue;}
    // A closed double-leaf service gate with an eyeleted canvas banner.
    const a=2.76,b=7.06,center=(a+b-w)*.5;
    bays(0,a);bays(b,w);
    for(const s of [-1,1]){
      const x=center+s*(b-a)*.25;
      for(const h of [.189,1.049,2.065])f.box(x,h,0,2.14,.063,.071,mesh,zinc);
      for(const k of [-1,1])f.box(x+k*1.034,1.104,0,.061,1.974,.072,mesh,zinc);
      for(let k=-7;k<=7;k++)f.box(x+k*.129,1.104,0,.028,1.907,.038,mesh,zinc);
    }
    f.box(center,1.217,.063,3.998,.912,.029,ivory);
    label(4,center,1.221,.084,3.819,.651);
    for(const h of [.81,1.623])for(let i=-4;i<=4;i++)
      f.box(center+i*.482,h,.082,.026,.026,.009,dark,zinc);
  }
  // The kiosk's street face is separate from the southern door.
  const w=f.face(3196.75,-131.59,3195.32,-128.12);
  f.box(0,1.758,.038,w-.028,3.36,.097,0xf5eddf);
  label(8,0,1.838,.104,w-.114,2.31);
  f.box(0,3.467,.075,w+.182,.138,.263,0xdedbc9);
  for(const [a,b,d] of railings){
    const l=line(a,d),r=line(b,d),w=f.face(l.x,l.z,r.x,r.z);
    f.box(0,.513,0,w,.917,.252,ivory);
    f.box(0,1.736,0,w,.115,.282,ivory);
    const n=Math.floor(w/.361);
    for(let j=0;j<n;j++){
      const u=w*((j+.5)/n-.5);
      f.box(u,1.332,0,.041,.707,.14,0xb77550,brick);
      for(const s of [-1,1])f.rod([u,1.311,.018],[u+.348,1.311+s*.323,.018],.028,0xbb7448,0,.026,4);
      if(j%8===0)f.box(u,1.311,0,.183,.801,.251,ivory);
    }
    for(const s of [-1,1])f.box(s*w*.5,.948,0,.239,1.793,.321,ivory);
  }
}
