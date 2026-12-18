import type { Group } from 'three';
import { Joinery, chrome, ivory, stock, flat } from './interiors-shared';
import { hedge } from './foliage';
import type { Workshop } from './studio';
import type { XYZ } from './vehicles-kit';

const chalk='#eee7d9', ink='#333334', chestnut='#a56642', gold='#d89853';
const { PI, sin, cos }=Math;

/** Cassette awning mounted on a cantilevered pergola. Each spring arm folds in the same inclined plane as the cloth. */
function shade(s:Workshop,p:Group) {
  const centre=s.group(p,-.627,2.973,-1.842);
  centre.rotation.x=.175;
  const wall=new Joinery(s,'noa/cassette');
  const roller:[number,number,number]=[0,0,PI/2];
  const white=wall.finishPaint('white/alu',.306,.326);
  wall.block([0,.021,-.085],[6.219,.244,.306],chalk,white,.073);
  wall.block([0,-.018,.055],[6.064,.149,.054],ink);
  wall.pipe([0,.008,.089],.072,6.052,'#57504d',wall.matte,roller);
  wall.block([0,-.071,.029],[5.995,.029,.08],'#ffe7ae',wall.lit);
  for(const d of [-1,1]){
    wall.block([3.074*d,.019,-.017],[.131,.241,.359],ivory,white,.053);
    for(const y of [-.04,.077]) wall.pipe([d*3.118,y,.058],.018,.025,chrome,wall.brass,roller);
  }
  wall.attach(centre,true);
  const canopy=new Joinery(s,'noa/awning');
  const canvas=stock(s,'awning','linen');
  // Tailored canvas, slight catenary sag and welded seams.
  const cloth=(u:number,v:number):XYZ=>[(u-.5)*5.928,.064-.029*sin(PI*v)+.003*cos(u*PI*32)*sin(v*PI*3),v];
  canopy.patch(canvas,48,8,cloth,false,'#374652');
  for(const u of [.005,.338,.663,.995])
    canopy.patch(canvas,1,6,(a,v)=>{const [x,y,z]=cloth(u+a*.002,v);return [x,y+.003,z]},false,'#736d5f');
  const textile=canopy.attach(centre,true);
  textile.position.z=.105;
  const trim=new Joinery(s,'noa/rail');
  trim.block([0,-.037,.032],[6.164,.216,.146],chalk,white,.058);
  trim.block([0,-.099,.098],[6.016,.013,.019],chrome,trim.brass);
  trim.block([0,-.147,.052],[5.921,.015,.039],'#fff4d7',trim.lit);
  for (const d of [-1,1]){
    trim.block([3.05*d,-.029,.025],[.047,.18,.16],ivory,white,.022);
    trim.pipe([d*3.065,-.041,.051],.014,.038,chrome,trim.brass,roller);
    trim.pipe([d*2.85,-.094,-.054],.069,.102,chrome,trim.brass);
  }
  const rail=trim.attach(centre,true);
  // Two equal links hinge about the midpoint of the extension. Length never changes.
  const half=1.566;
  const arms=[-1,1].map((d,j)=>[0,1].map(k=>{
    const bar=new Joinery(s,'noa/link'+j+k);
    bar.block([0,0,half*.5],[.092,.078,half],chalk,white,.024);
    bar.block([0,-.04,half*.5],[.041,.006,half-.16],chrome,bar.brass);
    bar.pipe([0,0,0],.066,.084,ivory,white);
    bar.pipe([0,-.046,0],.038,.016,chrome,bar.brass);
    bar.pipe([0,-.06,0],.013,.018,ink);
    bar.pipe([0,.003,half],.049,.087,ivory,white);
    const arm=bar.attach(centre,true);
    arm.position.y=-.078-k*.036;
    return {arm,d,k};
  }));
  let age=0,last=0;
  s.turns.push(t=>{
    const delta=Math.min(.05,Math.max(0,t-last));
    last=t;
    age=Math.max(0,Math.min(1,age+delta*(s.action('toldos-noa')>.46?.57:-.57)));
    const extend=.207+2.86*(.5+.5*cos(age*PI));
    textile.scale.z=extend;
    rail.position.z=.105+extend;
    const angle=Math.acos((extend-.055)/(2*half));
    for (const pair of arms)for(const {arm,k,d} of pair){
      arm.position.z=.105+k*(extend-.055)*.5;
      arm.position.x=(2.85-k*half*sin(angle))*d;
      arm.rotation.y=(2*k-1)*angle*d;
    }
  });
}

function seating(s:Workshop,p:Group,index:number,w:number,x:number,z:number,yaw:number) {
  const chair=new Joinery(s,'noa/teak'+index);
  const cushion=stock(s,'noa/seat','linen');
  const rect=(y:number,z:number,depth:number,thickness:number,color:string)=>{
    chair.block([0,y,z],[w,thickness,depth],color,chair.matte,.008);
  };
  rect(.32,0,.994,.065,chestnut);
  for(const d of [-1,1]) {
    const x=(w/2-.055)*d;
    for(const v of [-1,1])chair.block([x,.31,.422*v],[.076,.623,.078],chestnut,chair.matte,.009);
    chair.block([x,.617,0],[.103,.058,1.008],chestnut,chair.matte,.012);
    for(let i=0;i<20;i++)chair.block([x,.466,-.37+.039*i],[.042,.265,.022],i%2?'#bb9d72':'#d7aa71');
  }
  const back=([0,1].map(i=>[-w/2+.065+i*(w-.13),.836,-.546])) as XYZ[];
  for(const [x,y,z] of back)chair.block([x,.58,z+.052],[.065,y-.342,.065],chestnut,chair.matte,.006,[-.186,0,0]);
  rect(.833,-.54,.063,.078,chestnut);
  for(let i=0;i<3;i++)rect(.477+i*.114,-.458-i*.025,.041,.064,chestnut);
  const n=w>1.3?3:1;
  for(let i=0;i<n;i++){
    const width=(w-.169)/n;
    const cx=(i-(n-1)*.5)*width;
    chair.block([cx,.443,0],[width-.008,.193,.933],'#ebd9ba',cushion,.078);
    chair.block([cx,.744,-.291],[width-.006,.53,.208],'#e9dfcd',cushion,.094,[-.24,0,0]);
    chair.line(cushion,[[cx-.41*width,.432,.47],[cx,.432,.477],[cx+.41*width,.432,.47]],.006,9,false,'#c8af97');
    if((n===3&&i!==1)||index===1) {
      chair.block([cx+(i-1)*.102,.743,-.047],[.466,.467,.186],i===0?gold:'#425764',cushion,.085,[-.285,.073+i*.031,.284-i*.214]);
    }
  }
  const frame=chair.attach(p,true);
  frame.rotation.y=yaw;
  frame.position.set(x,0,z);
  s.shadow(p,x,.014,z,w*1.72,2.63,.88);
}

export function terrace(s:Workshop,p:Group) {
  const frame=new Joinery(s,'noa/pergola');
  const matte=frame.finishPaint('pergola',.387,.457);
  for(const x of [-3.592,2.338]){
    frame.block([x,1.529,-2.066],[.136,3.051,.146],ink,matte,.011);
    frame.block([x,.036,-2.066],[.24,.058,.259],ink,matte,.008);
    frame.block([x,3.014,-2.571],[.139,.17,1.259],ink,matte,.007);
  }
  for (const y of [2.77,3.033])frame.block([-.627,y,-2.098],[6.154,.128,.145],ink,matte);
  for(let j=0;j<27;j++)frame.block([-.627,3.069,-2.176-j*.047],[6.045,.049,.029],ivory);
  // Stock of rolled outdoor canvases with contrasting linings.
  for(const x of [-4.064,2.861]){
    frame.block([x,.082,-1.19],[.634,.158,1.384],ink,matte,.016);
    for(let i=0;i<5;i++){
      const h=1.289+.345*i,z=-.671-.265*i;
      frame.pipe([x,h*.5+.15,z],.119,h,['#9b683b','#955948','#f3c469','#ded2bd','#517664'][i]);
      frame.pipe([x,h+.15,z],.061,.012,'#42362e');
      frame.pipe([x,h+.055,z],.122,.094,chalk,frame.matte);
      frame.pipe([x,h*.314+.215,z],.12,.025,chalk,frame.matte);
    }
    s.shadow(p,x,.012,-1.28,1.668,3.76,.81);
  }
  frame.attach(p,true);
  shade(s,p);
  seating(s,p,0,2.812,-.854,-.784,-.059);
  seating(s,p,1,.926,-2.907,.563,1.067);
  seating(s,p,2,.926,1.456,.262,-1.21);
  const table=new Joinery(s,'noa/table');
  for(let i=0;i<9;i++)table.block([-.662,.428,.278+.109*i],[1.84,.041,.098],i%3?chestnut:'#a2774f',table.matte,.007);
  for(const d of [-1,1])for(const v of [-1,1])table.block([-.662+d*.829,.203,.724+v*.345],[.059,.405,.059],ink,matte);
  for(const d of [-1,1]){
    const x=-.617+d*.537;
    table.pipe([x,.47,.645],.149,.013,ivory,table.matte);
    table.pipe([x,.538,.645],.066,.127,ivory,table.matte,flat,1.23);
    table.pipe([x,.601,.645],.072,.009,'#4e3023');
    table.trim([x+.081,.544,.645],.041,.011,ivory,table.matte);
  }
  table.attach(p,true);
  s.shadow(p,-.67,.011,.743,3.515,2.526,.772);
  hedge(s,p,-.797,.451,.613,.137);
  hedge(s,p,2.21,0,-1.124,.594);
  hedge(s,p,-3.782,0,.625,.688);
}
