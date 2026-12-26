import {craneHandset,type CraneInput} from './figures/crane-handset'
import * as T from 'three'
import {dampness,workshop} from './figures/kiln'
import {glove} from './figures/hand'
import {glazes} from './figures/catalog'
import type {Gait} from './figures/performance'
import {envelope} from './figures/swim'
import type {Avatar} from './controls'

/** First-person rig. Actual joints are rendered by the main scene, but occupy
 * the last opaque pass so a wall within arm's reach cannot clip the glove. */
import {inertia} from './figures/inertia'

export function gauntlets(camera:T.PerspectiveCamera,avatar:Avatar,mobile:boolean,lumen?:T.Texture){
 const paint=glazes[avatar.color].color;
 const w=workshop(mobile);
 const arms=[glove(w,paint,-1,avatar.kind),glove(w,paint,1,avatar.kind)];
 const cast=w.fire(2.42,lumen);
 cast.root.name='Guantes de campo';
 cast.root.traverse(node=>{
  if(node instanceof T.Mesh){
   node.layers.set(2);node.castShadow=false;node.receiveShadow=true;node.frustumCulled=false;
   // Compress clip depth, preserving per-finger hidden surface removal.
   const m=node.material as T.MeshStandardMaterial;
   m.defines={...m.defines,FIELD_GAUNTLET:1};
   m.onBeforeCompile=((prev)=>function(shader,renderer){
    prev.call(m,shader,renderer);
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\n gl_Position.z=mix(-gl_Position.w,gl_Position.z,.024);');
   })(m.onBeforeCompile);
   m.customProgramCacheKey=()=> 'first-view-04';
  }
 });
 cast.root.renderOrder=20;
 const crane=craneHandset(cast.root,mobile);
 cast.tint.value.set(paint);
 camera.layers.enable(2);camera.parent!.add(cast.root);
 const {max,sin,cos,min,tan,PI}=Math,damp=T.MathUtils.damp
 let pressing=0,lift=0,flight=0,returning=0,held=0,raised=0,greet=0
 let examine=0,reading=0,north=0,rested=true
 const timepiece=new Date(),check=new T.Vector3(),pose=new T.Quaternion(),attitude=new T.Euler()
 let gait=0,walk=0,submerged=0,recoil=0,balance=0
 const local=new T.Vector3(),desired=new T.Vector3(),inv=new T.Quaternion(),rate=new T.Vector3()
 const previous=new T.Quaternion().copy(camera.quaternion)
 let shift=0,rise=0
 const followThrough=inertia()
 const tint=new T.Color(paint),aqua=new T.Color('#86ffdb')
 return {
  update(dt:number,time:number,visible:boolean,load:number,shot:number,repair:number,carry:boolean,wave:number,flying:boolean,swimming:boolean,speed:number,air:boolean,inspect=false,stride?:Gait,climb=-1,wet=0,controller?:CraneInput,arrival=1){
   dampness(cast.weather,dt,time,wet,swimming)
   cast.root.visible=visible
   cast.root.position.copy(camera.position)
   cast.root.quaternion.copy(camera.quaternion)
   if(visible&&arrival<1){
    const settle=1-T.MathUtils.smoothstep(arrival,.11,.82)
    cast.root.translateY(.108*settle)
    cast.root.rotateX(-.071*settle)
   }
   if(!visible){
    crane.reset();followThrough.reset()
    raised=examine=reading=pressing=returning=held=greet=walk=balance=submerged=0
    lift=flight=recoil=shift=rise=0
    rate.setScalar(0)
    rested=true
    return
   }
   if(rested){
    previous.copy(camera.quaternion)
    rested=false
   }

   // North is −Z. Resolve yaw from the horizontal projection only, so
   // neither raising the watch nor pitching the camera changes bearing.
   check.set(0,0,-1).applyQuaternion(camera.quaternion)
   if(check.x*check.x+check.z*check.z>.0001){
    north=Math.atan2(check.x,-check.z)
   }
   const kinetic=followThrough.step(dt,speed,north)
   const active=max(shot>0?.94:0,carry?1:0,load>=0?.58+.42*load:0)
   const studying=!controller&&inspect&&!flying&&!swimming&&!air&&wave<=0&&repair<=0&&active===0&&speed<.375
   // A linear time coordinate avoids the first-frame snap of an
   // exponential release. Keep the final wrist angle until the gesture
   // has completely returned to rest, also if interrupted by a shot.
   const restoreSpeed=active>0||repair>0||wave>0?.303:.427
   examine=min(1,max(0,examine+dt*(studying?1/.514:-1/restoreSpeed)))
   reading=examine>0?reading+dt:0
   timepiece.setTime(Date.now())
   const tick=timepiece.getSeconds()+timepiece.getMilliseconds()*.001
   const minute=timepiece.getMinutes()+tick/60
   const hour=timepiece.getHours()%12+minute/60
   pressing=damp(pressing,active,active?16:9,dt)
   held=damp(held,carry?1:0,11,dt)
   returning=damp(returning,repair>0?1:0,14,dt)
   lift=damp(lift,air?.95:0,7,dt)
   flight=damp(flight,flying?1:0,7,dt)
   submerged=damp(submerged,swimming?1:0,12,dt)
   const roll=stride?.run??min(speed/6.68,1)
   const motion=stride?.pace??min(speed/2.28,1)
   const pace=motion*(.53+.413*roll)*(.232+.768*T.MathUtils.smoothstep(speed,.03,.87))
   walk=damp(walk,air||swimming||flying?0:pace,11.3,dt)
   raised=damp(raised,1,6,dt)
   greet=damp(greet,wave>0?1:0,13,dt)
   gait=stride?.phase??(gait+min(speed*2.15,13)*dt)
   // Contact resolves on release. The arm is already wound back while
   // charging, then recoil follows through as the pulse dissipates.
   const blast=shot>0?sin(.5*PI*min(1,shot/.253))**2:0
   const mend=repair>0?sin((1-repair/.51)*PI):0
   const power=max(load,blast,mend,held*.59)
   recoil=damp(recoil,blast,21,dt)
   cast.pulse.value=.041+.95*power
   cast.tint.value.lerpColors(tint,aqua,returning)
   const portrait=camera.aspect<.94
   const depth=portrait?.476:.454
   const fieldY=depth*tan(camera.fov*PI/360)
   const fieldX=fieldY*Math.min(1.71,camera.aspect)
   const size=Math.min(1.035,fieldX/(portrait?.244:.329))
   const phase=stride?.stroke??(time*.673)%1
   const glide=stride?.travel??min(1,speed*.5)
   const waterCatch=envelope(phase,.022,.265,.321,.578)
   const waterPull=envelope(phase,.177,.434,.486,.744)
   const waterReach=1-waterPull
   const follow=stride?.drive??1
   const mass=stride?.weight??sin(gait)*walk
   const grade=(stride?.grade??0)*walk
   const brace=stride?.brace??0,impact=stride?.impact??0
   const dip=stride?min(.038,max(-.041,stride.rise+walk*(.076+.008*roll))):.024*sin(gait*2)
   // The wrist receives a filtered load, not a discontinuity when the
   // supporting heel lifts, or a step reaches the top of a kerb.
   shift=damp(shift,mass,27,dt)
   rise=damp(rise,dip,22,dt)
   const bob=sin(time*2.26)*.00296+walk*rise*.108
   // Hand lag follows camera angular velocity. Work relative to the camera,
   // so crossing the seam at +/-PI or a slow frame cannot kick the wrist.
   inv.copy(camera.quaternion).invert().multiply(previous)
   previous.copy(camera.quaternion)
   local.set(0,0,-1).applyQuaternion(inv)
   // Only the two tangential components are angular motion. The unit
   // forward vector is never part of the limit; avoiding it keeps the
   // same millimetres of movement at 30, 60 and 144 frames per second.
   desired.set(local.x,local.y,0).multiplyScalar(.000816/max(.001,dt)).clampLength(0,.0048)
   rate.lerp(desired,1-Math.exp(-14*dt))
   balance=damp(balance,min(1,max(-1,rate.x*18)),12,dt)
   for(let i=0;i<arms.length;i++){
    const {arm,hand,digits,dial,rotor,crest,hours,minutes,seconds}=arms[i],s=i?1:-1
    const pulse=i?pressing:Math.max(returning,.48*pressing*held)
    const signal=i?0:greet
    const salute=signal*sin(time*10.88)
    const act=max(pulse,signal)
    const idle=sin(time*1.715+s*1.32)*.65+sin(time*2.41-s*.82)*.35
    // A heel strike puts the opposite wrist forward. Both animation rigs
    // use the same phase even between network packets or at very low speed.
    const travel=walk*s*follow*(1-.82*act)
    const running=-cos(gait-.147)*travel
    const step=-cos(gait-.265)*travel
    // Swing through the centre line on the forward stroke. As the feet
    // gather for landing the fingers open, then both wrists follow the
    // knees down. Keep the tool arm independent while using it.
    const free=(1-act)*(1-flight)*(1-submerged)
    const pump=roll*step
    const tuck=free*(.032*roll*walk+.029*pump+.036*grade-.061*brace)
    const catchY=free*(.078*brace-.105*impact+.044*pump+grade*(.049+.039*step))
    const paddle=submerged*(1-glide)*sin(phase*2*PI+s*1.6)
    const a=act*(portrait?.57:.44)+flight*.174+lift*.07
    const y=-((i?1.063:1.162)-a)-(i?0:portrait?.032:.047)+walk*(i?.039:.102)+running*.061+paddle*.193+signal*(portrait?.257:.351)+.167*flight+max(blast,mend)*.072
    const stepIn=walk*.036+flight*-.086+act*.196
    arm.position.set(
     s*fieldX*((portrait?.689:.734)-stepIn-tuck+salute*.118-running*.004+idle*.009)+rate.x*size*.53-.004*shift*size+.011*kinetic.bank*free,
     fieldY*(y-.66*(1-raised)+catchY)+bob+rate.y*size*.64-.013*kinetic.lag*free,
     -depth+size*(.018*free*kinetic.pitch-.021*running-.085*pulse-.081*blast+.037*recoil-.05*mend-.069*flight+.118*paddle+.034*(1-act)-free*(.017*pump+.023*brace)))
    arm.scale.setScalar(size)
    const aim=.083+.041*idle+ .329*pulse+.094*step+.111*paddle
    arm.rotation.set(-.913+.368*signal+.082*pulse-.198*flight+.062*running-.096*paddle,
     s*(aim-.111*flight)+balance*.055,s*(.469-.142*pulse-.188*signal+.246*salute+.102*step),'YXZ')
    hand.rotation.set(.179+.085*free*kinetic.lag-.218*flight-.021*pulse+.26*signal+.087*paddle+.041*idle+.142*recoil+free*(.07*pump-.144*brace+.112*impact),
     s*(-.149-.164*act+.186*signal+.112*step-.104*flight),
     s*(.091*running+.289*salute-.059*idle+.119*pulse+.079*signal),'ZXY')
    if(submerged>.0001){
     const u=submerged*(1-act)
     const spread=(portrait?.512:.248)+waterCatch*(portrait?.781:.923)+waterPull*.187
     const offset=(1-glide)*(.804+.181*paddle)+glide*spread
     const level=(1-glide)*(.931+.125*paddle)+glide*(.671+.199*waterCatch+.479*waterPull)
     const drift=.049*paddle+.187*glide*(waterPull-.34)
     check.set(s*fieldX*offset,-fieldY*level,-depth+size*drift)
     arm.position.lerp(check,u)
     arm.quaternion.slerp(pose.setFromEuler(attitude.set(-1.436-.114*waterCatch,s*(.184+.381*waterPull-.272*waterCatch),s*(.14+.179*waterPull),'YXZ')),u)
     hand.quaternion.slerp(pose.setFromEuler(attitude.set(.124-.32*waterCatch,s*(-.132-(portrait?.092:.179)*waterReach),s*(.127+.471*waterCatch),'ZXY')),u)
    }
    // Reach in sequence. Both palms flatten at the lip, then slide out
    // of view as the shoulders rise above the edge of the quay.
    const start=i?.038:0
    const support=climb>=0?envelope(climb,start,.188+start,.662+start,.981+start*.5)*(1-act):0
    const push=T.MathUtils.smoothstep(climb,.253+start,.753+start)
    if(support>0){
     const settle=envelope(climb,.062+start,.254+start,.438,.687)
     const distance=.462+.035*s+.026*push
     const edge=.55-.075*settle+.862*push
     check.set(s*fieldX*distance,-fieldY*edge,-depth+size*(-.054+.217*push))
     arm.position.lerp(check,support)
     arm.quaternion.slerp(pose.setFromEuler(attitude.set(-1.154-.568*push,s*(.168+.048*push),s*.285,'YXZ')),support)
     hand.quaternion.slerp(pose.setFromEuler(attitude.set(-.227+.417*push-.207*settle,-s*.137,-s*.173,'ZXY')),support)
    }
    if(examine>.0001){
     const u=examine*examine*(3-2*examine)
     if(i){
      // Rotate the forearm first, then roll the dial into the available
      // light. The hand uses the same dimensions and rig as the free pose.
      const tilt=envelope(reading,.28,.619,.824,1.31)
      const lean=sin(reading*2.65)*.049+sin(reading*1.72)*.038+.094*tilt
      const pitch=sin(reading*2.08)*.032
      check.set((portrait?.033:.043)+lean*.006,-.038+idle*.0031,portrait?-.217:-.203)
      // Interpolate at reciprocal depth so the apparent speed across
      // the frame stays even as the arm approaches the near plane.
      const close=portrait?.18:.157
      const blend=u*depth/(close+u*(depth-close))
      arm.position.lerp(check,blend)
      arm.quaternion.slerp(pose.setFromEuler(attitude.set(-.463+pitch,.194+lean,.826+.023*idle,'ZXY')),blend)
      hand.quaternion.slerp(pose.setFromEuler(attitude.set(.29+.034*idle,-.227+lean,-.234,'ZXY')),blend)
      arm.scale.lerp(check.setScalar(portrait?min(1.038,size*1.05):1.038),blend)
     }else{
      arm.position.x-=fieldX*.512*u
      arm.position.y-=fieldY*.257*u
     }
    }
    const curl=max(.015,min(1,.755+.116*walk-.606*pulse-.735*signal-.587*flight-.334*lift+.213*held+.049*idle-.616*submerged-.369*examine-.284*brace*free))
    const press=T.MathUtils.lerp(curl,.015+.186*push,support)
    for(const f of digits)f.flex(press,min(1,act+.63*flight+.774*support),i?pressing*.66:0,idle*.29+step*.13,held)
    dial.rotation.x=.065
    dial.rotation.z=i?-.566*examine:0
    crest.scale.set(.61,.61,1)
    crest.position.y=-.0073
    hours.rotation.z=-hour*PI/6
    minutes.rotation.z=-minute*PI/30
    seconds.rotation.z=-tick*PI/30
    rotor.rotation.z=PI*.5+north
    // Keep the N upright at all bearings, including the ±π seam.
    arms[i].north.rotation.z=-rotor.rotation.z
    crest.position.z=.0004*power
   }
   crane.update(dt,time,controller,portrait,fieldX,fieldY,depth,arms)
  },
  dispose(){crane.dispose();cast.dispose()}
 }
}
