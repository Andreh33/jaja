import { roadInk } from '../road-wear';
import type { Yard } from './puebla';
import { cycleWarning, mast } from './cabrillas-viario';
import { lens, stone, zinc } from './avenidas-acabados';

type XZ = [number,number];
const white = 0xe9e6d9, blue = 0x508aa0;

// Local +X follows the EUROSPAR frontage north. The first point meets
// the bridge path; the bend follows Avenida de la Puebla into Montijo.
const axis: XZ[] = [
  [-91.781,11.381],[-87,12.129],[-82.02,12.867],[-73.81,14.432],
  [-65.44,15.78],[-57.18,16.78],[-50.25,17.92],[-39.19,19.19],
  [-31,20.18],[43,20.18],[50.91,20.431],
];

function route(x:number){
  const i=axis.findIndex(([u])=>u>x);
  const [a,b]=axis[i<0?axis.length-2:Math.max(i-1,0)];
  const [c,d]=axis[i<0?axis.length-1:Math.max(i,1)];
  return b+(x-a)*(d-b)/(c-a);
}
function strip(f:Yard,a:number,b:number,q:number,w:number,y:number,tint:number,coat=0) {
  const u=route(a)+q,v=route(b)+q;
  f.quad([a,y,u+w/2],[b,y,v+w/2],[b,y,v-w/2],[a,y,u-w/2],tint,coat);
}

function bike(f:Yard,x:number,side:number,mobile:boolean){
  f.place(x,route(x)+side*.496,side>0?0:Math.PI);
  const n=mobile?9:15;
  for(const s of [-1,1])f.ring(.413*s,.121,0,.207,.034,white,roadInk,n);
  for(const [a,b,c,d] of [[-.413,0,-.17,-.321],[-.17,-.321,.014,0],[.014,0,-.413,0],
    [.014,0,.249,-.308],[.249,-.308,-.17,-.321],[.413,0,.211,-.41],[.211,-.41,.331,-.41],
    [-.257,-.34,-.099,-.34]]){
    const ang=Math.atan2(d-b,c-a),u=.019*Math.sin(ang),v=.019*Math.cos(ang);
    f.quad([a-u,.122,b+v],[c-u,.122,d+v],[c+u,.122,d-v],[a+u,.122,b-v],white,roadInk);
  }
  f.place();
}

// One cubic section for the flared ends of the paired blue pedestrian rails.
function barrier(f:Yard,side:number,mobile:boolean){
  const base=side<0?-56.24:-48.69;
  const section=(k:number,h:number):[number,number,number]=>[
    base+side*(.21+1.66*k*k*k),h,route(base)+1.223+3.031*k,
  ];
  const n=mobile?6:9;
  for(let i=0;i<=n;i++){
    const a=i/n,b=(i+1)/n;
    if(i===n||i%(n/3)===0)f.rod(section(a,.07),section(a,.856),.028,blue,zinc,.027,6);
    if(i<n)for(const y of [.387,.851])f.rod(section(a,y),section(b,y),.027,blue,zinc,.027,5);
  }
}

export function approachCycle(f:Yard,mobile:boolean){
  for(let i=1;i<axis.length;i++){
    const a=axis[i-1][0],b=axis[i][0];
    strip(f,a,b,0,2.207,.099,white,roadInk);
    strip(f,a,b,0,2.057,.104,0xb65a52,stone);
    if(a>=-73.81)strip(f,a,b,-1.364,.52,.094,0xb5afa3,stone);
    if(a>=-31)strip(f,a,b,2.193,2.146,.092,0x92745a);
  }
  for(let x=-90;x<50;x+=2.05)strip(f,x,x+.961,0,.063,.112,white,roadInk);
  for(const [a,b] of [[-85.16,-79.11],[-56.22,-48.76],[-38.4,-32.66],[-30.5,-24],[30,36.5]]){
    if(a>-79) {
      strip(f,a,b,2.266,2.34,.106,0xaba395,stone);
      strip(f,a,b,-1.398,.571,.108,0xafa99d,stone);
    }
    for(let x=a+.071;x<b-.31;x+=.861)
      for(const s of [-1,1])strip(f,x,x+.374,s*.989,.382,.118,white,roadInk);
  }
  for(const x of [-70.11,-43.274,-8.224,20.748,40.615])for(const side of [-1,1])bike(f,x+side*1.043,side,mobile);
  for(const s of [-1,1])barrier(f,s,mobile);
  cycleWarning(f,-48.43,route(-48.43)+1.663,-.098,mobile);
  cycleWarning(f,-56.553,route(-56.553)-1.42,Math.PI-.096,mobile);
  for(const x of [-66.75,-39.62,-14.45,12.29,37.88])
    mast(f,x,route(x)-1.424,-Math.PI/2,mobile,lens);
}
