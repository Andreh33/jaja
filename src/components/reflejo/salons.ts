import * as T from 'three';
import type { Develop } from './photometry';
import { Workshop } from '../district/studio';
import { displays } from '../district/window-displays';
import { finish, mural, paintBox } from '../district/surfaces';
import { driverCamera } from '../district/driver-camera';
import { finishes } from '../district/brand-catalog';
import { patio, furnishing } from './shopfit';
import { lookingGlass } from './salonGlass';
import { archive } from './archive';
import { editions, type Edition } from './editions';

const clamp=T.MathUtils.clamp;
const mix=T.MathUtils.lerp;
function stage(s:Workshop,id:string,ed:Edition){
 if(id==='toldos-noa')return patio(s);
 const p=s.root,brand=finishes[id];
 const chrome=s.metal('#aeada6',.225),rail=s.metal('#28292e',.41),led=s.lamp('#fff5d8',2.4);
 const stripe=s.lamp(ed.accent,1.8);
 const luminous=id==='jdc-gallery';
 const wall=finish(s,ed.lining,luminous?'#ddd0c2':ed.ink);
 const floor=finish(s,ed.lining==='timber'?'plank':ed.lining==='brick'?'slate':ed.lining,ed.lining==='marble'?'#ad9583':ed.lining==='plank'||ed.lining==='timber'?'#a27e61':'#656266');
 s.animatedPaint.add(wall);s.animatedPaint.add(floor);
 s.box(p,0,-.116,3,33,.23,28,floor);
 s.box(p,0,2.77,-4.13,29,5.6,.245,wall);
 const canopy=s.geometry('ceiling',()=>new T.PlaneGeometry(29,20));
 const ceiling=s.mesh(p,canopy,luminous?'#e8e0de':rail,0,5.68,5.76);
 ceiling.rotation.x=Math.PI*.5;ceiling.castShadow=false;
 const mark=(group:T.Group,x:number,y:number,z:number,w:number,h:number)=>{
  s.box(group,x,y,z,w+.077,h+.083,.083,chrome,.03);
  s.box(group,x,y,z+.031,w,h,.064,paintBox(s,brand.back,.95),.024);
  const height=Math.min(h*.78,w*.88/brand.aspect);
  mural(s,group,'/district/brands/'+id+'.webp',x,y,z+.067,height*brand.aspect,height,brand.aspect,1.06);
 };
 const motor=id==='autoescuela-agora'||id==='autos-rs-montijo';
 const broad=['quality-homes','toldos-noa','granja-orea','monopatinmonkey','zonasport','jdc-gallery','los-leones-nuptiae'].includes(id);
 const photoWidth=broad?9.21:3.47,photoHeight=broad?3.61:photoWidth/(brand.photoAspect??1.7778);
 const x=broad?0:-2.36,y=broad?1.99:2.29;
 s.box(p,x,y,-3.899,photoWidth+.078,photoHeight+.078,.087,rail);
 mural(s,p,'/district/backdrops/'+id+'.webp',x,y,-3.847,photoWidth,photoHeight,brand.photoAspect??1.78,broad?.38:motor?.89:.71);
 if(broad)mark(p,0,4.36,-3.85,4.76,.92);
 else if(id!=='gigantes-street-food'){
  const high=['megias-frutas','05-maquinaria','panelex','precios-locos','f5-arquitectos'].includes(id);
  mark(p,1.991,high?3.161:2.521,-3.839,4.27,high?1.12:1.34);
 }
 for(const d of [-1,1]){
  const side=s.group(p,6.18*d,0,-.25);side.rotation.y=-d*1.25;
  s.box(p,7.44*d,2.8,8.962,.082,5.81,10.69,wall);
  s.box(side,0,2.76,-.069,8.29,5.58,.14,wall);
  s.box(side,0,.179,.01,8.17,.358,.055,rail);
  s.box(side,0,.371,.038,8.17,.024,.044,stripe);
  s.box(side,0,4.63,.118,8.19,.031,.083,led);
  for(let i=0;i<24;i++){
   const off=i*.326-3.77;
   if(!luminous||i%6===0)s.box(side,off,2.524,.022,.063,4.21,.04,luminous?'#e1d3c4':i%6===0?chrome:rail);
  }
  const photo=archive[id]?.[d===1?1:id==='f5-arquitectos'?2:0];
  if(photo){
   const h=Math.min(3.41,4.82/photo.aspect),w=h*photo.aspect;
   const graphite=s.metal('#303338');
   s.box(side,0,2.566,.093,w+.18,h+.18,.115,graphite,.014);
   s.box(side,0,2.566,.151,w+.083,h+.083,.016,led);
   mural(s,side,photo.image,0,2.566,.165,w,h,photo.aspect,.944);
   s.text(side,0,2.408-h*.5,.171,Math.min(w,2.56),.158,photo.caption,'#faf1dc','600 95px Arial');
  }
  s.light(side,0,2.9,.08,4.27,3.472,ed.accent,.196,'wall');
  s.shadow(side,0,.012,.16,10.5,2.29,.87);
  s.box(p,d*4.68,2.69,-3.84,.073,5.42,.12,chrome);
  s.box(p,d*4.722,2.69,-3.762,.033,5.42,.049,stripe);
  s.light(p,d*4.663,2.351,-3.73,2.09,5.2,ed.accent,.357,'wall');

  if(luminous)continue;
  s.box(p,0,5.14,d*1.89,12,.1,.132,rail);
  for(let m=-3;m<=3;m++){
   const spot=s.group(p,m*1.517,4.98,1.89*d);spot.rotation.x=-d*.38;
   s.tube(spot,0,0,0,.152,.352,rail);
   s.tube(spot,0,-.177,0,.143,.011,led);
   s.light(spot,0,-.21,0,.73,.68,'#ffecbd',.46);
  }
 }
 s.box(p,0,.18,-3.838,9.3,.32,.176,rail);
 s.box(p,0,.35,-3.747,9.32,.021,.041,stripe);
 s.shadow(p,0,.006,-3.73,14,3.66,.974);
 // The shop window is visible behind the observer in mirrors and from the seat.
 if(motor){
  const window=s.group(p,0,0,10.48);window.rotation.y=Math.PI;
  s.box(window,0,2.433,0,22,6,.17,wall);
  mark(window,0,2.29,.226,5.4,1.43);
  for(const d of [-1,1]){
   mural(s,window,'/district/backdrops/'+id+'.webp',5.942*d,2.505,.12,6,3.36,brand.photoAspect??1.78);
  }
 }
}
export function showcase(renderer:T.WebGLRenderer,world:T.Scene,mobile:boolean,id:string,present?:Develop){
 const ed=editions[id];
 if(!ed||!finishes[id])throw new Error('No hay exposición para '+id);
 const s=new Workshop(mobile),scene=new T.Scene();
 const garden=id==='toldos-noa';
 scene.background=new T.Color(garden?'#a1d9ff':ed.ink);
 scene.add(s.root);
 scene.environment=world.environment;
 scene.environmentIntensity=.52;
 const sky=new T.HemisphereLight('#fff8eb',ed.ink,.93);
 const key=new T.DirectionalLight('#fff3dd',2.4);
 if(garden)key.position.set(-4.52,8.66,3.74);
 else key.position.set(-3.85,8.66,4.9);
 key.target.position.set(.13,.25,-.61);
 key.castShadow=true;
 key.shadow.mapSize.setScalar(mobile?1024:2048);
 Object.assign(key.shadow.camera,{left:-7,right:7,bottom:-6,top:6,near:.25,far:23});
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00015;key.shadow.normalBias=.007;key.shadow.radius=2;
 const rim=new T.DirectionalLight('#ccddff',1.33);rim.position.set(6,4,-3.39);
 const wallLight=new T.PointLight(ed.accent,13.2,8,2);wallLight.position.set(-.42,3.66,-2.61);
 scene.add(sky,key,key.target,rim,wallLight);
 const camera=new T.PerspectiveCamera(42,1,.041,63);
 const seat=driverCamera(renderer.domElement,camera);
 const bounce=new T.PointLight('#f0e2ce',0,2.273,2);
 if(id==='autoescuela-agora'||id==='autos-rs-montijo')scene.add(bounce);
 const cargo=s.group(s.root);
 s.batch.add(cargo);
 stage(s,id,ed);
 displays(s,cargo,id);
 furnishing(s,id);
 if(id==='my-special-hair')lookingGlass(s,mobile);
 s.pack(s.root);
 s.onVisit.get(id)?.();
 s.onVisit.delete(id);
 s.illuminate(.91);
 const car=s.tracking.get(id);
 let time=0,detail=false,active=false,angle=0,rise=0,zoom=0,dx=0,dy=0,blend=0;
 const focus=new T.Vector3(),aim=new T.Vector3(),ray=new T.Raycaster(),pointer=new T.Vector2();
 return {
  adjust(on:boolean,close:boolean){
   active=on;
   if(close!==detail){angle=rise=zoom=0;detail=close}
  },
  turn(x:number,y:number){
   angle=clamp(angle-x*.0059,car&&detail?-1.35:-.69,car&&detail?1.35:.69);
   rise=clamp(rise+y*.0041,car&&detail?-.68:-.245,.64);
  },
  reset(){zoom=angle=rise=0},
  zoom(change:number){zoom=clamp(zoom+change,-.42,.264)},
  tap(x:number,y:number){
   if(!seat.active)return 'toggle' as const;
   const box=renderer.domElement;
   pointer.set(x*2/box.clientWidth-1,1-y*2/box.clientHeight);
   ray.setFromCamera(pointer,camera);
   const button=seat.hit(ray);
   if(!button)angle=rise=0;
   return button;
  },
  draw(dt:number,clean=false){
   time+=dt;
   s.updateDisplay(id,active,dt);s.time.value=time;
   for(const tick of s.turns)tick(time);
   const dim=(id==='quality-homes'?1:id==='granja-orea'?.87:id==='autos-rs-montijo'?.72:0)*s.action(id);
   wallLight.intensity=garden?0:7.6+s.action(id)*(id==='granja-orea'?21:4);
   scene.environmentIntensity=garden?.306:.43-.35*dim;
   sky.intensity=garden?.7:.84-.655*dim;
   rim.intensity=garden?.47:1.27-.662*dim;
   key.intensity=garden?3.416:2.28-2.116*dim;
   s.illuminate(.91-.514*dim);
   if(id==='quality-homes')for(let k=0;k<5;k++){
    const window=s.paint.get('model-window/'+id+'/'+k) as T.MeshStandardMaterial;
    if(window)window.emissiveIntensity*=3.52;
   }
   const ease=1-Math.exp(-dt*11);
   dx=mix(dx,angle,ease);dy=mix(dy,rise,ease);
   blend=mix(blend,!car&&detail?1:0,1-Math.exp(-dt*6.79));
   const w=Math.max(1,renderer.domElement.clientWidth),h=Math.max(1,renderer.domElement.clientHeight);
   camera.aspect=w/h;
   const vertical=w/h<1.12;
   const from=ed.wide,to=ed.near;
   const lens=(index:number)=>mix(from[index],to[index],blend);
   const progress=Math.exp(-time*3.86);
   const span=lens(3)*(1+zoom+.27*progress);
   const portrait=clamp((1.12-camera.aspect)*1.67,0,1);
   const height=span*Math.max(mix(1/.843,.75+.17*blend,portrait)/camera.aspect,mix(.567,.685,blend));
   const yaw=clamp(lens(4)+dx+.245*progress,-.754,.754);
   const pitch=clamp(lens(5)+dy+.051*progress,.035,.418+.274*blend);
   const zoomDistance=mix(9.65,5.96,blend)+portrait*(.31-.23*blend);
   focus.set(lens(0),lens(1),lens(2));
   if(id==='05-maquinaria')focus.x+=s.action(id)*blend*.42;
   if(car&&id==='autoescuela-agora')focus.x=mix(-.812,.14,s.action(id));
   camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(zoomDistance).add(focus);
   camera.position.y=Math.min(camera.position.y,5.37);
   camera.lookAt(aim.copy(focus));
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(height*.5/camera.position.distanceTo(focus)));
   if(clean||seat.active)camera.clearViewOffset();
   else camera.setViewOffset(w,h,0,h*(vertical?.036:.026),w,h);
   camera.updateProjectionMatrix();
   seat.advance(detail?car:undefined,dt);
   seat.pose(dx,dy,time,undefined);
   if(seat.active){
    bounce.position.copy(camera.position);bounce.position.y+=.179;
    bounce.intensity=.442;
    scene.environmentIntensity=.747;
    sky.intensity=1.38;
   }else bounce.intensity=0;
   if(key.shadow.map)seat.mirrors(renderer,scene,time);
   if(present)present(scene,camera,true,dim,seat.active?1.32:1);
   else renderer.render(scene,camera);
  },
  dispose(){
   seat.dispose();key.shadow.dispose();s.dispose();scene.environment=null;scene.clear();
  }
 };
}
export type Showcase=ReturnType<typeof showcase>;
