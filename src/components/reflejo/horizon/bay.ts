import { basin } from '../geography';
import { finish, random, turn, type Point } from './batch';
import { Frame } from './frame';
import type { Scenery } from './land';

const limestone=0xb3a38b, coping=0xc4b49b, iron=0x423e34, salt=0x8e958d;
const bolt=0x727164, rope=0xa49273, rust=0x6f4930;
const sides=[-1,1] as const;
const bracket=.038;

/** A swept round ring in the face of the wall. Normals follow the curved
 * pipe; the texture and burnishing remain unbroken at the join. */
function hoop(f:Frame, diameter:number, gauge:number, depth:number, ink:number,
              segments:number,lean=0,cover=turn,start=0) {
  const rad=diameter*.5-gauge;
  const u=Math.cos(lean),v=Math.sin(lean);
  f.b.grid(segments,6,(i,j)=>{
    const a=turn*j/6, b=start+cover*i/segments;
    const r=rad+gauge*Math.cos(a);
    const y=r*Math.sin(b),z=gauge*Math.sin(a);
    return [f.p(r*Math.cos(b),y*u-z*v,depth+z*u+y*v),ink,.72+.24*Math.cos(a)];
  },finish.metal);
}

function rung(f:Frame){
  const step=.298;
  for(const s of sides) {
    const x=.254*s;
    f.beam([x,-1.62,.224],[x,-.106,.224],.024,salt,finish.metal,.024,8,true);
    for(const y of [-.126,-.765,-1.36]) {
      f.beam([x,y,.04],[x,y,.227],.027,bolt,finish.metal,.027,6);
      f.box(x,y,.069,.168,.126,.024,iron,finish.metal);
      for(const q of sides)f.beam([x+.056*q,y,.075],[x+.056*q,y,.103],.014,salt,finish.metal,.014,6,true);
    }
    const a=f.at(x,-.107,.145,Math.PI*.5);
    hoop(a,.204,.023,0,salt,9,0,Math.PI);
  }
  for(let i=0;i<5;i++){
    const y=-.231-i*step;
    f.beam([-.244,y,.222],[.244,y,.222],.026,bolt,finish.metal,.026,7);
    f.beam([-.198,y,.222],[.198,y,.222],.031,i%2?0x9b702a:0xc3994f,finish.metal,.031,7);
  }
}

function staple(f:Frame) {
  f.box(0,0,.063,.149,.143,.041,iron,finish.metal);
  f.beam([0,0,.068],[0,0,.133],.024,bolt,finish.metal,.03,8,true);
  for(const s of sides)for(const d of sides)
    f.beam([s*.048,d*.048,.075],[s*.048,d*.048,.096],.011,salt,finish.metal,.012,6,true);
  hoop(f.at(0,-.071,0),.171,.016,.112,0x645546,12,-.213);
}

function weep(f:Frame) {
  f.panel(0,-.775,.041,.991,1.121,limestone,finish.drain,.52);
  const a=f.at(0,-.468,0);
  a.beam([0,0,.036],[0,0,.092],.181,rust,finish.metal,.188,14,true);
  a.beam([0,0,.091],[0,0,.169],.139,iron,finish.metal,.132,16,true);
  a.beam([0,0,.168],[0,0,.171],.111,0x111513,finish.shade,.111,14,true);
  a.b.near(()=>{
    hoop(a,.268,.012,.17,rust,14);
    for(let i=0;i<6;i++) {
      const t=turn*i/6, x=.161*Math.cos(t), y=.161*Math.sin(t);
      a.beam([x,y,.084],[x,y,.108],.012,bolt,finish.metal,.012,6,true);
    }
    for(const d of [-.058,.0,.058]){
      const r=Math.sqrt(.103**2-d*d);
      a.beam([d,-r,.172],[d,r,.172],.0076,0x40372d,finish.metal,.0076,5);
    }
  });
}

function fender(f:Frame,compact:boolean) {
  const tire=0x4a4b4b;
  // Half-sunken lorry casing with two beads and a faded rubbing band.
  const profile=[
    [.188,-.092],[.25,-.11],[.31,-.096],[.353,-.068],[.36,0],
    [.354,.062],[.324,.092],[.25,.112],[.197,.097],[.185,.071],[.188,-.092],
  ];
  f.b.grid(compact?15:23,profile.length-1,(i,j)=>{
    const t=i*turn/(compact?15:23),[r,z]=profile[j];
    return [f.p(r*Math.cos(t),r*Math.sin(t),.163+z),j===6?0x676863:tire,.81+.18*Math.sin(t)+.09*z];
  },finish.shade);
  for(const s of sides){
    const x=s*.202;
    const n:Point[]=[[s*.27,.452,.105],[x,.311,.183],[s*.197,.214,.277],
      [s*.136,.118,.249],[s*.131,.103,.119],[s*.202,.216,.051],[s*.27,.452,.105]];
    for(let i=1;i<n.length;i++)f.beam(n[i-1],n[i],.016,rope,finish.canvas,.016,5);
    f.beam([s*.27,.452,.039],[s*.27,.452,.135],.024,iron,finish.metal,.034,7,true);
  }
}

/** A small number of true shell profiles cast their own silhouettes on the
 * tide band. The rest of the calcified sea life is shaded on the wall. */
function shells(f:Frame,seed:()=>number,compact:boolean) {
  const count=compact?5:10;
  for(let i=0;i<count;i++){
    const x=(seed()-.5)*.51,y=(seed()-.5)*.127;
    const rad=.015+seed()*.022;
    const h=.029+.037*seed();
    const tx=x+rad*(seed()-.5);
    f.beam([x,y,.028],[tx,y+.007,h+.026],rad,i%2?0x5e5a48:0x736852,finish.masonry,rad*.66,5);
    f.beam([tx,y+.007,h+.023],[tx,y+.008,h+.037],rad*.721,i%3?0xb7af97:0xc9be9e,finish.masonry,rad*.384,6,true);
  }
}

function edge(f:Frame,length:number,ladder:number,compact:boolean,seed:number){
  const next=random(seed);
  const a=-length*.5;
  f.panel(0,-.897,bracket,length,1.61,limestone,finish.quay,.63);
  const pieces=Math.ceil(length/1.94);
  const w=length/pieces;
  for(let i=0;i<pieces;i++){
    const x=a+(i+.5)*w;
    const lip=.061+.022*next();
    const y=-.086-next()*.013;
    const s=f.at(x,y,lip-.072);
    s.box(0,0,0,w-.008,.151,.144,coping,finish.quay,.85);
    s.quad([-w*.5,.075,.069],[w*.5,.075,.069],[w*.5,.087,.043],[-w*.5,.087,.043],
      coping,finish.quay);
  }
  f.b.near(()=>rung(f.at(ladder,0,0)));
  for(let i=0;i<5;i++){
    const x=a+(i+.5)*length/5.+(next()-.5)*1.78;
    if(Math.abs(x-ladder)<1.49)continue;
    if(i===1||i===4)weep(f.at(x,0,0));
    else fender(f.at(x,-.697-.108*next(),0),compact);
  }
  f.b.near(()=>{
    for(let i=0;i<6;i++) {
      const x=a+(i+.7)*length/6.;
      if(Math.abs(x-ladder)>.9)staple(f.at(x,-.321,0));
      shells(f.at(x-.41,-.786+next()*.12,0),next,compact);
    }
  });
}

/** These are vertical faces only. No breakwaters, rocks, ledges or hidden
 * volumes obstruct the open, swimmable basin or extend above the quay. */
export function innerBay({build,compact,edges}:Scenery) {
  const {x,near}=basin;
  const length=edges.south-near;
  for(const s of sides) {
    build('Bocana del puerto · '+(s===1?'Levante':'Poniente'),b=>{
      const z=near+length*.5;
      const frame=new Frame(b,x*s,0,z,-s*Math.PI*.5);
      edge(frame,length,(143-z)*s,compact,9814+s*347);
    }).userData.near=31;
  }
  const span=x*.5;
  for(let i=0;i<4;i++) {
    build('Cantil del faro · '+(i+1),b=>{
      const u=(i+.5)*span-x;
      const frame=new Frame(b,u,0,near);
      edge(frame,span,i%2?-6:6,compact,75157+i*72);
    }).userData.near=31;
  }
}
