import type { Group } from 'three';
import type { Workshop } from './studio';
import type { Measures, Finishes } from './vehicles-body';
import type { wheels } from './vehicles-wheels';
import { cosine, sine, smooth } from './vehicles-kit';

// Right turn on the practice floor. Distances are measured at the middle
// of the rear axle, not the centre of the model. The same parameter drives
// the four wheel rotations so a mid-turn reversal retraces the exact path.
export const manoeuvre={startX:-1.05,startZ:-.921,startAngle:.29,radius:5.5,sweep:.244,duration:3.64};

export function poseAt(t:number,axle:number) {
  const {startX,startZ,startAngle,radius,sweep}=manoeuvre;
  const steering=smooth((t-.155)/.534)*(1-smooth((t-2.976)/.573));
  const turn=sweep*smooth((t-.706)/2.251);
  const angle=startAngle+turn;
  const ds=sine(angle)-sine(startAngle);
  const dc=cosine(angle)-cosine(startAngle);
  return {
    x:startX+radius*ds+axle*dc,z:startZ-radius*dc+axle*ds,
    angle,turn,steering,
  };
}

export function tyreAt(m:Measures,trackHalf:number,end:number,d:number,turn:number,steering:number) {
  // The inside and outside tyres share a common instantaneous turning centre.
  const orbit=manoeuvre.radius-d*trackHalf;
  const ahead=end===1?2*m.axle:0;
  const angle=Math.atan2(ahead,orbit)*steering;
  const spin=turn*Math.hypot(orbit,ahead)/m.radius;
  return {angle,spin};
}

export function practice(s:Workshop,car:Group,m:Measures,f:Finishes,tyres:ReturnType<typeof wheels>,steering?:Group) {
  const amber=s.group(car);
  amber.name='Intermitente derecho';
  s.light(amber,2.358,.744,.697,.727,.512,'#ffa008',1.31);
  s.light(amber,-2.231,.886,.913,.45,.315,'#ffa008',1.13);
  s.light(amber,.707,1.157,1.152,.544,.36,'#ffb32e',1.25);
  s.light(amber,2.684,.011,.938,1.68,.74,'#ff9100',.281,'floor');
  s.light(amber,-2.684,.011,.924,1.367,.724,'#ff9100',.196,'floor');
  const braking=s.group(car);
  braking.name='Luces de freno';
  for(const d of [-1,1]){
    s.light(braking,-2.163,.907,.943*d,.503,.213,'#ff371d',.738);
    s.light(braking,-2.657,.012,.76*d,1.66,.794,'#ff1b12',.319,'floor');
  }
  s.pack(braking);
  const shade=s.group(car);
  s.shadow(shade,0,.005,0,6.12,3.456,.98);
  for(const {hub} of tyres.hubs)s.shadow(shade,hub.position.x,.006,hub.position.z,1.073,.749,.979);
  s.pack(shade);
  s.pack(amber);

  let cursor=0,last=-1,rate=0,indicatorTime=0;
  const update=(t:number)=>{
    const dt=last<0?0:Math.min(.086,Math.max(0,t-last));
    last=t;
    const target=s.action('autoescuela-agora')>.5?1:-1;
    const settled=target===1?cursor===manoeuvre.duration:cursor===0;
    if(settled&&rate===0&&t>0)return;
    if(settled)rate=0;
    else rate+=(target-rate)*(1-Math.exp(-dt*12.7));
    cursor=Math.max(0,Math.min(manoeuvre.duration,cursor+rate*dt));
    indicatorTime=settled?0:indicatorTime+dt;
    amber.visible=!settled&&indicatorTime%.69<.348;
    f.signal.color.set(amber.visible?'#ff9104':'#665337');
    f.reverse.color.set(rate<-.12?'#fffdf1':'#84919a');
    // Press the pedal before a direction change, then decelerate to a
    // controlled stop. Both lamps and the spill on the tiles switch together.
    const arrival=target>0?cursor:manoeuvre.duration-cursor;
    const reversing=target*rate<.71;
    braking.visible=!settled&&(reversing||(arrival>1.91&&arrival<3.41));
    f.stop.emissiveIntensity=braking.visible?1.98:.177;
    const pose=poseAt(cursor,m.axle);
    if(steering)steering.rotation.x=pose.steering*5.96;
    car.rotation.y=-pose.angle;
    // Showroom origin is 3.5 mm above the polished tile and the
    // polygonal tyre is inset slightly between two tread samples.
    car.position.set(pose.x,-.0046,pose.z);
    for(const {hub,brake,end,d} of tyres.hubs) {
      const {angle,spin}=tyreAt(m,tyres.center,end,d,pose.turn,pose.steering);
      hub.rotation.set(0,-angle,-spin,'YXZ');
      if(brake)brake.rotation.z=spin;
    }
  };
  update(0);
  s.turns.push(update);
}
