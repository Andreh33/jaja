import * as T from 'three';
import type { Workshop } from '../district/studio';
import { hedge, tree } from '../district/foliage';
import { finish, mural, plane } from '../district/surfaces';
import { finishes } from '../district/brand-catalog';
import { randomSequence } from '../district/street';
import { archive } from './archive';
const half=Math.PI*.5, tau=Math.PI*2;

// The camera can turn all the way to the pool. Keep the patio in the same coordinates
// as the joints of the cassette so the moving shadow is cast by the cloth itself.
export function patio(s:Workshop){
 const p=s.root,metal=s.metal('#343944',.292),white='#ebe8dd';
 const deck=finish(s,'limestone','#b9ac9d'),stucco=finish(s,'limestone','#fcf8f2');
 const wood=finish(s,'timber','#78452b');
 for(const m of [deck,stucco,wood])s.animatedPaint.add(m);
 s.box(p,0,-.17,-.33,26,.338,7.46,deck);
 s.box(p,0,-.17,11.98,26,.338,7.44,deck);
 s.box(p,-9.41,-.17,5.83,6.1,.338,5.07,deck);
 s.box(p,9.41,-.17,5.83,6.1,.338,5.07,deck);
 for(const d of [-1,1]){
  s.box(p,0,-.013,d*2.445+5.838,13.07,.086,.36,white);
  s.box(p,d*6.353,-.013,5.835,.32,.086,4.59,white);
  s.box(p,d*6.458,-.49,5.835,.319,.914,4.59,'#41798d');
  s.box(p,0,-.49,5.838+d*2.44,13,.9,.219,'#78aebb');
 }
 const tile=s.texture('noa/pool',1024,512,c=>{
  const roll=randomSequence(357);
  for(let y=0;y<40;y++)for(let x=0;x<80;x++){
   const k=roll();
   c.fillStyle='hsl('+Math.floor(186+19*k)+',61%,'+(42+roll()*18)+'%)';
   c.fillRect(x*12.8,y*12.8,12.41,12.42);
  }
 });
 const bottom=s.material('noa/tiles',()=>new T.MeshStandardMaterial({color:'#85ffff',map:tile}));
 s.animatedPaint.add(bottom);
 s.box(p,0,-.985,5.835,12.75,.166,5.39,bottom);
 const pool=s.material('noa/glass',()=>new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock:s.time},
  vertexShader:`
    varying vec3 surface;
    void main(){
     vec4 w=modelMatrix*vec4(position,1.);
     surface=w.xyz;
     gl_Position=projectionMatrix*viewMatrix*w;
    }`,
  fragmentShader:`
    uniform float clock;
    varying vec3 surface;
    void main(){
     vec2 p=surface.xz;
     float a=sin(dot(p,vec2(4.4,8.75))+clock*1.25);
     float b=cos(dot(p,vec2(-3.2,12.87))+a+clock*.93);
     float d=cos(dot(p,vec2(6.7,12.1))-clock*1.74-a+b);
     vec3 n=normalize(vec3(.091*b+.052*d,1.,.092*a+.08*d));
     vec3 v=normalize(cameraPosition-surface);
     vec3 r=reflect(-v,n);
     float f=pow(1.-clamp(dot(n,v),0.,1.),4.);
     float sun=pow(max(0.,dot(r,normalize(vec3(-.5,.63,-.52)))),145.);
     float line=smoothstep(.86,1.,d*b);
     vec3 c=mix(vec3(.018,.19,.28),vec3(.54,.91,1.3),smoothstep(.15,.55,r.y));
     if(r.y<.51 && abs(r.x)<.69)c=mix(c,vec3(.062,.11,.14),.88);
     gl_FragColor=vec4(c+line*.33+sun*5.,.32+.51*f+sun*.15);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
 }));
 plane(s,p,0,-.077,5.835,12.602,4.74,pool).rotation.x=-half;
 for(const d of [-1,1]){
  for(let j=0;j<3;j++){
   const shrub=s.group(p,d*(5.79+j*2.636),-.24,-3.85-(j%2)*2.17);
   shrub.scale.setScalar(.663+j*.15);
   tree(s,shrub,0,0,'verano',j+(d===-1?3:1),false);
  }
  s.box(p,d*7.93,.7,-3.51,7.29,1.49,.31,stucco);
  for(let i=0;i<23;i++){
   s.box(p,d*(4.41+i*.341),1.766,-3.63,.118,.818,.122,wood);
  }
  for(const z of [-2.143,.79,2.51])hedge(s,p,d*6.39,0,z,z<0?1.13:.79);
  s.box(p,d*9.02,1.17,2.065,.13,2.69,14.7,stucco);
 }
 // Recessed sliding doors, visible through the two uprights of the canopy.
 const facade=s.group(p,-.627,0,-3.632);
 const glazing=s.metal('#484948',.223),brass=s.metal('#c2b199',.21);
 s.box(facade,0,2.097,-.135,9.206,4.286,.27,stucco);
 s.box(facade,0,4.268,.091,9.374,.116,.791,metal);
 s.box(facade,0,3.319,.15,9.379,.101,.551,white);
 const source=archive['toldos-noa'][2];
 s.box(facade,0,1.446,.088,6.3,2.891,.165,glazing);
 mural(s,facade,source.image,0,1.455,.182,6.22,2.792,source.aspect,.21);
 for(let i=-2;i<=2;i++){
  const x=i*1.553;
  s.box(facade,x,1.44,.199,.092,2.785,.086,metal);
  s.box(facade,x-.041,1.44,.249,.009,2.774,.011,brass);
  if(!i)for(const d of [-1,1])s.pole(facade,[x+.066*d,.923,.263],[x+.066*d,1.355,.263],.017,brass);
 }
 for(const d of [-1,1]){
  const rail=s.group(facade,3.696*d,1.82,.14);
  s.box(rail,0,0,.026,.866,1.226,.115,metal);
  s.box(rail,0,0,.092,.818,1.172,.028,white);
  const a=archive['toldos-noa'][d===1?0:1];
  mural(s,rail,a.image,0,0,.11,.757,1.092,a.aspect,.84);
 }
 const brand=finishes['toldos-noa'];
 s.box(facade,0,3.753,.133,1.189,.913,.167,'#0e0e0e',.052);
 mural(s,facade,'/district/brands/toldos-noa.webp',0,3.739,.224,.731*brand.aspect,.731,brand.aspect,1.33);
 // Stake every planter, including the two with the awning samples.
 for(const [x,y,z,r] of [[-.797,.451,.613,.137],[2.21,0,-1.124,.594],[-3.782,0,.625,.688],...[-1,1].flatMap(d=>[-2.143,.79,2.51].map(z=>[d*6.39,0,z,z<0?1.13:.79]))]){
  const trunk=s.group(p,x,y,z);trunk.scale.setScalar(r);
  s.pole(trunk,[0,.78,0],[-.046,1.941,-.052],.053,wood);
  for(let i=0;i<5;i++){
   const a=i/5*tau;
   s.pole(trunk,[-.025,1.284+i*.073,-.03],[.22*Math.cos(a),1.82,.22*Math.sin(a)],.021,wood);
  }
  s.shadow(p,x,y+.006,z,r*3.569,r*3.23,.663);
 }
 const ladder=s.group(p,3.922,0,3.492);
 for(const x of [-.31,.31]){
  for(const z of [-.273,.273]){
   s.tube(ladder,x,.088,z,.03,.398,brass);
   s.tube(ladder,x,.034,z,.074,.022,brass);
  }
  const bend=s.geometry('noa/rails',()=>new T.TorusGeometry(.273,.03,8,24,Math.PI));
  s.mesh(ladder,bend,brass,x,.281,0).rotation.y=half;
 }
 for(let n=0;n<3;n++)s.pole(ladder,[-.31,-.084-n*.263,.273],[.31,-.084-n*.263,.273],.041,brass);
 s.shadow(p,0,.009,-2.729,12,4.723,.622);
}


// The asymmetric counter, wire chandelier and handwritten letters are based
// on the salon in Montijo. The display is freestanding, so it can be seen
// from either side when the viewer steps around the collection.
function chandelier(s:Workshop,p:T.Group){
 const iron=s.metal('#403634',.28),gold=s.metal('#ae8261',.25);
 const mount=s.group(p,-2.564,3.012,-.264);
 s.tube(mount,0,2.526,0,.169,.145,iron);
 s.pole(mount,[0,.36,0],[0,2.52,0],.014,iron);
 for(let i=0;i<6;i++)s.ring(mount,0,2.378-i*.092,0,.057,.134,iron).rotation.y=(i%2)*half;
 for(const [y,r] of [[.171,.094],[.279,.133],[1.281,.076],[1.82,.122]]){
  s.tube(mount,0,y,0,r,.088,iron,.81);
  s.tube(mount,0,y-.045,0,r*1.12,.016,gold);
 }
 s.tube(mount,0,.77,0,.036,1.319,iron);
 const bulb=s.lamp('#ffefc2',4.04);
 const outline=(points:number[][],key:string,r:number)=>s.geometry(key,()=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0))),23,r,6,false));
 const bowl=outline([[0,.201],[.261,.247],[.585,.435],[.757,.702],[.757,.872]],'bowl',.017);
 const stem=outline([[0,1.792],[.256,1.865],[.52,1.68],[.664,1.181],[.757,.739]],'stem',.011);
 const scroll=outline([[0,.402],[.324,.537],[.666,.563],[.756,.477],[.698,.428],[.676,.479]],'scroll',.013);
 for(let i=0;i<7;i++){
  const arm=s.group(mount);arm.rotation.y=tau*i/7;
  s.mesh(arm,bowl,iron,0,0,0);
  s.mesh(arm,stem,iron,0,0,0);
  s.mesh(arm,scroll,iron,0,0,0);
  s.tube(arm,.758,.733,0,.095,.041,gold);
  s.tube(arm,.758,.841,0,.042,.216,'#f3ded0');
  s.tube(arm,.758,.942,0,.034,.057,iron);
  const wick=s.ball(arm,.758,1.025,0,.033,bulb);
  wick.scale.y=.092;
  s.light(arm,.758,1.037,.005,.487,.49,'#ffd3a6',.306);
  s.tube(arm,.583,.419,0,.007,.123,iron);
  s.ball(arm,.583,.314,0,.043,gold,true).scale.y=.083;
 }
 s.ball(mount,0,.077,0,.069,gold).scale.y=.113;
}
function dressing(s:Workshop,p:T.Group,men:boolean){
 const bronze=s.metal('#b48a63',.263);
 const iron=s.metal('#302523',.38);
 const bone=men?'#363334':'#efe6de';
 const panel=finish(s,men?'timber':'limestone',bone);
 s.animatedPaint.add(panel);
 if(!men)chandelier(s,p);
 for(const d of [-1,1]){
  const side=s.group(p,4.584*d,0,-2.974);
  side.rotation.y=d*-.241;
  s.box(side,0,2.77,-.094,.262,5.571,.404,panel);
  for(const y of [.133,.531,4.418,4.564]){
   s.box(side,0,y,-.021,.312,.063,.436,bronze);
   s.box(side,0,y+.056,-.021,.308,.038,.432,bone);
  }
  for(const a of [-1,1])s.pole(side,[a*.11,0,.134],[a*.11,4.68,.134],.015,bronze);
 }
 // Brass and oak accessory console, two swing drawers, a bust and a sample bag.
 const rack=s.group(p,3.916,0,1.272);rack.rotation.y=-.453;
 const dark=men?'#331d23':'#765235',surface=men?'#71523c':'#d7ad78';
 for(const d of [-1,1]){
  for(const f of [-1,1]){
   const x=d*.717,z=f*.336;
   s.tube(rack,x,.44,z,.031,.88,bronze,1.53);
   s.tube(rack,x,.142,z,.041,.045,iron);
   s.tube(rack,x,.037,z,.056,.052,bronze);
  }
  s.box(rack,.71*d,.164,0,.061,.061,.689,bronze);
  s.box(rack,0,.16,.34*d,1.4,.051,.056,bronze);
  s.box(rack,.39*d,.861,0,.744,.273,.78,surface,.017);
  s.box(rack,.39*d,.848,.409,.606,.17,.046,dark,.022);
  s.ball(rack,.391*d,.84,.452,.036,bronze);
 }
 s.box(rack,0,1.042,0,1.732,.113,.887,surface,.032);
 s.box(rack,0,1.08,0,1.745,.022,.904,bronze,.013);
 s.shadow(rack,0,.009,0,2.54,1.452,.64);
 s.tube(rack,.408,1.147,0,.178,.098,bronze,.768);
 const mold=s.geometry('accessories/neck',()=>new T.LatheGeometry([[0,.002],[.171,.003],[.206,.148],[.308,.337],[.306,.388],[.177,.434],[.101,.5],[.112,.601],[.105,.623],[0,.623]].map(([x,y])=>new T.Vector2(x,y)),29));
 const form=s.mesh(rack,mold,'#232122',.409,1.192,0);
 form.scale.z=.671;
 if(!men){
  for(let i=0;i<37;i++){
   const a=tau*i/37,x=.408+.214*Math.cos(a),z=.162*Math.sin(a),y=1.579-.133*Math.sin(a);
   s.ball(rack,x,y,z,.021,i%4?'#eeead7':bronze);
  }
  s.ball(rack,.409,1.403,.167,.046,bronze,true).scale.y=.071;
  s.box(rack,-.403,1.319,.046,.566,.431,.239,'#a94b4a',.046);
  s.box(rack,-.403,1.416,.169,.568,.22,.038,'#923d3c',.018);
  s.box(rack,-.403,1.323,.196,.118,.068,.025,bronze,.011);
  s.ring(rack,-.403,1.533,.09,.156,.121,bronze);
  for(const d of [-1,1])s.tube(rack,-.403+.219*d,1.111,.109,.032,.039,bronze);
 }else{
  s.tube(rack,.409,1.694,0,.162,.083,'#f1e7d4',.813).scale.z=.118;
  for(const d of [-1,1])s.tube(rack,.409+.077*d,1.67,.097,.063,.102,'#6b2534',.496).rotation.z=d*half;
  s.box(rack,.409,1.671,.126,.069,.069,.069,'#8e3f45',.018);
  const tape=s.group(rack,-.337,1.128,0);tape.rotation.y=.441;
  for(let i=0;i<5;i++){
   const r=.172-i*.024;
   s.ring(tape,0,0,0,r,.077,'#e5bf61').rotation.x=half;
  }
  s.box(tape,.19,0,.173,.612,.063,.02,'#d7ae5d');
  for(let i=0;i<33;i++)s.box(tape,-.101+i*.018,.016,.185,.006,i%5?.016:.031,.004,iron);
  s.box(tape,.493,0,.173,.029,.063,.028,bronze);
 }
}
// Counter pendants and the two tables visible at the edge of the dining room.
function dining(s:Workshop,p:T.Group){
 const coal=s.metal('#30292a',.353),brass=s.metal('#cb8151',.238);
 const pale=finish(s,'plank','#be986a');
 s.animatedPaint.add(pale);
 for(const sign of [-1,1]){
  const x=sign===1?2.352:-3.584;
  s.pole(p,[x,3.221,.076],[x,5.612,.076],.014,coal);
  s.box(p,x,5.584,.076,.157,.128,.213,brass);
  const table=s.group(p,sign===1?4.649:-5.065,0,1.781);table.rotation.y=sign*-.398;
  s.box(table,0,.918,0,1.332,.096,1.038,pale,.023);
  s.tube(table,0,.456,0,.078,.891,coal);
  s.box(table,0,.052,0,.712,.104,.624,coal,.033);
  s.shadow(table,0,.014,0,2.461,2.501,.811);
  for(const face of [-1,1]){
   const seat=s.group(table,.083*sign,0,face*.863);seat.rotation.y=face===-1?Math.PI:.047;
   s.box(seat,0,.559,0,.668,.071,.646,pale,.026);
   for(const d of [-1,1]){
    s.pole(seat,[d*.283,0,-.249],[d*.283,.54,-.208],.025,coal);
    s.pole(seat,[d*.295,.03,.277],[d*.295,1.135,.382],.027,coal);
   }
   for(let j=0;j<3;j++)s.box(seat,0,.912+j*.153,.307+j*.016,.629,.14,.037,pale,.011).rotation.x=.101;
  }
  for(const d of [-1,1]){
   const x=.108*d;
   s.tube(table,x,1.107,-.187,.08,.28,d===1?'#bd3223':'#e79c2c',1.033);
   s.tube(table,x,1.267,-.187,.078,.074,'#f2e7cb',.33);
   s.tube(table,x,1.334,-.187,.025,.073,'#ebe1ce',.61);
  }
  for(let j=0;j<3;j++){
   const x=sign*(2.021+1.023*j);
   s.pole(p,[x,3.59,-3.527],[x,4.835,-3.527],.012,coal);
   const item=archive['gigantes-street-food'][sign<0?j:3+j];
   s.box(p,x,3.948,-3.46,.985,1.301,.084,coal,.027);
   mural(s,p,item.image,x,3.996,-3.411,.912,1.074,item.aspect,.851);
   s.text(p,x,3.39,-3.403,.786,.125,item.caption,'#ffdea5','bold 117px Arial');
  }
 }
 { const x=0;
  s.box(p,x,4.142,-3.366,2.82,1.324,.173,'#e5a645',.033);
  mural(s,p,'/district/brands/gigantes-street-food.webp',x,4.126,-3.274,2.23,1.139,1.958,.86);
 }
}
export function furnishing(s:Workshop,id:string){
 const p=s.root;
 if(id==='jdc-gallery'||id==='los-leones-nuptiae')dressing(s,p,id==='los-leones-nuptiae');
 if(id==='gigantes-street-food')dining(s,p);
}
