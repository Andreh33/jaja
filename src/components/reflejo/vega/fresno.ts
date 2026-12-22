import * as T from 'three';
import { paintBar } from '../road-wear';
import { edge, type Valley, type Shell } from './data';
import { Yard } from './puebla';
import { furnish, sheet, zinc, plaster, tile } from './avenidas-acabados';
import { frontage, leaves, type Pair } from './fresno-plano';

const {cos,sin,PI}=Math;
const iron=0x302d28,beige=0xc9ac83,cream=0xe7d2ab,white=0xf0ebdf,rust=0xa55235;
const sides=[-1,1];
type V=[number,number,number];

// Profiles made from uncapped bands so that the vessel is open at its lip.
function urn(f:Yard,mobile:boolean){
  const n=mobile?8:12;
  const rings=[
    [.096,2.411],[.143,2.443],[.089,2.507],[.16,2.608],[.164,2.713],
    [.109,2.797],[.102,2.837],[.133,2.864],[.13,2.894],[.095,2.894],[.08,2.812],
  ];
  for(let i=0;i<n;i++){
    const p=(j:number,k:number):V=>{
      const [r,y]=rings[j],a=2*PI*k/n;
      return [cos(a)*r,y,sin(a)*r];
    };
    for(let j=1;j<rings.length;j++){
      const tone=j===10?0x603825:j===7||j===2?0xa35e3a:j===9?0xdc9771:0xc87c50;
      f.quad(p(j-1,i),p(j,i),p(j,i+1),p(j-1,i+1),tone);
    }
  }
  for(const s of sides){
    const steps=mobile?5:9;
    const point=(k:number,r:number):V=>{
      const t=PI*k/steps;
      return [s*(.113+r*sin(t)),2.729+.097*cos(t),.007*sin(t)];
    };
    for(let i=0;i<steps;i++)
      f.quad(point(i,.073),point(i,.105),point(i+1,.105),point(i+1,.073),0xb36643);
  }
}

function pier(f:Yard,[x,z]:Pair,a:number,mobile:boolean){
  f.place(x,z,a);
  f.box(0,1.187,0,.411,2.283,.424,beige,plaster);
  f.box(0,.224,0,.489,.312,.49,0xc3ac8b);
  f.box(0,.405,0,.46,.066,.465,cream);
  f.box(0,2.234,0,.447,.092,.454,0xaf9270);
  f.box(0,2.306,0,.511,.061,.524,cream);
  f.box(0,2.368,0,.582,.082,.578,0xd3c09d);
  if(!mobile)for(const d of sides){
    f.panel(0,1.329,d*.213,.305,1.621,0xd0b793,plaster);
    for(const s of sides)f.box(s*.157,1.329,d*.215,.018,1.674,.021,cream);
  }
  urn(f,mobile);
}

function ironwork(f:Yard,w:number,mobile:boolean){
  const length=w-.391,posts=Math.max(6,Math.round(length/.144)),pitch=length/posts;
  for(const y of [1.667,2.132])f.box(0,y,0,length,.035,.038,iron,zinc);
  const scroll=(x:number,s:number)=>{
    const steps=mobile?8:13;
    const at=(i:number,d:number):V=>{
      const t=i/steps,a=t*PI*1.67;
      const r=.076-.042*t+d;
      return [x+s*(.063-r*cos(a)),1.912+.113*sin(a)*(1-.515*t),.013];
    };
    for(let i=0;i<steps;i++)f.quad(at(i,-.008),at(i,.008),at(i+1,.008),at(i+1,-.008),iron,zinc);
  };
  for(let i=1;i<posts;i++){
    const x=(i-posts*.5)*pitch;
    if(mobile)f.panel(x,1.906,0,.021,.633,iron,zinc);
    else f.box(x,1.906,0,.019,.633,.021,iron,zinc);
    f.quad([x-.005,2.199,0],[x+.038,2.246,0],[x,2.344,.008],[x-.038,2.246,0],iron,zinc);
    if(!mobile)f.box(x,2.193,0,.049,.029,.045,0x64594c,zinc);
    if(i%(mobile?4:2)===0)for(const s of sides)scroll(x,s);
  }
}
function plasterWall(f:Yard,w:number,mobile:boolean){
  f.box(0,.839,0,w,1.474,.234,white,plaster);
  f.box(0,.164,0,w,.14,.29,0xb5a180);
  f.box(0,.31,0,w,.14,.268,cream);
  f.box(0,1.554,0,w,.081,.294,0xdacdb8);
  f.box(0,1.608,0,w,.034,.246,0xecdfc8);
  for(const s of sides){
    const x=s*(w/2-.186),u=x-s*.338;
    for(const side of sides){
      const z=side*.128;
      f.quad([x,1.562,z],[u,1.562,z],[u,1.613,z],[x,1.816,z],white,plaster);
    }
    f.quad([x,1.816,-.134],[u,1.613,-.134],[u,1.613,.134],[x,1.816,.134],cream);
  }
  ironwork(f,w,mobile);
}

function screen(f:Yard,mobile:boolean){
  for(const row of frontage) {
    for(let i=1;i<row.length;i++){
      const [a,b]=row[i-1],[x,z]=row[i];
      const width=f.face(a,b,x,z);
      plasterWall(f,width,mobile);
    }
    for(let i=0;i<row.length;i++){
      const [x,z]=row[Math.max(0,i-1)], [u,v]=row[Math.min(i+1,row.length-1)];
      pier(f,row[i],Math.atan2(v-z,u-x),mobile);
    }
  }
  // Hinges are on the courtyard side. Both leaves fold inwards.
  for(const [[a,b],[x,z]] of leaves){
    const w=f.face(a,b,x,z);
    f.box(0,1.155,0,w,2.061,.068,0x694333,sheet);
    for(const y of [.197,.871,2.134])f.box(0,y,0,w,.069,.089,0x543b32,zinc);
    for(let i=-5;i<=5;i++)f.box(i*w/11,1.175,0,.019,1.923,.081,0x7d5140,zinc);
    f.box(w*.36,1.087,0,.08,.23,.123,iron,zinc);
  }
  f.place();
}

// El Fresno starts inside the roundabout's custom paving. Its western
// crossing must sit over that roadbed and turn with the exit tangent.
function sidewalk(f:Yard){
  const chain=frontage.flat();
  const curb=chain.map(([x,z],i):Pair=>{
    const a=chain[Math.max(i-1,0)],b=chain[Math.min(i+1,chain.length-1)];
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const width=x<3219.08?1.847:x<3243?1.686:x<3263?2.459:2.273;
    return [x-sin(angle)*width,z+cos(angle)*width];
  });
  const point=([x,z]:Pair,h:number):V=>[x,h,z];
  const cx=3248.295,cz=807.879,yaw=-.101141;
  const station=([x,z]:Pair)=>(x-cx)*cos(yaw)+(z-cz)*sin(yaw);
  const lip=(s:number)=>Math.max(0,Math.min(1,(1.574-Math.abs(s))/.311));
  const mix=([x,z]:Pair,[u,v]:Pair,t:number):Pair=>[x+(u-x)*t,z+(v-z)*t];
  function pavement(edge:Pair[],back:Pair[]){
    for(let i=1;i<edge.length;i++){
      const left=station(edge[i-1]),right=station(edge[i]);
      const access=edge[i-1][0]>3263&&edge[i-1][0]<3265;
      const cuts=[left,...[-1.574,-1.263,1.263,1.574].filter(s=>s>left&&s<right),right];
      const at=(path:Pair[],s:number)=>mix(path[i-1],path[i],(s-left)/(right-left));
      for(let j=1;j<cuts.length;j++){
        const s=cuts[j-1],t=cuts[j],a=at(edge,s),b=at(edge,t);
        const u=at(back,s),v=at(back,t);
        const h=access?.062:.096-lip(s)*.062,k=access?.062:.096-lip(t)*.062;
        const line=(x:Pair,y:Pair,n:number,d:number):V=>point(mix(x,y,n),d+(.103-d)*n);
        f.quad(point(u,.103),point(a,h),point(b,k),point(v,.103),0xcbc6b8,tile);
        if(lip(s)+lip(t)>1.9){
          f.quad(line(a,u,.43,h+.012),line(a,u,.136,h+.012),
            line(b,v,.136,k+.012),line(b,v,.43,k+.012),0xd6ac6a,tile);
        }
        f.quad(point(a,.008),point(b,.008),point(b,k),point(a,h),0xaa9e8d);
        if(!access&&!lip(s)&&!lip(t)){
          const w=f.face(...a,...b);
          const n=Math.ceil(w/1.26);
          for(let j=0;j<n;j++)
            f.box(((j+.5)/n-.5)*w,.058,0,w/n-.011,.093,.173,0xb7af9c);
          f.place();
        }
      }
    }
  }
  pavement(curb,chain);
  // Return the curb to the narrow footway along the opposite facade.
  pavement([[3246.26,810.847],[3249.84,810.49],[3253.15,810.159],[3257.18,809.745],
    [3260.63,809.397],[3263.38,809.279]],
    [[3246.82,813.29],[3250.76,811.364],[3253.14,810.905],[3257.26,810.513],
      [3260.63,810.199],[3263.38,809.94]]);
  f.place(cx,cz,yaw);
  for(let j=-3;j<=3;j++)paintBar(f,0,.048,j*.724,2.526,.421,0xeee9dd);
  paintBar(f,2.012,.05,-1.34,.181,2.42,0xeee9dd);
  f.place();
}

const shell=18703;
const sidesSeen=[3,7,9,13,17,19];
export function fresnoFront(id?:number,face?:number){
  return id===shell&&face!==undefined&&sidesSeen.includes(face);
}
function school(f:Yard,row:Shell,mobile:boolean){
  const h=row[0]*.01;
  for(const k of sidesSeen){
    const face=edge(row,k,(k+1)%row[5][0]);
    f.place(face.x,face.z,-face.yaw);
    const w=face.w;
    f.box(0,h*.5,.014,w-.016,h,.042,0xf5f2ea,plaster);
    f.box(0,.222,.036,w,.362,.071,0xe0ded2,plaster);
    f.box(0,h-.049,.039,w+.072,.103,.155,0xa6a6a4,zinc);
    const main=k===7||k===19;
    if(main){
      // A folded oxide-coloured reveal stands proud of the white render.
      f.box(-.361,h-1.812,.089,4.389,3.396,.123,0xe3e1dd,plaster);
      for(const s of sides){
        f.box(-.361+s*2.232,h-1.845,.315,.138,3.581,.589,rust,zinc);
        f.box(-.361,h-1.845+s*1.718,.315,4.395,.142,.589,rust,zinc);
        if(!mobile)f.panel(-.361+s*2.232,h-1.845,.612,.06,3.556,0xc17b4c,zinc);
      }
    }
    for(const level of [0,1]){
      const y=1.893+level*3.469;
      for(let i=-1;i<=1;i++){
        const x=i*1.331+(main?-.35:.01),d=main&&level?.187:.074;
        f.box(x,y,d,.441,2.497,.068,0x6c7070,zinc);
        f.panel(x,y,d+.037,.359,2.405,0x354854,zinc);
        f.box(x,y-.412,d+.049,.397,.043,.039,0xb5b7b2,zinc);
        f.box(x,y-1.26,d+.041,.487,.043,.172,0xc6c7bf,zinc);
        if(!mobile){
          f.panel(x-.137,y+.405,d+.04,.033,1.507,0x84989c,zinc);
          f.box(x+.209,y,d+.019,.028,2.512,.099,0xaba9a4,zinc);
        }
      }
    }
  }
  // High aluminium blades link the wings over the open side passages.
  for(const i of [10,14]){
    const xy=row[6],a=xy[2*i]/100,b=xy[2*i+1]/100;
    const u=xy[2*(i+3)]/100,v=xy[2*(i+3)+1]/100;
    const w=f.face(u,v,a,b);
    const top=h-.574,low=h-3.526;
    for(const y of [low,top])f.box(0,y,-.211,w,.122,.416,0x93989b,zinc);
    for(const s of sides)f.box(s*(w*.5-.089),(top+low)/2,-.214,.127,top-low,.27,0x797f81,zinc);
    for(let j=0;j<21;j++){
      const y=low+.139+j*.134;
      const x=w*.5-.092;
      f.quad([-x,y+.094,-.314],[x,y+.094,-.314],[x,y,-.046],[-x,y,-.046],
        j%3===0?0xc1c5c6:0xb8bbba,zinc);
      f.panel(0,y,-.045,w-.176,.027,0x858b8e,zinc);
    }
  }
  f.place();
}

export function fresno(data:Valley,mobile:boolean,canopy:T.Texture):T.Group[]{
  const groups:T.Group[]=[];
  function make(f:Yard,name:string,id?:number){
    const g=new T.Group();
    g.name=name;g.position.set(3247,0,803);
    if(id!==undefined)g.userData.shellId=id;
    for(let i=0;i<f.pos.length;i+=3){f.pos[i]-=g.position.x;f.pos[i+2]-=g.position.z}
    furnish(g,f,[],canopy,mobile,true);
    groups.push(g);
  }
  const f=new Yard();
  screen(f,mobile);
  sidewalk(f);
  make(f,'Plaza del Almendro · Tapia de El Fresno');
  for(const [rows] of Object.values(data.tiles))for(const row of rows)if(row[4]===shell){
    const facade=new Yard();
    school(facade,row,mobile);
    make(facade,'El Acebo · Lamas de aluminio',shell);
    return groups;
  }
  return groups;
}
