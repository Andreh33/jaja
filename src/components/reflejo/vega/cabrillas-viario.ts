import { stopStencil } from '../road-wear';
import type { Part } from '../city';
import type { Yard } from './puebla';
import { barrierBase } from './barriers';
import { claim, type Slice } from './masking';

type Point = [number, number, number];
const { sin, cos, PI } = Math;
const steel = 0xa2a39f, white = 0xebe8dc, red = 0xb33830;
const spin = Math.atan2(3.16,8.52);

function paving(f:Yard, x:number, z:number, w:number, d:number, y:number, color:number, coat=1) {
  f.quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],color,coat);
}

function plate(f:Yard,h:number,z:number,r:number,n:number,tint:number) {
  const edge=(i:number):Point=>[r*sin((2*i+1)*PI/n),h+r*cos((2*i+1)*PI/n),z];
  for(let i=1;i<n-1;i+=2)f.quad(edge(0),edge(i+2),edge(i+1),edge(i),tint);
}

// Letter strokes are shared by the retroreflective face and the stencil
// painted on the approach. Local x is the baseline; no font atlas needed.
function letters(f:Yard, road:boolean, height=.099) {
  for(const [j,glyph] of stopStencil.entries())for(let i=1;i<glyph.length;i++) {
    const [x,y]=glyph[i-1],[u,v]=glyph[i], a=Math.atan2(v-y,u-x);
    const pos=(k:number,t:number):Point=>{
      const dx=6*j+x+(u-x)*k-sin(a)*t-11,dy=y+(v-y)*k+cos(a)*t-3;
      return road?[-5.592+.164*dy,height,1.746+.112*dx]:[dx*.024,2.54+.024*dy,.074];
    };
    f.quad(pos(-.046,-.46),pos(1.046,-.46),pos(1.046,.46),pos(-.046,.46),white,road?6:0);
  }
}

export function sign(f:Yard,x:number,z:number,yaw:number,stop=false) {
  f.place(x,z,yaw);
  f.rod([0,.081,0],[0,2.827,0],.048,steel,0,.041,7);
  for(const h of [2.364,2.711])f.box(0,h,.024,.431,.031,.048,0x848786);
  if(stop) {
    plate(f,2.54,.052,.427,8,steel);
    plate(f,2.54,.059,.418,8,white);
    plate(f,2.54,.066,.394,8,red);
    letters(f,false);
  } else {
    f.box(0,2.54,.057,.813,.813,.031,0x939695);
    f.panel(0,2.54,.077,.801,.801,white);
    f.panel(0,2.54,.081,.762,.762,0x215698);
    f.quad([-.356,2.29,.085],[.356,2.29,.085],[.015,2.858,.085],[-.015,2.858,.085],white);
    const black=0x232527;
    for(let i=-3;i<=3;i++)f.panel(i*.089,2.33,.089,.045,.059,black);
    plate(f,2.672,.092,.043,10,black);
    const limb=(x:number,y:number,u:number,v:number,r:number)=>
      f.rod([x,2.54+y,.094],[u,2.54+v,.094],r,black,0,r,5);
    limb(-.023,.081,.01,-.046,.034);
    limb(-.016,.057,-.135,-.051,.019);
    limb(.008,.04,.109,-.041,.018);
    limb(0,-.038,-.094,-.177,.023);
    limb(.012,-.045,.102,-.174,.022);
  }
}

// Galvanized double luminaires. The lower, swept arm covers the footway.
export function mast(f:Yard,x:number,z:number,yaw:number,mobile:boolean,lens=4) {
  f.place(x,z,yaw);
  const n=mobile?6:9;
  f.rod([0,.081,0],[0,.204,0],.152,0x717271,0,.138,n);
  f.rod([0,.182,0],[0,7.88,0],.102,steel,0,.046,n);
  const hood=(x:number,y:number)=>{
    f.box(x,y,0,.688,.102,.318,0x777e81);
    f.box(x,y-.062,0,.546,.046,.255,0xffedc4,lens);
    f.box(x,y+.059,0,.513,.046,.245,steel);
  };
  hood(.258,7.851);
  let p:Point=[0,5.407,0];
  const count=mobile?5:9;
  for(let i=1;i<=count;i++) {
    const a=1.861*i/count;
    const q:Point=[1.348*(1-cos(a)),5.407+1.348*sin(a),0];
    f.rod(p,q,.045,steel,0,.042,5);
    p=q;
  }
  hood(1.974,6.664);
  f.place();
}

function inset(f:Yard,x:number,z:number) {
  paving(f,x,z,.59,.429,.106,0x5b5045);
  paving(f,x,z,.505,.36,.111,0x302d28);
  for(let j=-5;j<=5;j++)paving(f,x+.041*j,z,.021,.34,.115,0x797064);
  paving(f,x,z,.505,.024,.117,0x736962);
}

export function cycleWarning(f:Yard,x:number,z:number,yaw:number,mobile:boolean) {
  f.place(x,z,yaw);
  f.rod([0,.076,0],[0,2.526,0],.038,steel,0,.033,6);
  const triangle=(r:number,z:number,tint:number)=>{
    const b=r*.577;
    f.quad([-r,2.43-b,z],[r,2.43-b,z],[.017,2.43+2*b,z],[-.017,2.43+2*b,z],tint);
  };
  triangle(.469,.036,steel);
  triangle(.452,.041,red);
  triangle(.336,.046,white);
  const ink=0x29302e, n=mobile?9:14;
  for(const s of [-1,1]){
    const wheel=(a:number):Point=>[s*.124+.069*cos(a),2.348+.069*sin(a),.052];
    for(let i=0;i<n;i++)f.rod(wheel(i*2*PI/n),wheel((i+1)*2*PI/n),.009,ink,0,.009,3);
  }
  const link=(x:number,y:number,a:number,b:number,r=.012)=>
    f.rod([x,2.348+y,.056],[a,2.348+b,.056],r,ink,0,r,4);
  link(-.124,0,-.045,.116); link(-.045,.116,.005,.009); link(.005,.009,-.124,0);
  link(.005,.009,.071,.104); link(.071,.104,-.041,.103);
  link(.124,0,.052,.149); link(.052,.149,.106,.157); link(-.078,.134,-.026,.134);
  f.place();
}

// Branch from the park, viewed eastwards over the western bank. The
// shoulder turns towards Cabrilla just before reaching the footbridge.
const roadHead=-.224;
const mouthX=3058.21,mouthZ=381.90;
const apron=(a:number,b:number):[number,number]=>[
  mouthX+cos(roadHead)*a-sin(roadHead)*b,mouthZ+sin(roadHead)*a+cos(roadHead)*b,
];
const post=apron(-.38,3.546);
const guard:[[number,number],...[number,number][]]=[
  [3039.88,390.994],[3041.58,389.936],[3047.97,387.824],
  apron(-5.4,3.41),apron(-1.658,3.41),apron(-.68,3.54),
];
// The raised pavement and kerb in the underlying street mesh reach 83 mm.
// Share one cross section between the branch and its junction: the old two
// independently splayed quads left a wedge of tiles below the right lane.
const tar=.094, stripe=tar+.011;
const align=(x:number,z:number)=>({
  u:(x-mouthX)*cos(roadHead)+(z-mouthZ)*sin(roadHead),
  v:(z-mouthZ)*cos(roadHead)-(x-mouthX)*sin(roadHead),
});
const profile=guard.map(([x,z])=>align(x,z)).concat({u:6.36,v:3.16});
function crossSection(i:number,t:number) {
  const a=profile[i-1],b=profile[i];
  const u=a.u+(b.u-a.u)*t, right=a.v+(b.v-a.v)*t;
  const left=right-6.78+Math.max(0,(u+.68)/7.04)*.23;
  const y=tar-.058*Math.max(0,1-(u-profile[0].u)/1.8,(u-2.7)/3.66);
  return {u,right,left,y};
}
export function branchHeight(x:number,z:number){
  if(x<3037 || x>3066 || z<376 || z>392)return;
  const {u,v}=align(x,z);
  for(let i=1;i<profile.length;i++){
    const a=profile[i-1].u,b=profile[i].u;
    if(u<a || u>b)continue;
    const row=crossSection(i,(u-a)/(b-a));
    if(v>=row.left && v<=row.right)return row.y;
  }
}
export function cabrillasStops():Part[]{
  const parts:Part[]=[];
  for(let i=1;i<guard.length;i++){
    const [x,z]=guard[i-1],[u,v]=guard[i];
    parts.push({x:(x+u)*.5,z:(z+v)*.5,y:.421,h:.842,w:Math.hypot(u-x,v-z)+.046,
      d:.206,ry:-Math.atan2(v-z,u-x),surface:'steel',fixed:true,color:'#9da5a2',breakaway:barrierBase.cabrillas+2+i});
  }
  parts.push({x:post[0],z:post[1],y:1.415,h:2.83,w:.112,d:.112,shape:'cylinder',surface:'steel',fixed:true,color:'#abb1ad'});
  return parts;
}
function parkApproach(f:Yard,slices:Slice[]){
  f.place(mouthX,mouthZ,roadHead);
  for(let i=1;i<profile.length;i++){
    const n=Math.ceil((profile[i].u-profile[i-1].u)/1.2);
    for(let k=0;k<n;k++){
      const a=crossSection(i,k/n),b=crossSection(i,(k+1)/n);
      const at=(row:typeof a,j:number):Point=>[row.u,row.y,row.left+(row.right-row.left)*j/6];
      for(let j=0;j<6;j++)f.quad(at(a,j),at(a,j+1),at(b,j+1),at(b,j),0x6a6862,7);
      for(const j of [0,6]){
        const [x,y,z]=at(a,j),[p,q,r]=at(b,j);
        f.quad([x,y,z],[p,q,r],[p,-.014,r],[x,-.014,z],0x544e47,7);
      }
    }
  }
  f.place();
  for(let i=1;i<guard.length;i++){
    const a=guard[i-1],b=guard[i];
    const w=f.face(...a,...b),n=Math.ceil(w/2.06);
    f.box(0,.084,.013,w,.127,.211,0xb7ae9c,1);
    const first=f.ids.length;
    const profile=[-.064,-.096,-.029,-.021,-.088,-.109,-.066];
    for(let k=1;k<profile.length;k++){
      const at=(s:number,j:number):Point=>[s*w*.5,.476+.052*j,profile[j]];
      f.quad(at(-1,k-1),at(1,k-1),at(1,k),at(-1,k),k<2||k===4?0x757e7e:0xaeb4ad,9);
    }
    for(let j=0;j<n;j++){
      const x=w*((j+.49)/n-.5);
      f.box(x,.467,.039,.096,.691,.113,steel,9);
      f.rod([x,.631,-.016],[x,.631,-.063],.024,0x535f64,9,.021,7);
    }
    claim(slices,barrierBase.cabrillas+2+i,first,f.ids.length);
    f.place();
  }
  f.place(mouthX,mouthZ,roadHead);
  paving(f,-.804,1.591,.228,3.169,stripe,white,6);
  paving(f,-.12,3.117,1.416,.119,stripe,white,6);
  f.place(...apron(3.043,-.063),roadHead);
  letters(f,true,stripe);
  sign(f,...post,roadHead+PI/2,true);
}

function bridgeWalk(f:Yard,mobile:boolean,slices:Slice[]){
  f.place(3065.75,388.16,spin);
  // The footway sits on the outboard side of the original cycle railing.
  f.box(-5.641,.037,2.018,2.053,.132,13.964,0xb7afa4,5);
  f.box(-6.756,.114,4.387,.223,.226,8.872,0xb6b0a7,1);
  const first=f.ids.length;
  for(let i=.044;i<8.88;i+=1.739){
    f.box(-6.756,.664,i,.064,.949,.072,0xe5e6db);
    f.box(-6.756,.254,i,.139,.058,.14,steel);
  }
  for(const y of [.387,.643,.884,1.128])
    f.rod([-6.756,y,.044],[-6.756,y,8.74],y>1?.044:.022,0xf4f3e8);
  claim(slices,barrierBase.cabrillas+2,first,f.ids.length);
  f.place(3065.75-2.1*sin(spin),388.16+2.1*cos(spin),spin);
  for(let i=-2;i<=2;i++)f.box(-6.665+i*.099,.508,8.448,.084,.071,1.926,0xa23d2b);
  for(const z of [7.749,9.147]){
    f.box(-6.665,.289,z,.382,.406,.078,0x443f3a);
    f.box(-6.897,.69,z,.069,.826,.07,0x443f3a);
  }
  for(let i=0;i<3;i++)f.box(-6.897,.764+i*.133,8.448,.068,.107,1.926,0xad4832);
  f.rod([-7.338,.065,9.948],[-7.338,.887,9.948],.205,0x495048,0,.231,10);
  f.rod([-7.338,.888,9.948],[-7.338,.894,9.948],.198,0x201c17,0,.198,10);
  // On the northern approach the bike path crosses the angled side road.
  f.place(3065.75,388.16,spin);
  for(const s of [-1,1]) for(let i=0;i<10;i++){
    const z=-17.22+i*.806;
    paving(f,-6.315+.177*(z+15)+s*.717,z,.308,.426,.144,white,6);
  }
  const x=-7.567,z=-8.555;
  cycleWarning(f,3065.75+cos(spin)*x-sin(spin)*z,388.16+sin(spin)*x+cos(spin)*z,spin+PI,mobile);
}

export function approach(f:Yard,mobile:boolean,slices:Slice[]=[]) {
  parkApproach(f,slices);
  bridgeWalk(f,mobile,slices);
  // Cabrilla, +Z towards Puebla. The bridge remains the datum for both
  // pedestrian crossings. Leave the eastern gate and pedestrian entry flush.
  f.place(3065.75,388.16,spin);
  for(const [a,b,x,w] of [[5.28,46.6,4.52,3.26],[5.28,16.98,-4.22,2.58],[30.9,46.6,-4.32,2.72]])
    paving(f,x,(a+b)/2,w,b-a,.091,white,5);
  for(const [a,b] of [[5.35,12.58],[17.74,46.6]]){
    paving(f,.02,(a+b)/2,.092,b-a,.035,0xece7da,6);
    for(const sign of [-1,1]) {
      if(sign===-1&&a>16)continue;
      paving(f,sign*2.995,(a+b)/2,.187,b-a,.096,0xcac1b2);
    }
  }
  for(let i=0;i<10;i++)paving(f,(i-4.5)*.546,14.934,.317,2.92,.036,white,6);
  paving(f,-1.342,12.889,2.58,.226,.034,white,6);
  for(const side of [-1,1])paving(f,side*3.561,14.91,.854,2.887,.096,0xc97961,1);

  // Pozoquebrao fans out before meeting Cabrilla. Clip the apron and
  // chequered kerbs at the through lane, including the obtuse corner.
  const phi=-.5213;
  const place=(x:number,z:number,rot=0):[number,number,number]=>[
    3057.84+x*cos(phi+spin)-z*sin(phi+spin),409.58+x*sin(phi+spin)+z*cos(phi+spin),phi+spin+rot,
  ];
  f.place(...place(0,0));
  const mouth=(v:number)=> (-2.887+sin(phi)*v)/cos(phi);
  const deck=(u:number,v:number,y:number,tint:number,coat:number)=>{
    const l=mouth(u),r=mouth(v);
    f.quad([-13.32,y,v],[r,y,v],[l,y,u],[-13.32,y,u],tint,coat);
  };
  deck(-3.682,3.682,.086,0x716c67,7);
  f.quad([-22.31,.026,2.212],[-13.32,.086,3.682],[-13.32,.086,-3.682],[-22.31,.026,-2.212],0x716c67,7);
  for(let i=0;i<9;i++)paving(f,-8.229,(i-4)*.789,2.727,.408,.096,white,6);
  paving(f,-4.914,1.642,.174,3.05,.097,white,6);
  letters(f,true);
  for(const s of [-1,1]) {
    const a=s*3.682,b=s*5.82;
    deck(Math.min(a,b),Math.max(a,b),.105,white,5);
    paving(f,-8.229,s*4.344,2.717,.782,.111,0xcf8e7e);
    paving(f,-11.505,s*3.774,3.549,.188,.124,0xd3cabb);
  }
  inset(f,-6.49,4.21);
  inset(f,-8.82,5.28);
  sign(f,...place(-6.457,4.024,PI/2),true);
  sign(f,...place(-10.511,4.071,PI/2));
  sign(f,...place(-6.12,-4.212,-PI/2));
  sign(f,3065.75+cos(spin)*3.47-sin(spin)*16.86,388.16+sin(spin)*3.47+cos(spin)*16.86,spin);
  mast(f,...place(-7.015,-4.68,PI/2),mobile);
  mast(f,...place(-12.72,5.201,-PI/2),mobile);
  mast(f,3065.75+cos(spin)*5.428-sin(spin)*24,388.16+sin(spin)*5.428+cos(spin)*24,spin+PI,mobile);
  f.place();
}
