import * as T from 'three';
import { paintBar,roadInk } from '../road-wear';
import { furnish, bark, lens, tile, zinc, type Spray } from './avenidas-acabados';
import { banco } from './avenidas-mobiliario';
import { Yard } from './puebla';
import { barrierBase } from './barriers';
import { claim, type Slice, type Masking } from './masking';
import { frontage,school,station } from './colon-frentes';
import { signs,type Lettering } from './colon-rotulos';
import {
  bollards,crossings,hedges,lights,line,move,raised,redPosts,seats,sideRoad,
  speed,trees,type Pose,
} from './colon-plano';

const {sin,cos,abs,PI}=Math;
const ivory=0xefe9dc,chrome=0x8c9393,iron=0x384043,white=0xf5f2e7;
type Point=[number,number,number];

function pavement(f:Yard){
  f.place();
  for(let z=-308,i=0;z<74;z+=1.55,i++){
    const a=line(z),b=line(z+1.55),mid=z+.775;
    const crossing=crossings.some(x=>abs(x-mid)<3.73);
    const joint=[-267,-234,-184,-178,-125,-110,-70,-43,26,47,60].some(x=>abs(x-mid)<6.13);
    const strip=(u:number,v:number,h:number,tint:number,k:number)=>{
      function point(p:Pose,d:number):Point{
        const q=move(p,d,0);
        return [q.x,h,q.z];
      }
      f.quad(point(a,u),point(b,u),point(b,v),point(a,v),tint,k);
    };
    if(!crossing && (!joint||i%2===0))strip(-.052,.052,.041,white,roadInk);
    for(const s of [-1,1]){
      if(sideRoad(mid,s)||s>0&&mid> -20.5&&mid<12.88)continue;
      if(!crossing){
        strip(2.874*s,3.054*s,.096,i%3?0xe6b431:0xd9a044,roadInk);
        strip(2.631*s,2.733*s,.038,0xe6b636,roadInk);
      }
      // The former shop apron at Colón 24 is measured in its own frame.
      if(s<0 && mid> -147&&mid< -113)continue;
      const edge=mid< -188?5.01:s<0?8.922:mid< -54?7.018:12.1;
      strip(3.075*s,edge*s,.091,mid< -193?0xbaa995:0xd4c9b5,tile);
      strip(3.059*s,3.244*s,.097,0xb6ac9c,0);
      if(mid> -102&&mid<71&&s<0){
        strip(-10.063,-17.963,.094,0x8c6844,bark);
        for(let j=0;j<7;j++)strip(-10.53-j*1.078,-10.711-j*1.078,.107,0x77583e,bark);
      }
    }
  }
  for(const z of [-108,-102,-85,-79]) {
    const p=line(z,9.615);
    f.place(p.x,p.z,p.a);
    for(const s of [-1,1])paintBar(f,0,.104,s*2.56,2.156,.098,white);
    paintBar(f,-1.053,.104,0,.084,5.118,white);
  }
  f.place();
}

function zebra(f:Yard,z:number,label:Lettering){
  const p=line(z),high=raised(z),h=high?.136:.034;
  f.place(p.x,p.z,p.a);
  if(high){
    f.quad([-2.878,h,-1.76],[-2.878,h,1.76],[2.878,h,1.76],[2.878,h,-1.76],0x686460);
    for(const s of [-1,1])f.quad([-2.877,h,1.76*s],[-2.877,.022,2.83*s],
      [2.877,.022,2.83*s],[2.877,h,1.76*s],0x66625c);
  }
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.712;
    paintBar(f,x,h+.008,0,.387,3.502,white);
    if(high)for(const s of [-1,1])f.quad([x-.193,h+.008,s*1.749],[x+.193,h+.008,s*1.749],
      [x+.008,.043,s*2.719],[x-.008,.043,s*2.719],white,roadInk);
  }
  for(const s of [-1,1]){
    paintBar(f,s*1.391,.039,s*3.018,2.698,.144,white);
    const q=move(p,s*3.369,s*2.54),top=high?5.169:2.564,d=high?-1.847:0;
    f.place(q.x,q.z,p.a+(s>0?0:PI));
    const tint=high?0x2d3031:z===-91?0x255778:chrome;
    f.rod([0,.076,0],[0,top+.292,0],.083,tint,zinc,.061,7);
    if(high){
      f.rod([0,top+.291,0],[d-.439,top+.291,0],.072,tint,zinc,.052,6);
      f.rod([0,top-.724,0],[-.832,top+.275,0],.033,tint,zinc,.031,5);
    }
    f.box(d,top,.09,.889,.889,.101,iron,zinc);
    label(6,d,top,.153,.856,.856);
    if(high)f.box(d,top+.479,.161,.963,.073,.209,ivory,lens);
  }
}

function promenadePalm(f:Yard,p:Pose,mobile:boolean){
  const h=p.z< -273?5.839:5.302,steps=mobile?9:15;
  for(let i=0;i<steps;i++){
    const t=i/steps,r=.192+.094*t**4;
    f.rod([0,.132+(h-.132)*t,0],[0,.143+(h-.132)*(i+1)/steps,0],
      r,i%2?0x936b47:0x815e41,bark,r+.048,mobile?6:9);
  }
  // Each compound leaf follows a drooping rachis. The paired leaflets
  // taper outwards, exposing the sky between the tips in silhouette.
  const count=mobile?13:19,segments=mobile?6:11;
  for(let i=0;i<count;i++){
    const age=i/count;
    f.place(p.x,p.z,p.a+i*2.39996);
    const point=(t:number,s:number):Point=>[
      s*.457*Math.pow(Math.max(0,sin(PI*t)),.548),
      h+2.28*t-(1.14+2.372*age)*t*t-.19*Math.abs(s),
      t*(1.3+1.384*age)+.241*Math.abs(s),
    ];
    const tint=[0x65883d,0x597539,0x465f2e][i%3];
    for(let j=0;j<segments;j++){
      const t=j/segments,u=(j+1)/segments;
      for(const s of [-1,1])f.quad(point(t,0),point(t,s),point(u-.015,s),point(u,0),tint);
    }
  }
}

function tree(f:Yard,heads:Spray[],p:Pose,mobile:boolean){
  const n=mobile?6:9,small=p.z< -190,w=small?.14:.213,h=small?2.36:2.926;
  f.place(p.x,p.z,p.a);
  const chalk=0xe5dfcf,wood=0x81725b,seed=p.z*.823;
  f.rod([0,.068,0],[0,.124,0],.671,0xb5aa98,0,.633,n+3);
  f.rod([0,.123,0],[0,.135,0],.551,0x554537,0,.551,n+3);
  if(p.z< -264&&p.z> -282&&p.x>line(p.z).x)return promenadePalm(f,p,mobile);
  if(!mobile)for(let j=0;j<7;j++){
    const a=j*PI*2/7;
    f.rod([.481*cos(a),.139,.481*sin(a)],[0,.376,0],.026,0x897963,bark,.097,4);
  }
  const bend=.127*cos(seed);
  f.rod([0,.129,0],[bend,1.027,0],w*1.264,chalk,bark,w*.978,n);
  f.rod([bend,1.008,0],[0,h-.196,.088],w,chalk,bark,w*.917,n);
  for(let j=0;j<4;j++){
    const a=j*PI*.5+seed,r=.75+.157*sin(seed+j);
    const fork:Point=[r*cos(a),h+.743+.216*cos(a),r*sin(a)];
    const tip:Point=[1.257*fork[0],fork[1]+.811,1.254*fork[2]];
    f.rod([0,h-.461,.082],fork,w*.612,chalk,bark,w*.429,n-2);
    f.rod(fork,tip,w*.451,wood,bark,.061,n-2);
    if(!mobile)f.rod(fork,[fork[0]+sin(a)*.401,fork[1]+.485,fork[2]+cos(a)*.381],.062,wood,bark,.031,4);
    if(!mobile||j===1){
      const [x,y,z]=f.point(tip[0],tip[1]+(small?.198:.68),tip[2]);
      heads.push([x,y,z,small?1.933:2.138,small?1.922:3.71,2.099,a,j%2?0xa9bf74:0xc2d58d]);
    }
  }
  const [x,y,z]=f.point(bend,h+(small?2.011:2.563),.033);
  heads.push([x,y,z,small?3.415:3.939,small?3.342:5.839,small?3.317:4.052,seed,0xd3df99]);
}

function lamp(f:Yard,p:Pose,mobile:boolean){
  const s=p.x>line(p.z).x?-1:1;
  f.place(p.x,p.z,p.a);
  const blue=abs(p.z+91)<8;
  const metal=blue?0x26546f:chrome;
  f.rod([0,.065,0],[0,6.213,0],.112,metal,zinc,.061,7);
  f.rod([0,.075,0],[0,.844,0],.143,metal,zinc,.11,7);
  const curve=(a:number):Point=>[s*1.582*(1-cos(a)),6.187+1.61*sin(a),0];
  const n=mobile?4:8;
  for(let i=0;i<n;i++)f.rod(curve(i*1.678/n),curve((i+1)*1.678/n),.061,metal,zinc,.057,5);
  f.box(1.969*s,7.777,0,.794,.151,.323,iron,zinc);
  f.box(1.996*s,7.69,0,.657,.068,.297,ivory,lens);
}

function solar(f:Yard,label:Lettering){
  f.place(speed.x,speed.z,speed.a+PI);
  f.rod([0,.08,0],[0,4.264,0],.085,chrome,zinc,.059,8);
  f.box(0,2.862,.117,1.006,1.267,.154,iron,zinc);
  label(5,0,2.862,.202,.946,1.197);
  f.quad([-.682,4.406,-.419],[.682,4.406,-.419],[.682,4.048,.498],[-.682,4.048,.498],0x27425d,zinc);
  for(let i=-3;i<=3;i++)f.rod([i*.212,4.413,-.419],[i*.212,4.055,.498],.009,chrome,zinc,.009,3);
}

export function avenidaColon(mobile:boolean,canopy:T.Texture,masks?:Masking):T.Group[]{
  const slices:Slice[]=[];
  const group=new T.Group(),heads:Spray[]=[],f=new Yard();
  const decal=signs(f);
  group.position.set(3173.24,0,-109.62);
  group.name='Montijo · Paseo de Colón';
  pavement(f);
  for(const z of crossings)zebra(f,z,decal.label);
  for(const p of trees)tree(f,heads,p,mobile);
  for(const p of hedges){
    f.place(p.x,p.z,p.a);
    f.box(0,.154,0,1.143,.21,2.888,0xb6a493);
    f.box(0,.887,0,.887,1.334,2.889,0x405534,bark);
    for(const d of (mobile?[0]:[-.694,.694])){
      const [x,y,z]=f.point(.075*sin(p.z),.986,d);
      heads.push([x,y,z,1.541,1.753+.118*sin(p.z),mobile?3.649:2.184,-p.a,0x8da969]);
    }
  }
  for(const p of lights)lamp(f,p,mobile);
  for(const [i,p] of [...bollards,...redPosts].entries()){
    const first=f.ids.length;
    f.place(p.x,p.z,p.a);
    const red=redPosts.includes(p);
    f.rod([0,.059,0],[0,.873,0],.064,red?0xb83229:iron,zinc,.061,6);
    f.rod([0,.658,0],[0,.772,0],.066,ivory,0,.066,6);
    claim(slices,barrierBase.colon+i,first,f.ids.length);
  }
  for(const p of seats){
    const from=f.pos.length;
    banco(f,0,0,false,mobile);
    const c=cos(p.a),s=sin(p.a);
    for(let i=from;i<f.pos.length;i+=3){
      const x=f.pos[i],z=f.pos[i+2],nx=f.normal[i],nz=f.normal[i+2];
      f.pos[i]=p.x+c*x-s*z;f.pos[i+2]=p.z+s*x+c*z;
      f.normal[i]=c*nx-s*nz;f.normal[i+2]=s*nx+c*nz;
    }
  }
  const wire=line(-281);
  f.place(wire.x,wire.z,wire.a);
  const sag=(t:number):Point=>[t,6.425+.024*t*t,0];
  for(let i=-8;i<8;i++)f.rod(sag(i),sag(i+1),.018,0x383633,0,.018,4);
  school(f,decal.label,heads,mobile);
  frontage(f,decal.label,mobile);
  station(f,decal.label,mobile);
  solar(f,decal.label);
  for(let i=0;i<f.pos.length;i+=3){f.pos[i]-=group.position.x;f.pos[i+2]-=group.position.z;}
  for(const h of heads){h[0]-=group.position.x;h[2]-=group.position.z;}
  const furniture=furnish(group,f,heads,canopy,mobile);
  masks?.indexed(furniture,slices);
  decal.finish(group,mobile);
  return [group];
}
