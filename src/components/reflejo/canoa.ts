import * as T from 'three';
import type {Body,Ground} from './ground';
import type {instrument} from './sound';
import {Yard} from './vega/puebla';
import {aguaNavegable} from './vega/ribera';
import {recycle} from './pistas-formas';
import type {Avatar} from './controls';
import {bladeCurve,bladeTip,rowing} from './canoa-manos';

const {cos,sin,abs,PI,min,hypot}=Math;
type Point=[number,number,number];
type Pose={x:number;z:number;yaw:number};
export const amarres=[
  {x:3809.25,z:4509.85,yaw:-1.46},
  {x:4075.97,z:4433.52,yaw:2.04}
];

function model(mobile:boolean,colour:number){
  const root=new T.Group(),hull=new Yard(),paddle=new Yard();
  const oak=0xa26939,cream=0xffe7ac,ink=0x203535;
  const count=mobile?18:32;
  // Rocker at both stems, rounded bilge, inset lining and ash gunwales.
  function section(side:number,i:number,j:number):Point{
    const t=2*i/count-1,w=.46*(1-.985*Math.pow(abs(t),2.21));
    return [side*w*[0,.69,.97,1,1,.946,.91,.66,0][j],
      [-.14,-.098,.091,.224,.255,.255,.111,.065,.065][j]+.228*t**6,2.1*t];
  }
  for(const s of [-1,1]){
    for(let i=0;i<count;i++){
      for(let j=0;j<8;j++){
        const a=section(s,i,j),b=section(s,i+1,j),c=section(s,i+1,j+1),d=section(s,i,j+1);
        const tint=[ink,colour,colour,cream,oak,0xc89055,0xad6d40,0xb27b43][j];
        if(s<0)hull.quad(a,b,c,d,tint);else hull.quad(a,d,c,b,tint);
      }
      hull.rod(section(s,i,4),section(s,i+1,4),.017,oak);
      if(i%2===0&&i>1&&i<count-1)for(let j=5;j<8;j++)hull.rod(section(s,i,j),section(s,i,j+1),.012,0x754028);
    }
    for(const z of [-1.17,.54]){
      const w=z<0?.61:.79;
      hull.box(s*w*.42,.211,z,.048,.045,.30,oak);
      for(let i=0;i<6;i++)hull.box(0,.224,z+.041*i-.102,w,.024,.036,i%2?0xd19758:0xc68a4d);
    }
    hull.rod([0,.31,1.52*s],[0,.439,2.08*s],.025,oak);
    paddle.rod([0,0,0],[1.04*s,0,0],.016,ink,0,.016,12);
    paddle.rod([.37*s,0,0],[.088*s,0,0],.018,0x944522,0,.018,12);
    for(const x of [.087,.364]){
      paddle.rod([x*s,0,0],[(x+.008)*s,0,0],.019,cream,0,.019,12);
    }
    for(let i=0;i<9;i++){
      const blade=(n:number,v:number):Point=>[s*(bladeTip-.052*(9-n)),v*(.022+.077*sin(n*PI/9)),bladeCurve*(n/9)**2];
      paddle.quad(blade(i,-1),blade(i+1,-1),blade(i+1,1),blade(i,1),i===2?cream:0xe79130);
    }
  }
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.5,vertexColors:true});
  const boat=new T.Mesh(hull.finish(),mat),oar=new T.Mesh(paddle.finish(),mat);
  boat.receiveShadow=true;boat.castShadow=!mobile;
  root.add(boat,oar);root.name='Canoa del Guadiana';
  return {root,oar};
}

function clear(x:number,z:number,yaw:number){
  const s=sin(yaw),c=cos(yaw);
  if(aguaNavegable(x,z)===undefined)return false;
  for(const d of [-1,1]){
    if(aguaNavegable(x+1.94*d*s,z+1.94*d*c)===undefined)return false;
    if(aguaNavegable(x+.43*d*c,z-.43*d*s)===undefined)return false;
  }
  return true;
}

const standard:Avatar={kind:1,color:1};
export function canoas(scene:T.Scene,ground:Ground,mobile:boolean,sound?:Pick<ReturnType<typeof instrument>,'hit'>,
  avatar?:()=>Avatar,camera?:T.PerspectiveCamera){
  const boats:(Pose&{view?:ReturnType<typeof model>})[]=amarres.map(a=>({...a}));
  let hands:ReturnType<typeof rowing>|undefined;
  let boat:typeof boats[number]|undefined,body:Body|undefined;
  let speed=0,turn=0,press=false,stroke=0,effort=0,angle=0;
  let angling=false;
  function near(b:Body){
    if(b.y>1.1||b.y<-.95||b.z<2200)return;
    return boats.find(a=>hypot(a.x-b.x,a.z-b.z)<2.78&&clear(a.x,a.z,a.yaw));
  }
  function cue(b:Body){
    return boat?'Desembarcar':near(b)?'Coger canoa':undefined;
  }
  function start(b:Body){
    if(boat)return;
    boat=near(b);
    if(!boat)return;
    body=b;speed=turn=stroke=effort=angle=0;press=false;
    Object.assign(b,{x:boat.x,z:boat.z,y:.103,vx:0,vy:0,vz:0,swimming:false,grounded:true});
    sound?.hit('wood',0,.35,.8);
    return {yaw:boat.yaw,pitch:-.29};
  }
  function stop(){
    if(!boat||!body)return;
    const {x,z,yaw}=boat;
    // Search only a step from the hull. In open water slip into a swim.
    let landed=false;
    for(const d of [1.05,1.58,2.15,2.57]){
      for(let i=0;i<12;i++){
        const a=yaw+PI*i/6,px=x+cos(a)*d,pz=z-sin(a)*d;
        if(aguaNavegable(px,pz)!==undefined)continue;
        const y=ground.floor(px,pz,0);
        if(y<-.12||y>.52||!ground.safe({x:px,y,z:pz},true))continue;
        Object.assign(body,{x:px,y,z:pz});landed=true;break;
      }
      if(landed)break;
    }
    if(!landed){
      let px=x,pz=z;
      for(const side of [1,-1]){
        const a=x+side*cos(yaw),b=z-side*sin(yaw);
        if(aguaNavegable(a,b)!==undefined){px=a;pz=b;break}
      }
      Object.assign(body,{x:px,z:pz,y:(aguaNavegable(px,pz)??.047)-.66});
    }
    Object.assign(body,{vx:0,vz:0,vy:0,grounded:true,swimming:!landed});
    sound?.hit('water',0,.49,.93);
    hands?.detach();
    boat=body=undefined;press=false;
  }
  function step(dt:number,forward:number,side:number){
    if(!boat||!body)return 0;
    const {x,z,yaw}=boat;
    const force=T.MathUtils.clamp(forward||Number(press),-1,1);
    speed=T.MathUtils.damp(speed,force*(force>0?4.7:2.1),force?1.67:.86,dt);
    turn=T.MathUtils.damp(turn,-side*1.48,5,dt);
    effort=T.MathUtils.damp(effort,min(1,abs(force)+abs(side)),5,dt);
    const heading=yaw+dt*turn;
    const next=clear(x,z,heading)?heading:yaw;
    const dx=-sin(next)*dt*speed,dz=-cos(next)*dt*speed;
    if(clear(x+dx,z+dz,next)){
      boat.x+=dx;boat.z+=dz;
    }else speed=0;
    boat.yaw=next;
    const prev=stroke;
    stroke+=dt*(2.5+abs(speed)*.48)*effort;
    if(Math.floor(prev/PI)!==Math.floor(stroke/PI))sound?.hit('water',.55*cos(stroke),.28,.85+effort*.28);
    angle+=dt*1.41;
    Object.assign(body,{x:boat.x,z:boat.z,y:.103,vx:-sin(next)*speed,vz:-cos(next)*speed,vy:0,grounded:true,swimming:false});
    return next-yaw;
  }
  function update(dt:number,time:number,b:Body){
    for(const [i,a] of boats.entries()){
      const distance=(a.x-b.x)**2+(a.z-b.z)**2;
      if(distance>125**2||aguaNavegable(a.x,a.z)===undefined){
        if(a.view)a.view.root.visible=false;
        if(a!==boat&&distance>240**2)Object.assign(a,amarres[i]);
        continue;
      }
      if(!a.view){a.view=model(mobile,i?0xd86325:0x187470);scene.add(a.view.root)}
      const {root,oar}=a.view,on=a===boat;
      root.visible=true;
      root.position.set(a.x,.047+.011*sin(1.7*time),a.z);
      root.rotation.set(.008*cos(time),a.yaw,.017*sin(1.3*time)+(on?.022*cos(stroke)*effort:0),'YXZ');
      oar.visible=!on||!angling;
      if(on&&angling)continue;
      if(on){
        const player=avatar?.()??standard;
        if(!hands||hands.color!==player.color||hands.kind!==player.kind){
          hands?.dispose();
          hands=rowing(mobile,player);
        }
        hands.update(root,oar,dt,time,stroke,effort,speed,turn,camera?.aspect??1);
      }else{
        oar.position.set(.13,.252,-.23);oar.rotation.set(-PI/2,PI/2,0,'YXZ');
      }
    }
  }
  function status(){
    return {title:'Canoa · Guadiana',score:(abs(speed)*3.6).toFixed(1).replace('.',',')+' km/h',
      hint:mobile?'Mantén para remar · Gira con el joystick':'Remar · W/S avanzar o retroceder · A/D girar',button:'Remar'};
  }
  return {cue,start,step,stop,update,status,pulse(down:boolean){press=down},
    fishing(active:boolean){
      if(angling===active)return;
      angling=active;
      if(angling){hands?.detach();press=false}
    },
    get active(){return !!boat},get eye(){return 1.046+.016*sin(angle)+.013*effort*cos(stroke*2)},
    dispose(){hands?.dispose();for(const a of boats)if(a.view)recycle(a.view.root);boat=body=undefined}};
}
