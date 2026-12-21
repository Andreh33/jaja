import { Box3, Ray, Vector3 } from 'three';
import { bounds, desk, type Ground, type Piece } from './ground';

export function modelScale(){
 const size=Math.min(1.462/(bounds.east-bounds.west),1.356/(bounds.south-bounds.north));
 const x=(bounds.east+bounds.west)*.5,z=(bounds.south+bounds.north)*.5;
 return {size,x,z};
}
export function displayed({part:p}:Piece){
 if(p.y<.021||p.y<.97&&Math.max(p.w,p.d)<.88)return false;
 if(Math.abs(p.x-desk.x)<1.07&&Math.abs(p.z-desk.z)<.88)return false;
 if(p.surface==='glass'&&p.h<1.6)return false;
 return !!(Math.max(p.w,p.d,p.h)>=1.56||p.foliage||p.brand||p.automobile||p.motion);
}
const {size,x,z}=modelScale();
export const expansion=1.41;
const datum=.953;
const region=new Box3(new Vector3(bounds.west,.025,bounds.north),new Vector3(bounds.east,106,bounds.south));
const trace=new Ray(),start=new Vector3(),end=new Vector3();
export function miniature(p:Vector3,out:Vector3){
 return out.set(desk.x+size*(p.x-x),datum+p.y*size*expansion,desk.z+size*(p.z-z));
}
// Clip the ray against the model before querying the city. The vertical scale
// is exaggerated, so mapping a point on the top of the desk loses parallax.
export function reliefHit(ground:Ground,eye:Vector3,aim:Vector3,repair=false){
 if(aim.y>-.11||eye.y<=datum||eye.y>3.74||Math.abs(eye.x-desk.x)>3.6||Math.abs(eye.z-desk.z)>3.6)return;
 trace.origin.set(x+(eye.x-desk.x)/size,(eye.y-datum)/(size*expansion),z+(eye.z-desk.z)/size);
 trace.direction.set(aim.x,aim.y/expansion,aim.z).normalize();
 if(region.containsPoint(trace.origin))start.copy(trace.origin);
 else if(!trace.intersectBox(region,start))return;
 trace.origin.copy(start).addScaledVector(trace.direction,.0001);
 if(!trace.intersectBox(region,end))return;
 const length=trace.origin.distanceTo(end);
 if(length<.0002)return;
 const hit=ground.ray(trace.origin,trace.direction,length,repair?'repair':'aim',displayed,true);
 const surface=miniature(hit.point,new Vector3());
 const sight=eye.distanceTo(surface);
 if(sight>3.65||ground.ray(eye,aim,sight-.004).item)return;
 if(!hit.item&&end.y>.03)return;
 return {...hit,surface};
}
