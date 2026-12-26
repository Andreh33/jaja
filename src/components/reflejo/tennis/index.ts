import * as T from 'three'
import {gear,type Athlete} from './gear'
import {axis,clay,launch,marker,nearCourt,net,score,side,validTennisEvent,type TennisEvent} from './rally'

export {nearCourt,validTennisEvent,type TennisEvent} from './rally'

/** One reliable packet for a stroke, never one per rendered frame. The
 * receiver adjudicates a miss after its own second bounce. This preserves
 * the complete return window independent of the transit time of the serve. */
export function tennis(scene:T.Scene,send:(event:TennisEvent)=>void){
 const kit=gear(scene)
 const target=new T.Mesh(new T.RingGeometry(1.05,1.22,48),new T.MeshBasicMaterial({color:0xffe297,transparent:true,opacity:.91,depthWrite:false}))
 target.name='Zona Sport · seis saques'
 target.rotation.x=-Math.PI*.5;target.visible=false;scene.add(target)
 let attempts=0,accurate=0,counted=false
 function aimZ(){return axis+(attempts%2?1:-1)*[2.26,2.4,.85,1.5,2.98,2.78][attempts%6]}
 const known=new Map<number,number>()
 const last=new Map<number,number>()
 const spot=new T.Vector3(),probe=new T.Vector3(),released=new T.Vector3()
 const {min,max,abs,cos,sin}=Math
 let mine=-1,west=-1,east=-1,seq=0,clock=0,at=0,wait=0,server=-1
 let a=0,b=0,hitter=-1,requested=-1,sent=-1,missing=0
 let local:Athlete|undefined,trip:ReturnType<typeof launch>|undefined
 let tip='',tipUntil=0
 function paired(){return west>=0&&east>=0}
 function lane(id:number){return side(id,west,east)}
 function start(id:number){
  const dir=lane(id)||(known.has(id)?0:west<0?-1:1)
  return {x:net+dir*11.885,z:axis,yaw:dir*Math.PI/2,side:dir}
 }
 function reset(){
  kit.reset();target.visible=false;attempts=accurate=0;counted=false
  a=b=0;trip=undefined;requested=sent=hitter=-1;tipUntil=wait=missing=0
  server=west
 }
 function assign(){
  let l=-1,r=-1
  const ids=[...known.keys()].sort((a,b)=>a-b)
  for(const id of ids){
   if(known.get(id)===0)continue
   if(known.get(id)===1){if(r<0)r=id}
   else if(l<0)l=id
  }
  for(const id of ids)if(id!==l&&id!==r){
   if(l<0)l=id
   else if(r<0)r=id
  }
  if(l!==west||r!==east){
   west=l;east=r;reset()
  }
 }
 function frame(kind:TennisEvent['kind']):TennisEvent{
  seq=seq%100000+1
  return {kind,n:seq,a,b,x:net,y:1,z:axis,target:lane(mine),power:0}
 }
 function announce(full=false){
  const event=frame('join')
  event.target=full?lane(mine):known.get(mine)??-1
  event.power=Number(full)
  send(event)
 }
 function join(id:number){
  if(!Number.isInteger(id)||id<0||id>4)return
  if(mine===id&&known.has(id)){announce();return}
  if(mine>=0)leave()
  mine=id
  known.set(id,paired()?0:west<0?-1:1)
  assign()
  announce()
 }
 function disconnect(id:number){
  known.delete(id);last.delete(id)
  if(id===mine)mine=-1
  assign()
 }
 function leave(){
  if(mine<0)return
  const message=frame('leave')
  const id=mine
  disconnect(id)
  send(message)
 }
 function clear(){
  mine=west=east=-1;known.clear();last.clear()
  reset()
 }
 function note(message:string,duration:number){
  tip=message;tipUntil=clock+duration
 }
 function begin(id:number,event:TennisEvent){
  const serve=!trip
  hitter=id
  trip=launch(event,serve,lane(id))
  at=clock+(serve?.282:0)
  requested=-1
  released.set(event.x,event.y,event.z)
  const hand=(event.z-axis)*-lane(id)<0?-1:1
  kit.swing(id,serve?clock:clock-.139,serve,hand)
  tipUntil=0
 }
 function settle(left:number,right:number){
  a=left;b=right
  const winner=marker(a,b)
  const won=winner||((trip?.out?-1:1)*lane(hitter))
  note(winner?(lane(mine)===won?'Has ganado el juego':'Juego para tu rival'):
   (lane(mine)===won?'Punto para ti':'Punto para tu rival'),winner?2.16:1.04)
  wait=tipUntil
  requested=-1;hitter=-1;trip=undefined
  if(winner)server=server===west?east:west
 }
 function miss(){
  if(!trip)return
  const won=lane(hitter)*(trip.out?-1:1)
  settle(a+Number(won<0),b+Number(won>0))
  const message=frame('point')
  message.target=won
  send(message)
 }
 function receive(id:number,e:TennisEvent){
  if(id===mine||id<0||id>4||!Number.isInteger(id)||!validTennisEvent(e))return
  const latest=last.get(id)
  if(latest!==undefined&&(e.n===latest||e.n<latest&&latest-e.n<90000))return
  last.set(id,e.n)
  if(e.kind==='join'){
   if(e.power===1&&mine>=0&&!known.has(id)){
    // A reply from the occupied court reserves the established end.
    known.set(mine,0);known.set(id,Math.sign(e.target));assign()
    return
   }
   if(known.has(id))return
   // A late join must not displace two active players, even if a
   // newcomer has not received the earlier invitations.
   const occupied=paired()&&mine>=0&&!!lane(mine)
   known.set(id,occupied?0:Math.sign(e.target));assign()
   if(mine>=0)announce(occupied)
   return
  }
  if(e.kind==='leave'){known.delete(id);assign();return}
  if(!paired()||!lane(id))return
  if(e.kind==='hit'){
   if(trip?id===hitter:id!==server)return
   if(e.a!==a||e.b!==b){
    if(!marker(a,b)||e.a+e.b!==0)return
    wait=tipUntil=0
   }
   if((e.x-net)*lane(id)<.001||e.y>3.41)return
   a=e.a;b=e.b
   begin(id,e)
  }else if(trip&&id!==hitter){
   const winner=lane(hitter)*(trip.out?-1:1)
   if(e.a===a+Number(winner<0)&&e.b===b+Number(winner>0))settle(e.a,e.b)
  }
 }
 function hit(){
  if(!lane(mine)||clock<wait)return
  if(!paired()){if(!trip)requested=clock+.364;return}
  if(trip&&hitter===mine||!trip&&server!==mine)return
  requested=clock+.364
 }
 function strike(serve:boolean){
  if(!local||clock<wait)return
  const root=local.root,p=root.position,s=lane(mine)
  if(!nearCourt(p)||(p.x-net)*s<.15||p.y>1.17){note('Vuelve a tu lado de la pista',.67);return}
  if(serve){
   if(abs(p.x-net)<7.46){note('Retrocede hasta la línea de fondo',1.17);return}
   if(abs(p.z-axis)>5.11){note('Acércate al centro de la pista',1.17);return}
   spot.set(p.x-s*.43,p.y+2.18,p.z-s*.35)
  }else{
   if(!trip)return
   const age=clock-at
   if(age>trip.finish||age<0)return
   // A narrow advance window accounts for successive frames straddling
   // the strings and lets a touch player prepare the swing on approach.
   trip.at(age,spot)
   if((spot.x-net)*s<.15||spot.y>p.y+2.48||spot.y>3.41||!nearCourt(spot))return
   if(trip.serve&&age<trip.first)return
   if(abs(p.z-spot.z)>1.86||abs(p.x-spot.x)>1.77)return
  }
  const msg=frame('hit')
  msg.x=spot.x;msg.y=spot.y;msg.z=spot.z
  const sideAim=-cos(root.rotation.y)
  const direction=sin(root.rotation.y)*s
  const travel=local.gait()
  const precision=serve?.51:T.MathUtils.clamp(1-abs(p.x-spot.x)*.22,.31,1)
  msg.power=min(1,.31+precision*.34+travel.pace*.3)
  msg.target=T.MathUtils.clamp(sideAim*(direction>0?7.3:4.7)+(p.z-axis)*.23,-4.76,4.76)
  if(serve)msg.target=T.MathUtils.clamp(msg.target,-3.96,3.96)
  begin(mine,msg)
  if(paired())send(msg)
 }
 function update(dt:number,_time:number,seat:number,model:Athlete,others:ReadonlyMap<number,Athlete>){
  clock+=max(0,dt)
  local=model
  if(west<0&&east<0)return
  if(clock>=wait&&marker(a,b)){a=b=0}
  const look=(id:number)=>id===seat?model:others.get(id)
  for(const id of [west,east]){
   if(id<0)continue
   const athlete=look(id)
   if(!athlete)kit.detach(id)
   else kit.animate(id,athlete,clock,!trip&&server===id)
  }
  if(!paired()){
   if(!lane(mine)){kit.hide();target.visible=false;return}
   if(requested>=clock&&!trip){requested=-1;strike(true);counted=false}
   const s=lane(mine)
   target.visible=true
   target.position.set(net-s*5.86,clay+.022,aimZ())
   if(!trip){
    target.material.color.setHex(0xffe297)
    const p=model.root.position
    kit.ballAt(spot.set(p.x-.41*s,p.y+1.062+.058*sin(clock*3.1),p.z+.233*s),clock,0)
    return
   }
   const age=clock-at
   if(age<0){spot.copy(released);spot.y-=1.11*(age/.282)**2}
   else trip.at(age,spot)
   kit.ballAt(spot,clock,max(0,age),trip)
   if(!counted&&age>=trip.first){
    const good=abs(trip.tz-aimZ())<=1.22
    accurate+=Number(good);counted=true
    target.material.color.setHex(good?0x5effc3:0xff794a)
    note(good?'¡En la diana!':'Ajusta el ángulo',1.18)
   }
   if(age>=trip.finish){
    attempts++;trip=undefined
    if(attempts===6){
     note('Serie terminada · '+accurate+' de 6 aciertos',2.4)
     wait=clock+1.15;attempts=accurate=0
    }
   }
   return
  }
  if(mine>=0&&lane(mine)){
   const opponent=mine===west?east:west
   missing=look(opponent)?0:missing+dt
   if(missing>9){disconnect(opponent);return}
  }
  if(requested>=clock){
   if(!trip&&mine===server){
    strike(true)
    requested=-1
   }else if(trip&&hitter!==mine)strike(false)
  }
  if(!trip){
   if(clock<wait){kit.hide();return}
   const owner=look(server)
   if(!owner){kit.hide();return}
   const s=lane(server),p=owner.root.position
   spot.set(p.x-.41*s,p.y+1.062+.058*sin(clock*3.1),p.z+.233*s)
   kit.ballAt(spot,clock,0)
   return
  }
  const age=clock-at
  if(age<0){
   const u=1+age/.282
   spot.copy(released)
   spot.y-=1.11*(1-u)**2
   spot.z+=lane(hitter)*.58*(1-u)
   kit.ballAt(spot,clock,0)
   return
  }
  trip.at(age,probe)
  kit.ballAt(probe,clock,age,trip)
  if(age>=trip.finish&&lane(mine)&&mine!==hitter)miss()
  if(trip&&age>trip.finish+.9&&hitter===mine&&clock-sent>2){
   note('Esperando al rival…',1.98)
   sent=clock
  }
 }
 function status(){
  const active=mine>=0&&known.has(mine)
  const waiting=!paired()
  const hint=!active?'Entrar en pista':!lane(mine)?'Pista ocupada · en espera':waiting?(tipUntil>clock?tip:'Apunta al aro y saca'):
    tipUntil>clock?tip:!trip?(server===mine?'Golpea para sacar':'Recibe el saque'):
    hitter===mine?'Prepara la devolución':trip.serve&&clock-at<trip.first?'Espera al bote':'Golpea cerca de la pelota'
  return {active,score:active&&waiting&&(attempts||trip)?'Saque '+min(6,attempts+1)+' / 6 · '+accurate+' ✓':score(a,b),hint,waiting,server,side:lane(mine)}
 }
 return {start,join,leave,clear,disconnect,receive,hit,update,status,dispose(){clear();kit.dispose();target.removeFromParent();target.geometry.dispose();target.material.dispose()}}
}
