import * as T from 'three';
import type {Part} from '../city';
import {Yard} from './puebla';
import {bake,fixture,groupAt,macadam} from './mercoguadiana-kit';
import {lens,stone,zinc,type Spray} from './avenidas-acabados';

// Western splitter at the health centre. The surveyed carriageways in
// valle.json diverge substantially here. Keep the two kerbs independent.
const origin={x:3123.67,z:115.34,yaw:0};
const {sin,cos,PI,atan2,hypot}=Math;
const tau=2*PI,iron=0x464c47,steel=0x919896,white=0xf5ecd9,red=0xb44035;
type Pair=[number,number];
const rails:Pair[][]=[
 // The incoming road is 8.6 metres wide up to the fork. Set both
 // returns behind that full-width apron before following the two kerbs.
 [[-61.9,-7.88],[-57.317,-7.655],[-54.329,-5.684],[-50.71,-5.92],[-47.62,-6.14]],
 [[-44.45,-6.42],[-35.24,-7.12],[-28.4,-7.64],[-23.34,-8.01],[-20.6,-8.81],[-18.95,-10.16],[-16.85,-13.93],[-14.3,-19.42]],
 [[-62.114,1.735],[-57.211,1.992],[-54.629,.942],[-51.36,1.52],[-41.31,4.114]],
 [[-37.3,5.13],[-28.28,7.445],[-23.05,8.781],[-20.15,9.538],[-18.41,10.529],[-17.42,11.67],[-16.61,14.61],[-16.28,19.86]],
 [[-16.04,23.494],[-15.46,31.33],[-14.76,41.08]],
];
const islands:Pair[][]=[
 [[-43.98,-1.616],[-43.58,-1.849],[-24.12,-3.04],[-21.08,-3.37],[-20.47,-2.678],[-20.84,2.725],[-21.41,3.319],[-43.61,-1.188]],
 [[-1.42,-20.4],[4.51,-20.34],[3.1,-28.528],[2.665,-28.84],[2.15,-28.461]],
 [[20.58,-1.996],[20.7,4.782],[39.88,4.642],[40.17,4.154],[39.91,3.73],[21.21,-2.168]],
 [[-8.133,20.441],[.026,20.635],[-9.66,39.14],[-10.31,39.643],[-10.59,39.27]],
];
const markers:Pair[]=[[-44.468,-1.736],[-39.47,-1.892],[-34.34,-2.204],[-29.45,-2.573],[-24.53,-2.87],
 [-36.5,.015],[-30.36,1.287],[-24.34,2.457],[-21.468,2.778],[2.62,-28.04],[38.84,4.138],[-9.904,38.177]];
const lights=[
 [-53.43,-6.754,-.078],[-20.87,-9.6,-.078],[-34.86,6.451,PI+.251],[-18.49,11.84,PI+.625],
 [-15.76,38.44,-1.649],[-15.062,-24.64,-2.709],[21.84,-11.42,.385],[23.74,11.628,3.06],
];
const signs=[
 [-28.084,-1.453,-1.368,'arrow'],[-21.978,1.82,-1.351,'yield'],[-23.316,-1.468,1.714,'direction'],
 [-28.128,8.107,-1.94,'yield'],[2.676,-25.1,-.114,'arrow'],[31.934,3.749,1.704,'arrow'],
 [-7.36,32.167,2.85,'arrow'],[-5.58,21.271,2.906,'yield'],
] as const;
const boardWidth=6.125,boardHeight=2.211,first=-34.47,base=-12.569,angle=-.278;
const wallPoint=(x:number,z=0):Pair=>[first+x*cos(angle)-z*sin(angle),base+x*sin(angle)+z*cos(angle)];
const step=6.451;

export function ex209Solids():Part[]{
 const parts:Part[]=[];
 function pole(x:number,z:number,r:number,h:number){
  parts.push({...fixture(origin,x,z,r*2,r*2,h),shape:'cylinder'});
 }
 for(const line of rails)for(let k=1;k<line.length;k++){
  const [x,z]=line[k-1],[u,v]=line[k];
  parts.push(fixture(origin,(x+u)/2,(z+v)/2,hypot(u-x,v-z)+.019,.043,1.058,atan2(z-v,u-x)));
 }
 for(const [x,z] of lights)pole(x,z,.097,7.748);
 for(const [x,z] of signs)pole(x,z,.046,2.306);
 for(let i=0;i<4;i++)for(const d of [-1,1]){
  const [x,z]=wallPoint(step*i+d*2.39,-.159);
  pole(x,z,.068,6.107);
 }
 return parts;
}

function railing(f:Yard,mobile:boolean){
 for(const line of rails)for(let k=1;k<line.length;k++){
  const length=f.face(...line[k-1],...line[k]);
  // The concrete footing is on the outer side of each lane. Straight
  // sections break at the clinic gate and at pedestrian crossings.
  const back=line[0][1]<0?-1:1;
  f.box(0,.065,0,length,.131,.179,0xafa896,macadam);
  f.box(0,1.016,0,length+.018,.034,.038,iron,zinc);
  f.box(0,.175,0,length,.021,.029,iron,zinc);
  const count=Math.ceil(length/1.351),w=length/count;
  for(let i=0;i<=count;i++){
   const x=i*w-length*.5;
   f.box(x,.552,0,.026,.923,.035,iron,zinc);
   if(i===count)continue;
   const mid=x+.5*w;
   for(const d of [-1,1]){
    f.rod([x,.59+.414*d,.01*d],[x+w,.59-.414*d,.01*d],.012,iron,zinc,.012,4);
   }
   if(!mobile){
    for(let j=0;j<8;j++){
     const a=j*PI*.25,b=a+PI*.25;
     f.rod([mid+.055*cos(a),.59+.055*sin(a),0],[mid+.055*cos(b),.59+.055*sin(b),0],.011,iron,zinc,.011,4);
    }
   }
  }
  if(back>0&&line[0][0]<-20)f.box(0,.043,1.763,length,.081,3.36,0xbfb5a4,stone);
 }
 f.place();
}

function median(f:Yard){
 function chipped(x:number,w:number,h:number,col:number){
  f.box(x,h*.5+.024,0,w-.006,h,.231,col,macadam);
  for(let k=0;k<3;k++){
   const u=x+(f.random()-.5)*w*.79;
   f.box(u,h+.026,(f.random()-.5)*.167,.013+f.random()*.074,.0022,.016+f.random()*.041,0x988875);
  }
 }
 for(const path of islands){
  f.place();f.prism(path.flat(),.023,.119,0x818b5d,macadam);
  let j=0;
  for(let k=0;k<path.length;k++){
   const l=f.face(...path[k],...path[(k+1)%path.length]);
   const n=Math.max(1,Math.round(l/.721));
   for(let i=0;i<n;i++)chipped((i+.5)*l/n-l*.5,l/n,.113,j++%2===0?red:white);
  }
 }
 // The existing roundabout is kept intact. Fit the red and white facing
 // over its stone lip rather than resurfacing the driving ring.
 f.place();
 const arc=(a:number,r:number,y:number):[number,number,number]=>[cos(a)*r,y,sin(a)*r];
 for(let j=0;j<82;j++){
  const a=j*tau/82,b=a+tau/82-.00074,col=j%2===0?red:white;
  f.quad(arc(a,10.367,.045),arc(b,10.367,.045),arc(b,10.311,.331),arc(a,10.311,.331),col,macadam);
  f.quad(arc(a,10.311,.331),arc(b,10.311,.331),arc(b,10.004,.331),arc(a,10.004,.331),col,macadam);
 }
 for(const [x,z] of markers){
  f.rod([x,.056,z],[x,.782,z],.081,0x217456,zinc,.069,9);
  for(const y of [.435,.629])f.rod([x,y,z],[x,y+.065,z],.081,0xf5eed8,0,.081,9);
 }
 for(let k=0;k<9;k++){
  const x=-43.94+k*2.544;
  f.place(x,-2.247-.071*(x+44),.59);
  f.box(0,.089,0,.247,.006,.797,white,macadam);
 }
 f.place();
}

function traffic(f:Yard){
 const blue=0x1862ab;
 for(const [x,z,yaw,kind] of signs){
  f.place(x,z,-yaw);
  const top=kind==='direction'?1.32:kind==='arrow'?1.819:2.365;
  f.rod([0,.058,0],[0,top,0],.038,steel,zinc,.035,8);
  for(const y of [top-.195,top-.036])f.box(0,y,-.015,.145,.047,.093,iron,zinc);
  if(kind==='arrow'){
   f.lift=-.456;
   for(const [d,r,color] of [[.023,.413,steel],[.065,.402,white],[.078,.384,blue]]){
    f.rod([0,2.082,d],[0,2.082,d+.024],r,color,0,r,28);
   }
   f.rod([-.162,2.268,.115],[.151,1.94,.115],.046,white,0,.046,5);
   f.box(.071,1.94,.115,.231,.069,.021,white);
   f.box(.157,2.022,.115,.065,.232,.021,white);
   f.lift=0;
  }else if(kind==='yield'){
   for(const [r,d,col] of [[.543,.048,steel],[.536,.062,0xcc3f34],[.368,.076,white]]){
    f.quad([0,2.255-r,d],[.866*r,2.255+.5*r,d],[-.866*r,2.255+.5*r,d],[0,2.255-r,d],col);
   }
  }else{
   f.box(0,1.231,0,1.693,.344,.076,steel,zinc);
   f.panel(0,1.231,.043,1.609,.269,0x496b63);
   f.panel(-.603,1.231,.051,.244,.034,white);
   for(const d of [-1,1])f.rod([-.733,1.231,.061],[-.621,1.231+.081*d,.061],.017,white,0,.017,4);
   f.panel(.244,1.231,.051,.866,.076,ivoryTone);
  }
 }
 for(const [x,z,a] of lights){
  f.place(x,z,a);
  f.rod([0,.04,0],[0,.481,0],.141,iron,zinc,.121,8);
  f.rod([0,.431,0],[0,7.42,0],.088,steel,zinc,.045,7);
  for(let k=0;k<7;k++){
   const p=(j:number):[number,number,number]=>[0,7.42+1.39*sin(j*PI/14),1.39*(1-cos(j*PI/14))];
   f.rod(p(k),p(k+1),.044,steel,zinc,.044,6);
  }
  f.box(0,8.798,1.71,.327,.137,.743,iron,zinc);
  f.box(0,8.713,1.796,.251,.051,.504,0xffe6c6,lens);
 }
 f.place();
}
const ivoryTone=0xffeed0;

function art(ctx:CanvasRenderingContext2D,id:number){
 const bg=['#208a87','#f3eedc','#d6e5e3','#3181a6','#a9b5b4','#fbefe4','#543968','#263e46'][id];
 const paper='#fff7e2',ink='#1b3544';
 const title=['Bruma','TIERRA','EQUILIBRIO','Aguaclara','Álamo','Vía Oeste','La Violeta','TALLER 14'][id];
 const line=['Color para exteriores','MAQUINARIA AGRÍCOLA','PILATES   /   YOGA','Clínica dental','INTERIORES','Selección de vehículos','Flores de temporada','Mecánica y neumáticos'][id];
 const dark=[1,2,4,5].includes(id),font=dark?ink:paper;
 const accent=['#ffdb68','#47764a','#c36750','#dc604e','#f9ecc9','#bf342b','#dbadad','#efb044'][id];
 function rect(x:number,y:number,w:number,h:number,c:string){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 function circle(x:number,y:number,r:number,c:string){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
 function path(c:string,w:number,...points:Pair[]){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
  ctx.stroke();
 }
 rect(0,0,512,184,bg);
 if(id===0||id===4){
  rect(342,0,170,184,id===0?'#ead9b5':'#e5e2dc');
  for(const j of [0,1,2]){
   rect(357+j*56,17,38,95,ink);rect(361+j*56,21,30,87,'#85a5ac');
   rect(374+j*56,21,3,87,paper);rect(361+j*56,69,30,3,paper);
  }
  rect(342,119,170,65,'#88705a');
  if(id===0){
   rect(304,85,91,78,ink);rect(299,80,101,12,paper);rect(310,109,80,27,accent);
  }else{
   rect(326,92,155,52,'#58635c');rect(330,120,146,34,'#364345');rect(346,97,32,28,accent);
   rect(402,97,41,28,'#b66f4c');
  }
 }else if(id===1){
  path(ink,15,[328,113],[399,26],[471,81]);path(accent,6,[337,116],[400,38],[469,91]);
  rect(312,94,89,29,accent);rect(356,68,31,34,ink);
  for(const x of [331,380]){circle(x,128,19,ink);circle(x,128,8,accent)}
  path(ink,12,[467,75],[483,109],[457,117]);
 }else if(id===2){
  circle(416,93,76,'#b3c9b8');
  circle(395,51,13,ink);
  path(ink,9,[346,82],[396,77],[455,47]);
  path(ink,13,[396,71],[414,107],[380,139]);
  path(ink,12,[412,103],[477,137]);
  path(accent,5,[335,148],[484,148]);
 }else if(id===3){
  circle(420,92,74,'#9ccfce');circle(420,82,52,paper);circle(420,62,54,bg);
  circle(447,43,9,accent);circle(460,26,4,paper);
 }else if(id===5){
  path(ink,6,[290,108],[306,83],[344,77],[382,51],[433,51],[461,81],[487,91],[487,114],[291,114]);
  path(accent,6,[334,78],[450,78]);for(const x of [327,453]){circle(x,113,22,ink);circle(x,113,12,paper)}
 }else if(id===6){
  for(let j=0;j<7;j++){
   const a=j*tau/7;
   circle(420+41*cos(a),92+41*sin(a),29,j%2?'#aa6984':'#e8c1be');
  }
  circle(420,92,24,'#dfa449');
 }else{
  circle(420,87,72,'#122028');circle(420,87,49,'#719099');circle(420,87,35,ink);
  for(let i=0;i<7;i++)path(paper,7,[420,87],[420+44*cos(i*tau/7),87+44*sin(i*tau/7)]);
  circle(420,87,13,accent);
 }
 ctx.fillStyle=font;ctx.font=id===6?'italic bold 51px Georgia':'bold 54px Arial';
 ctx.fillText(title,22,78,id===5?247:282);
 ctx.font='bold 20px Arial';ctx.fillText(line,24,112,267);
 rect(23,129,66,5,accent);
 ctx.fillStyle=font;ctx.font='bold 13px Arial';ctx.fillText(id%2?'PUEBLA DE LA CALZADA':'MONTIJO',24,159);
}

function hoardings(group:T.Group,f:Yard,mobile:boolean){
 const canvas=typeof document==='undefined'?undefined:document.createElement('canvas');
 const scale=mobile?.5:1;
 if(canvas){canvas.width=2048*scale;canvas.height=368*scale}
 const ctx=canvas?.getContext('2d');
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];
 for(let i=0;i<4;i++){
  f.place(...wallPoint(step*i),angle);
  for(const d of [-1,1]){
   f.box(d*2.39,3.043,-.159,.078,6.086,.109,iron,zinc);
   f.box(d*2.39,.31,-.159,.241,.614,.228,0x958c7a,macadam);
   f.rod([d*2.39,.091,-1.87],[d*2.39,4.992,-.166],.047,iron,zinc);
  }
  for(let j=0;j<2;j++){
   const id=i+4*j,y=5.121-j*2.413,w=boardWidth*.5,h=boardHeight*.5;
   f.box(0,y,-.036,boardWidth+.109,boardHeight+.118,.117,iron,zinc);
   for(const d of [-1,1]){
    f.box(0,y+d*(h+.034),.039,boardWidth+.076,.063,.078,steel,zinc);
    f.box(d*(w+.027),y,.038,.049,boardHeight,.077,steel,zinc);
   }
   if(!ctx){f.panel(0,y,.034,boardWidth,boardHeight,id%2?white:0x327c75);continue}
   ctx.save();ctx.scale(scale,scale);ctx.translate(512*i,184*j);
   ctx.beginPath();ctx.rect(0,0,512,184);ctx.clip();art(ctx,id);ctx.restore();
   const k=pos.length/3;
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    pos.push(...f.point((u-.5)*2*w,y+(v-.5)*2*h,.035));
    uv.push((i+.005+.99*u)/4,(1-j+.009+.982*v)/2);
   }
   idx.push(k,k+1,k+2,k,k+2,k+3);
  }
 }
 f.place();
 if(canvas&&ctx){
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const material=new T.MeshLambertMaterial({map:tex,emissiveMap:tex,emissive:0x60574a});
  const mesh=new T.Mesh(geo,material);mesh.name='Ocho carteles · Vegas Bajas';group.add(mesh);
 }
}

export function ex209(mobile:boolean,canopy:T.Texture):T.Group[]{
 const group=groupAt('EX-209 · Centro de Salud',origin),f=new Yard();
 railing(f,mobile);median(f);traffic(f);hoardings(group,f,mobile);
 const shrubs:Spray[]=[];
 for(const [x,z,h] of [[-18.7,-20.2,5.441],[-31.4,-21.6,6.972],[-35.69,-19.67,6.408],[-16.56,-27.65,4.32]]){
  f.rod([x,.064,z],[x,h*.911,z],.191,0x81685a,0,.081,7);
  for(let j=0;j<3;j++){
   const a=j*2.38+x;
   f.rod([x,h*.41,z],[x+cos(a),h*.836,z+sin(a)],.074,0x695947,0,.036);
   shrubs.push([x+cos(a),h*.832,z+sin(a),4.635,4.917,4.051,a,j===1?0xc0ad76:0xb8c581]);
  }
 }
 bake(group,f,shrubs,canopy,mobile);
 return [group];
}
