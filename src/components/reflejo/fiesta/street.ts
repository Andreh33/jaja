import * as T from 'three';
import {assembly,recycle} from '../pistas-formas';
import {lamps,red,ivory,brass,blue,teal,ink,sparkle,signs,enamel,type Batch,type Letters,type Sparks} from './lights';
import {site,track} from './site';
import {duckX,tau,type bumperRun} from './games';
import {arena,carousel,copies,ferris,kart} from './rides';
const {sin,cos,PI}=Math;
const palette=[red,teal,ivory,brass,blue];

function entrance(f:Batch,dots:Sparks,board:Letters){
 const z=23;
 for(const s of [-1,1]){
  const x=s*5;
  f.box(x,.45,z,1.2,.9,1.2,blue);
  f.box(x,3.54,z,.94,5.46,.92,teal);
  f.box(x,3.51,z+.47,.56,4.52,.04,blue);
  for(const a of [-1,1]){
   f.bar([x+a*.38,.87,z+.51],[x+a*.38,5.97,z+.51],.089,brass,8);
   for(let j=0;j<20;j++)dots.add(x+a*.35,1.06+j*.246,z+.62,lamps[j%2?1:4],.205);
  }
  for(const y of [.23,.86,1.06,5.78,6.12,6.97])f.box(x,y,z,1.13,.124,1.14,brass);
  f.box(x,6.54,z,1,1,1,red);
  f.put(new T.ConeGeometry(.921,1.39,4).rotateY(PI/4),x,7.77,z,blue);
  f.bar([x,8.35,z],[x,9.12,z],.05,brass);
  f.put(new T.SphereGeometry(.159,8,7),x,9.14,z,brass);
  dots.add(x,9.14,z+.12,lamps[0],.68);
 }
 f.box(0,5.744,z,9.32,1.2,.73,red);
 for(const side of [-1,1])board.add(0,5.74,z+side*.37,9.32,1.18,side<0?PI:0,'FERIA DE MONTIJO','#9c2933');
 for(let i=0;i<32;i++){
  const a=i/32,b=(i+1)/32;
  for(const h of [0,6.362]){
   const y=(t:number)=>h||3.655+1.482*sin(t*PI)**.56;
   const x=(t:number)=>8.97*t-4.485;
   f.bar([x(a),y(a),z],[x(b),y(b),z],.126,brass,6);
   for(const s of [-1,1])dots.add(x(a),y(a),z+.42*s,lamps[4],.276);
   if(!h)f.box(x(a),.5*(y(a)+5.155),z,.277,5.179-y(a),.15,teal);
  }
 }
 for(const a of [-1,1]){
  for(let j=0;j<12;j++){
   const k=j/12,t=(j+1)/12;
   f.bar([a*4.68*k,7.7-1.49*k,z],[a*4.68*t,7.7-1.49*t,z],.096,ivory,6);
   f.box(a*4.68*k,6.95-.68*k,z,.39,1.33-1.37*k,.28,j%2?red:ivory);
   dots.add(a*4.68*k,7.71-1.49*k,z+.115,lamps[0],.3);
  }
 }
 for(let i=0;i<9;i++){
  const a=i*tau/9;
  f.bar([.401*sin(a),7.183+.401*cos(a),z+.189],[1.06*sin(a),7.183+1.06*cos(a),z+.189],.167,brass,5,.008);
 }
 f.bar([0,7.183,z+.17],[0,7.183,z+.329],.512,blue,18);
 f.bar([0,7.183,z+.33],[0,7.183,z+.43],.359,ivory,18);
 for(let i=0;i<8;i++){
  const a=i*PI/4;
  f.bar([0,7.183,z+.435],[.317*sin(a),7.183+.317*cos(a),z+.435],.071,red,4,.002);
 }
 f.bar([0,7.183,z+.43],[0,7.183,z+.49],.093,brass,12);
 for(const depth of [-8,10,19]){
  for(const side of [-1,1])f.bar([7*side,0,depth],[7*side,5.817,depth],.082,blue,7);
  for(let i=0;i<24;i++){
   const y=(n:number)=>5.767-1.18*sin(PI*n/24),x=(n:number)=>-7+14*n/24;
   f.bar([x(i),y(i),depth],[x(i+1),y(i+1),depth],.021,ink,4);
   dots.add(x(i),y(i)-.07,depth,lamps[i%lamps.length],.321);
   if(i%2===0){
    const flag=new T.ConeGeometry(.239,.559,4).rotateZ(PI);
    f.put(flag,x(i)+.29,y(i+.5)-.28,depth,palette[i%5]);
   }
  }
 }
}
function booths(f:Batch,dots:Sparks,board:Letters){
 for(const side of [-1,1]){
  const color=side>0?red:teal;
  const x=side*12,z=14.5;
  f.box(x+1.94*side,1.7,z,.12,3.42,5.44,blue);
  f.box(x-1.69*side,.5,z,.59,1,5.48,color);
  f.box(x-1.73*side,1.008,z,.76,.103,5.61,brass);
  for(let i=0;i<12;i++){
   f.box(x,3.57,z-2.75+(i+.5)*5.5/12,4.28,.197,5.5/12,i%2?color:ivory);
   f.box(x-2.01*side,3.39,z-2.75+(i+.5)*5.5/12,.23,.341,5.5/12,i%2?color:ivory);
   dots.add(x-2.17*side,3.25,z-2.5+.451*i,lamps[i%2?1:4],.25);
  }
  for(const s of [-1,1]){
   f.box(x,1.72,z+s*2.7,4,3.44,.14,color);
   f.bar([x-2*side,.04,z+s*2.68],[x-2*side,3.54,z+s*2.68],.089,brass);
   f.box(side*13,1.124,-8.6+s*1.77,6.2,s<0?2.176:1,.16,side<0?red:teal);
   f.bar([side*13+s*2.84,.12,-6.85],[side*13+s*2.84,3.44,-6.85],.115,ivory);
   f.box(side*13+s*2.96,1.52,-8.6,.096,2.96,3.45,blue);
  }
  // Soft toys in the prize alcoves, outside the two sight lines.
  for(const s of [-1,1]){
   const u=side*12.69,v=z+1.86*s,h=side===1?1.27:2.33;
   f.box(u,h,v,.77,.081,1.08,ivory);
   const fur=s===1?0xf9aa5a:0xdf979f;
   const shape=(offset:number,y:number,d:number,r:number,c:number)=>{
    f.put(new T.SphereGeometry(r,8,6),u-side*offset,h+y,v+d,c);
   };
   shape(0,.334,0,.273,fur);shape(0,.733,0,.271,fur);
   shape(.218,.689,0,.115,ivory);shape(.318,.72,0,.036,ink);
   for(const a of [-1,1]){
    shape(.01,.925,a*.202,.107,fur);shape(.215,.797,a*.103,.039,ink);
    shape(.16,.152,a*.211,.129,fur);shape(.047,.418,a*.223,.117,fur);
   }
   for(let j=0;j<15;j++){
    const a=tau*j/15;
    dots.add(u+.41*side,h+.593+.55*cos(a),v+.457*sin(a),lamps[4],.222);
   }
  }
  // A readable prize board doubles as a landmark from the main arch.
  for(const s of [-1,1]){
   const edge=z+2.812*s;
   f.box(x,1.81,edge,3.63,2.77,.062,blue);
   for(const a of [-1,1]){
    f.box(x+a*1.632,1.81,edge,.073,2.56,.102,brass);
    f.box(x,1.81+a*1.246,edge,3.27,.065,.114,brass);
   }
   for(let j=0;j<3;j++){
    const y=2.57-j*.764;
    board.add(x,y,edge+.064*s,2.99,.558,s<0?PI:0,
     [side>0?'EL MARTILLO':'PATO DORADO','3 INTENTOS','HASTA 500 €'][j],j===2?'#932530':'#164357');
    for(const a of [-1,1])dots.add(x+a*1.632,y,edge+.094*s,lamps[4],.268);
   }
  }
  board.add(x-2.16*side,3.92,z,5.38,.748,-side*PI/2,side>0?'EL MARTILLO':'PATO DORADO');
  f.box(x-2.014*side,3.91,z,.23,.75,5.4,color);
  for(let i=0;i<16;i++){
   f.box(13*side-3.1+(i+.5)*6.2/16,3.58,-8.6,6.2/16,.17,4.04,i%2?ivory:color);
   dots.add(13*side-2.91+i*.392,2.76,-6.57,lamps[i%2?4:0],.23);
  }
  f.box(13*side,3.136,-6.681,6.14,.704,.14,color);
  board.add(13*side,3.146,-6.591,6.02,.68,0,side>0?'ALGODÓN DE AZÚCAR':'CHURROS');
  f.box(13*side,.56,-6.79,5.86,1.102,.584,color);
  f.box(13*side,1.13,-6.767,5.937,.092,.627,ivory);
  for(let i=0;i<9;i++){
   const cx=13*side+i*.535-2.14;
   if(side>0){
    f.bar([cx,1.18,-6.81],[cx,1.531,-6.81],.024,ivory);
    f.put(new T.SphereGeometry(.19,8,6).scale(1,1.48,1),cx,1.744,-6.81,i%2?0xffaaa0:0xa7ddf5);
   }else f.ring(cx,1.242,-6.78,.169,.049,brass,10);
  }
  for(let j=0;j<2;j++){
   const u=side*(8.7+j*3.1),v=-5.14;
   f.bar([u,.03,v],[u,1.08,v],.068,ink,8);
   f.bar([u,1.06,v],[u,1.135,v],.73,red,14);
  }
 }
 f.box(-13.8,1.51,14.5,.117,.834,5.248,teal);
 f.box(-13.56,1.194,14.5,.517,.102,5.24,ivory);
 f.bar([-10.52,1.088,14.5],[-10.52,1.257,14.5],.033,brass);
 f.put(new T.ConeGeometry(.084,.153,4),-10.52,1.321,14.5,red);
 board.add(-13.653,2.185,14.5,2.371,.389,PI/2,'PATO DORADO');
 f.box(-13.73,2.185,14.5,.124,.422,2.389,teal);
 for(let i=0;i<24;i++){
  const a=i/24*tau;
  f.bar([13.838,1.94+.415*cos(a),.413*sin(a)+14.5],
   [13.838,1.94+1.511*cos(a),1.983*sin(a)+14.5],.017,0x73223b,4,.171);
 }
 for(const s of [-1,1]){
  f.box(13.697,1.364,14.5+s*.947,.32,.271,.394,red);
  f.bar([13.659,1.451,14.5+s*.947],[13.659,2.46,14.5+s*.947],.056,brass);
  f.bar([13.659,2.317,14.5+s*.595],[13.659,2.317,14.5+s*1.3],.159,ivory);
 }
 f.box(13.71,2.132,14.5,.127,2.5,.45,ivory);
 for(let i=0;i<11;i++)f.box(13.64,1.18+i*.181,14.5,.04,.04,i%5?.21:.414,red);
 f.bar([13.58,2.984,14.5],[13.31,2.984,14.5],.26,brass,12,.31);
 f.bar([13.31,2.984,14.5],[13.29,2.984,14.5],.149,red,12);
}
function groundPlane(base:Batch){
 // Small pavers follow the same terrain samples as the surrounding park.
 for(let x=-32;x<=32;x+=4)for(let z=-22;z<=26;z+=4){
  const light=(x+z)%8===2;
  base.box(x,.019,z,4.005,.023,4.006,Math.abs(x)<8?(light?0xb89275:0xba997b):light?0x9e836f:0xa68975);
 }
 for(let i=-21;i<28;i++){
  for(const side of [-1,1])base.box(5.67*side,.036,i,.269,.012,.98,i%2?ivory:red);
 }
 for(let i=0;i<12;i++)base.box(-36-i*2.139,.021,-11,2.14,.025,5.6,0x9f846c);
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const x=side*(i*4.3+9.3),z=i%2?23:26;
  for(let j=0;j<4;j++){
   const angle=j*2.4,r=.51+.2*j;
   base.bar([x,0,z],[x+cos(angle)*r*.256,4.1,z+sin(angle)*r*.256],.13,0x654932,6,.067);
   base.put(new T.IcosahedronGeometry(1,1).scale(1.59,1.91,1.3),x+cos(angle)*r,3.6+sin(i*j*.94),z+sin(angle)*r,[0x485838,0x687746,0x5c7043,0x667248][j]);
  }
 }
}

export function fairground(small:boolean){
 const root=new T.Group();
 root.name='Vegas Bajas · Feria de Montijo';
 root.position.set(site.x,0,site.z);
 const light={value:0},clock={value:0},f=assembly(),dots=sparkle(),board=signs(light);
 const wheel=ferris(f,root,dots,light,clock,small),round=carousel(f,root,dots,light);
 entrance(f,dots,board);booths(f,dots,board);groundPlane(f);
 arena(f,dots,board);
 const signsMesh=board.build();if(signsMesh)root.add(signsMesh);
 const shell=enamel(f,'Paseo, casetas y atracciones',light,.27);
 // Match the park surface to the sector's elevation pass. Using untransformed
 // local coordinates keeps the joints and warm pools attached to the paving.
 const material=shell.material,base=material.onBeforeCompile;
 material.customProgramCacheKey=()=> 'fair-paving-1';
 material.onBeforeCompile=(shader,renderer)=>{
  base.call(material,shader,renderer);
  shader.vertexShader='varying vec3 vFiesta;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>
   vFiesta=position;`);
  shader.fragmentShader='varying vec3 vFiesta;\n'+shader.fragmentShader.replace(
   '#include <color_fragment>',`#include <color_fragment>
   if(vFiesta.y<.058){
    vec2 p=vFiesta.xz;
    vec2 tile=p*vec2(1.61,2.7);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 seam=abs(fract(tile)-.5);
    float tileID=fract(52.982*fract(dot(floor(tile),vec2(.06711,.005837))));
    float joints=max(smoothstep(.472,.5,seam.x),smoothstep(.458,.5,seam.y));
    float distanceFade=1.-smoothstep(5.,20.,length(vViewPosition));
    vec2 q=vec2(abs(p.x),p.y);
    float dStall=length(max(abs(q-vec2(12.,14.5))-vec2(2.,2.75),vec2(0.)));
    float dPost=length(max(abs(q-vec2(5.,23.))-.6,vec2(0.)));
    float dRide=vFiesta.x<0.?length(p-vec2(-20.,3.))-7.:
      length(max(abs(p-vec2(22.,3.))-vec2(10.,6.5),vec2(0.)));
    float ao=smoothstep(-.4,1.35,min(dRide,min(dPost,dStall)));
    float pool=(1.-smoothstep(0.,5.3,min(dRide,min(dPost,dStall))));
    diffuseColor.rgb*=(.55+.45*ao)*(.98+distanceFade*((tileID-.5)*.167-.32*joints));
    diffuseColor.rgb*=vec3(1.,.96,.89)+vec3(1.86,.795,.142)*pool*fairGlow;
   }`);
 };
 const bulbs=dots.build('Feria · Bombillas',light,clock);
 root.add(shell,bulbs);
 const cars=copies(kart(),6,'Coches de choque',light);root.add(cars);
 // One instanced mesh for all six helmeted drivers.
 const pilot=assembly();
 pilot.put(new T.SphereGeometry(.193,10,7).scale(1.47,1.63,.88),0,1.041,.31,0xb8c0c6);
 pilot.put(new T.SphereGeometry(.186,11,8),0,1.426,.27,ivory);
 pilot.put(new T.SphereGeometry(.17,10,7).scale(.98,.517,.681),0,1.429,.163,ink);
 for(const side of [-1,1]){
  pilot.bar([.207*side,1.203,.304],[.283*side,1.017,.152],.085,ivory,6,.067);
  pilot.bar([.283*side,1.017,.152],[.176*side,1.079,-.181],.072,0xb4c9d6,6,.052);
  pilot.put(new T.SphereGeometry(.066,7,5),.176*side,1.079,-.181,ink);
 }
 const drivers=copies(pilot,6,'Pilotos de la feria',light);root.add(drivers);
 const mat=new T.Matrix4(),d=assembly(),hammer=assembly();
 d.put(new T.SphereGeometry(.23,12,8).scale(.76,.71,1.13),0,0,0,0xffcb36);
 d.put(new T.SphereGeometry(.147,12,8),0,.193,.077,0xffce34);
 d.box(0,-.183,0,.142,.133,.375,brass);
 d.box(.11,.161,.186,.126,.069,.121,0xff7025);
 d.put(new T.SphereGeometry(.031,6,6),.142,.232,.088,ink);
 hammer.box(0,0,0,.23,.148,.483,0xf74f4f);
 const target=enamel(d,'Pato dorado',light,.94),slider=enamel(hammer,'Marcador de fuerza',light,.83);
 root.add(target,slider);
 return {root,update(t:number,night:number,energised:number,angle:number,spin:number,duckTime:number,height:number,run:ReturnType<typeof bumperRun>,playingCars=false){
  light.value=(.12+.88*night)*energised;clock.value=t;
  wheel(angle);round(spin,t);
  target.position.set(-13.39,1.455+.018*cos(8*t),14.5+duckX(duckTime));
  slider.position.set(13.46,1.157+height*1.482,14.5);
  for(const [i,p] of run.racers.entries()){
   mat.makeRotationY(p.angle).setPosition(track.x+p.x,.076,track.z+p.z);
   cars.setMatrixAt(i,mat);
   if(i||!playingCars)drivers.setMatrixAt(i?i-1:5,mat);
  }
  drivers.count=playingCars?5:6;
  drivers.instanceMatrix.needsUpdate=cars.instanceMatrix.needsUpdate=true;
 },dispose(){
  root.traverse(o=>{if(o instanceof T.Points){o.geometry.dispose();o.material.dispose()}});
  signsMesh?.material.map?.dispose();
  recycle(root);
 }};
}
