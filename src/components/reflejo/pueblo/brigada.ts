import type {Scene} from 'three';
import type {Body,Ground} from '../ground';
import type {extension} from '../vega';
import type {JobPanel} from '../jobs/shift';
import type {Scar} from '../vega/remains';
import {edge,inside,segments} from '../vega/data';

const {cos,sin,hypot,max,min,abs}=Math;
type Valley=Pick<ReturnType<typeof extension>,'sites'|'workPending'|'reconstruct'|'ambient'|'damage'>;
export type Site={x:number;y:number;z:number;yaw:number;scar:Scar;span:number};
type View=ReturnType<typeof import('./obras').obras>;
const distance=(p:Site,body:Body)=>hypot(p.x-body.x,p.z-body.z);
const point=(p:Site,u:number,v:number)=>({
 x:p.x+cos(p.yaw)*u+sin(p.yaw)*v,
 z:p.z-sin(p.yaw)*u+cos(p.yaw)*v,
});

// Work only on the outward side of a street frontage. Avoid placing
// workers inside the building, over a drop or behind a shared wall.
export function locate(body:Body,ground:Ground,nearby:Scar[]):Site|undefined{
 let site:Site|undefined,best=15;
 for(const scar of nearby){
  const row=scar.plan.row;
  if(inside(row,body.x,body.z))continue;
  segments(row,(a,b)=>{
   const face=edge(row,a,b);
   if(face.w<2.8)return;
   const c=cos(face.yaw),s=sin(face.yaw);
   const dx=body.x-face.x,dz=body.z-face.z;
   if(dx*s+dz*c<.24)return;
   const half=face.w*.5-1.37;
   const u=min(half,max(-half,dx*c-dz*s));
   const span=min(1,face.w/3.65);
   const x=face.x+c*u+s*.89,z=face.z-s*u+c*.89,d=hypot(body.x-x,body.z-z);
   if(d>=best||inside(row,x,z))return;
   const y=ground.footHeight(x,z,body.y);
   if(!Number.isFinite(y)||abs(y-body.y)>1.1)return;
   const spot={x,y,z,yaw:face.yaw,scar,span};
   for(const side of [-1,0,1])for(const offset of [-.32,.42]){
    const pos=point(spot,side*1.35*span,offset);
    if(abs(ground.footHeight(pos.x,pos.z,y)-y)>.29||!ground.safe({...pos,y})||ground.inWater(pos.x,pos.z,y))return;
   }
   best=d;site=spot;
  });
 }
 return site;
}

function blocked(site:Site,body:Body,ground:Ground,valley:Valley){
 const {row,base}=site.scar.plan;
 // Never restore through the player, even if they moved in after ordering.
 const occupied=(x:number,z:number,r:number)=>{
  if(inside(row,x,z))return true;
  return base.some(p=>{
   const dx=x-p.x,dz=z-p.z,c=cos(p.ry),s=sin(p.ry);
   return abs(dx*c-dz*s)<r+p.w*.5&&abs(dx*s+dz*c)<r+.16;
  });
 };
 if(occupied(body.x,body.z,.53))return 'Sal del edificio para terminar la obra';
 // The footprint may extend well behind the street. Test all vehicles
 // against this one parcel, including parked cars and ambient traffic.
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
 for(let i=0;i<row[6].length;i+=2){
  const x=row[6][i]*.01,z=row[6][i+1]*.01;
  x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z);
 }
 const message='Hay un vehículo en la obra';
 for(const item of ground.local((x0+x1)*.5,(z0+z1)*.5,max(x1-x0,z1-z0)*.5+3)){
  if(item.dead||!item.part.automobile||item.box.max.y<0||item.box.min.y>row[0]*.01)continue;
  const h=item.hull;
  if(occupied(h.centerX,h.centerZ,hypot(h.across,h.along)))return message;
 }
 for(const v of valley.ambient()){
  if(v.x<x0-6||v.x>x1+6||v.z<z0-6||v.z>z1+6||v.y<-.4||v.y>row[0]*.01)continue;
  if(occupied(v.x,v.z,hypot(v.w,v.d)*.5))return message;
 }
 return '';
}

export function brigada(scene:Scene,ground:Ground,body:Body,valley:Valley,mobile:boolean,
 notify:(text:string)=>void,restored:()=>void){
 let site:Site|undefined,view:View|undefined;
 let active=false,allowed=false,age=0,clock=0,probe=0,nextCheck=0,hold='',delay=0;
 let loading=false,disposed=false,attempt=0;
 const duration=15;
 function prepare(){
  if(loading||view||clock<attempt)return;
  loading=true;
  void import('./obras').then(({obras})=>{
   if(!disposed)view=obras(scene,mobile);
  }).catch(()=>{attempt=clock+5}).finally(()=>{loading=false});
 }
 function reset(){
  view?.hide();site=undefined;age=delay=0;active=false;allowed=false;
  hold='';nextCheck=probe=0;
 }
 function panel():JobPanel|undefined{
  if(!allowed||!site||distance(site,body)>9.2||delay<1.6||!valley.workPending(site.scar))return;
  if(!active)return {title:'Brigada de obras',hint:'Solo se reparará esta fachada y su edificio',button:'Reconstruir'};
  return {title:'Brigada de obras',hint:hold||(age<4?'Retirando escombros':age<11?'Levantando los muros':'Terminando la cubierta'),
   count:Math.floor(age/duration*100)+' %'};
 }
 function action(){
  if(!panel()?.button||active||!site)return false;
  const reason=blocked(site,body,ground,valley);
  if(reason){notify(reason);return true}
  active=true;age=0;prepare();notify('Brigada avisada · Solo este edificio');
  return true;
 }
 function update(dt:number,solo:boolean,available:boolean){
  if(disposed)return;
  if(!solo||body.x<350||!valley.damage.size){reset();return}
  allowed=available&&body.y>-.36&&body.y<2&&dt>0;
  if(!(dt>0))return;
  clock+=dt;
  if(site&&(!valley.workPending(site.scar)||distance(site,body)>39)){
   if(active)notify('Obra interrumpida · Vuelve a solicitarla en la fachada');
   reset();
  }
  if(!site&&clock>=probe&&allowed){
   probe=clock+.65;
   site=locate(body,ground,valley.sites(body.x,body.z,16));
  }
  if(!site)return;
  delay+=dt;
  if(!active&&distance(site,body)>15){reset();return}
  if(delay<1.6)return;
  prepare();
  if(active&&allowed){
   if(clock>=nextCheck){
    nextCheck=clock+.4;
    hold=blocked(site,body,ground,valley);
   }
   if(!hold)age=min(duration,age+dt);
   if(age>=duration){
    hold=blocked(site,body,ground,valley);
    if(!hold&&valley.reconstruct(site.scar)){
     reset();
     if(!ground.safe(body))ground.reconcile(body);
     restored();notify('Edificio reconstruido');
     probe=clock+2;
     return;
    }
   }
  }
  if(view){
   const running=active&&allowed&&!hold;
   view.update(site,running,age/duration,clock);
  }
 }
 return {update,panel,action,reset,dispose(){disposed=true;reset();view?.dispose();view=undefined}};
}
