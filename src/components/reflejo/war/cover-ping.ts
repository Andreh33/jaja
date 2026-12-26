import * as T from 'three';
import type {Ground} from '../ground';
import type {RoomClient} from '../controls';
import type {DistrictEvent} from '../network/district-events';

export function coverPing(scene:T.Scene,ground:Ground,session:()=>RoomClient|null,notify:(s:string)=>void){
 const glow=new T.MeshBasicMaterial({color:0x78ffe5,depthWrite:false,transparent:true});
 const ring=new T.Mesh(new T.RingGeometry(.39,.46,28),glow);
 ring.name='Guerra · efectos de petición de cobertura';ring.visible=false;scene.add(ring);
 let current=-1,until=0;
 function clear(){ring.visible=false;current=-1;until=0}
 function receive(e:Extract<DistrictEvent,{kind:'cover'}>){
  const piece=ground.pieces[e.id],now=session()?.serverTime()??0;
  if(!piece||Math.abs(now-e.at)>5500||e.at<until-5700)return;
  if(e.done){if(current===e.id)clear();return}
  if(!piece.dead)return;
  current=e.id;until=e.at+5700;piece.box.getCenter(ring.position);ring.visible=true;
  notify('Tu equipo pide cobertura · apunta al aro y repara');
 }
 function request(camera:T.Camera){
  const room=session();if(!room)return false;
  const hit=ground.ray(camera.position,camera.getWorldDirection(new T.Vector3()),68,'repair');
  if(!hit?.item)return false;
  const id=hit.item.id,at=Math.round(room.serverTime()),done=current===id||current>=0&&ring.position.distanceTo(hit.point)<4.5;
  room.play({kind:'cover',at,id:done?current:id,done});
  if(done){clear();return false}
  current=id;until=at+5700;ring.visible=true;hit.item.box.getCenter(ring.position);
  notify('Cobertura marcada · repite para reparar');
  return true;
 }
 function update(camera:T.Camera,active:boolean){
  if(current<0)return;
  const remaining=until-(session()?.serverTime()??Infinity);
  if(!active||remaining<0||!ground.pieces[current]?.dead){clear();return}
  ring.quaternion.copy(camera.quaternion);
  ring.scale.setScalar(1+.15*Math.sin(remaining*.007));
  glow.opacity=Math.min(.92,remaining*.002);
 }
 return {receive,request,update,clear,dispose(){ring.removeFromParent();ring.geometry.dispose();glow.dispose()}};
}
