import * as T from 'three';
import type { Body,Ground } from '../ground';
import {batch} from './yard';
import {at,distance,vegetable,type Point} from './land';
import type {MountPosition} from './motion';
import type {HorsePose} from './horse';
import type {PlayerModel} from './visual';
import {stage,type BedAction,type FarmSave} from './state';
import {vegetablesInfo,type Vegetable} from './produce';

export const tractorAction=104;
export const parkTractor=(origin:Point)=>at(origin,24.5,6.6);
const {abs,cos,sin,min,max,PI}=Math;
const origin={x:0,z:0};

// Farm implement, not a road vehicle. Its right or left arm can reach the
// raised beds without climbing over their timber sleepers.
export function implement(farm:FarmSave,at:Point,plot:Point,seeds:Vegetable,now:number) {
  let bed=-1,near=4.26;
  for(let i=0;i<4;i++){
    const d=distance(at,vegetable(plot,i));
    if(d<near){near=d;bed=i;}
  }
  if(bed<0)return;
  const b=farm.beds[bed],soil=stage(b,now);
  const action:BedAction|undefined=soil==='ready'?'harvest':soil==='bare'?'dig':soil==='furrow'?'seed':soil==='sown'?'water':undefined;
  const title=action==='harvest'?'Recoger '+vegetablesInfo[b.variety??'carrot'].plural:
    action==='dig'?'Arar':action==='seed'?'Sembrar '+vegetablesInfo[seeds].plural:action==='water'?'Regar':'Creciendo';
  return {bed,action,title} as const;
}

export function tractorDrive(start:MountPosition,plot:Point){
  let speed=0,yaw=start.yaw,turn=0,braking=false,blocked=false;
  function clear(ground:Ground,x:number,z:number,y:number,angle:number,occupied?:(x:number,z:number)=>boolean){
    if(abs(x-plot.x)>42||abs(z-plot.z)>27)return false;
    const s=sin(angle),c=cos(angle);
    for(const dx of [-.47,0,.47])for(const dz of [-1.12,-.57,0,.57,.99]){
      const px=x+c*dx+s*dz,pz=z-s*dx+c*dz;
      if(ground.inWater(px,pz,y)||!ground.safe({x:px,y,z:pz,tall:2.33},true)||occupied?.(px,pz))return false;
    }
    return true;
  }
  return {
    clear,
    get speed(){return abs(speed);},get turn(){return turn;},get yaw(){return yaw;},
    get distance(){return 0;},get grade(){return 0;},get air(){return 'Labor';},
    cycle(){return 'Labor';},brake(on:boolean){braking=on;},
    step(ground:Ground,b:Body,dt:number,forward:number,steer:number,sprint:boolean,occupied?:(x:number,z:number)=>boolean){
      const request=braking?0:max(-2.2,min(1,forward)*(sprint?6.2:3.98));
      const ease=braking?11:request===0?6.4:3.62;
      speed+=max(-dt*ease,min(dt*ease,request-speed));
      turn+=(steer-turn)*(1-Math.exp(-dt*12));
      const slices=max(1,Math.ceil(abs(speed)*dt/.141));
      const old=yaw;
      let hit=false;
      for(let j=0;j<slices;j++){
        const d=speed*dt/slices,a=yaw-turn*d*.487;
        const x=b.x-sin(a)*d,z=b.z-cos(a)*d;
        const y=ground.floor(x,z,b.y);
        if(abs(y-b.y)>.173||!clear(ground,x,z,y,a,occupied)){speed=0;hit=true;break;}
        b.x=x;b.z=z;b.y=y;yaw=a;
      }
      const delta=yaw-old,warn=hit&&!blocked;
      blocked=hit;yaw=Math.atan2(sin(yaw),cos(yaw));
      b.vx=-sin(yaw)*speed;b.vz=-cos(yaw)*speed;b.vy=0;
      return {delta,warn};
    }
  };
}

function wheel(radius:number,width:number){
  const {put,finish}=batch(origin);
  for(let i=0;i<24;i++){
    const a=2*PI*i/24;
    for(const s of [-1,1])put(s*width*.213,radius*.949*cos(a),radius*.949*sin(a),width*.56,.096*radius,.126*radius,
      '#2b2d2b','box',s*.483,a);
  }
  const detail=finish();
  const tyre=new T.Mesh(new T.TorusGeometry(radius*.731,radius*.235,10,26),new T.MeshStandardMaterial({color:'#191b1d',roughness:.88}));
  tyre.rotation.y=PI/2;tyre.scale.z=width/(radius*.47);tyre.castShadow=tyre.receiveShadow=true;
  const core=new T.Mesh(new T.CylinderGeometry(radius*.536,radius*.536,width*.87,20),new T.MeshStandardMaterial({color:'#ecb431',metalness:.27,roughness:.37}));
  core.rotation.z=PI/2;
  const hub=new T.Mesh(new T.CylinderGeometry(radius*.264,radius*.264,width*1.03,14),new T.MeshStandardMaterial({color:'#bd7521',metalness:.36}));
  hub.rotation.z=PI/2;
  detail.root.add(tyre,core,hub);
  return {root:detail.root,dispose(){
    detail.dispose();
    for(const mesh of [tyre,core,hub]){mesh.geometry.dispose();mesh.material.dispose();}
  }};
}

export function tractorModel(){
  const {put,finish}=batch(origin),steel='#343d3c',green='#34654b',paint='#52844d',rubber='#21292a';
  put(0,.462,-.079,.75,.32,2.24,steel);
  put(0,.762,-.093,1.08,.14,2.07,green);
  put(0,1.017,-.805,.695,.637,1.197,green);
  put(0,1.274,-.797,.741,.304,1.298,paint,'leaf');
  put(0,1.013,-1.412,.582,.391,.041,rubber);
  for(let i=0;i<9;i++)put(0,.863+i*.039,-1.44,.523,.012,.022,'#606d67');
  put(0,.596,-1.361,1.081,.172,.241,steel);
  put(0,1.163,-1.448,.091,.081,.017,'#d7e3bd','box',0,0,.785);
  put(0,.561,-1.486,.351,.104,.016,'#ede5d0');
  put(0,.976,.43,.544,.146,.489,rubber);
  put(0,.818,.445,.313,.218,.323,steel);
  put(0,1.206,.687,.513,.468,.096,rubber,'box',0,.17);
  put(0,1.117,-.201,.067,.49,.067,steel,'pole',0,.53);
  put(0,1.345,-.062,.353,.054,.336,rubber,'pole',0,.48);
  put(.279,1.673,-1.041,.071,.795,.071,steel,'pole');
  put(.279,2.051,-1.065,.079,.13,.079,steel,'pole',0,-.418);
  for(const s of [-1,1]){
    put(s*.482,1.553,.88,.084,1.51,.082,steel);
    put(s*.488,2.126,.815,.061,.079,.476,steel,'box',0,-.55);
    put(s*.296,1.218,-1.406,.115,.115,.073,'#fff1c8','light');
    put(s*.359,1.184,-.803,.027,.063,.952,'#f1bd4c');
    put(s*.546,1.195,.584,.397,.077,.958,paint);
    put(s*.546,1.086,.034,.397,.078,.304,green,'box',0,-.75);
    put(s*.544,1.216,1.073,.129,.072,.054,'#cb4639','light');
    put(s*.56,.961,1.179,.361,.357,.043,rubber,'box',0,.17);
    put(s*.324,.412,1.136,.045,.052,.519,steel,'box',0,.173);
    put(s*.32,.574,1.196,.048,.571,.054,steel,'box',0,-.51);
    put(s*.618,1.893,.77,.191,.036,.036,steel);
    put(s*.711,1.947,.755,.14,.208,.051,rubber);
    put(s*.711,1.947,.721,.114,.181,.019,'#a8bfc7');
    put(s*.569,.395,-.031,.277,.073,.331,steel);
    put(s*.613,.523,-.012,.045,.244,.056,rubber);
    for(let i=0;i<6;i++)put(s*.355,1.012,-1.234+i*.044,.021,.181,.024,rubber,'box',0,.172);
    for(let i=0;i<2;i++)put(s*.403,1.08,.218+i*.11,.047,.386,.044,rubber,'pole',0,.14);
  }
  put(0,2.282,.88,1.047,.096,.082,steel);
  put(0,.373,1.37,.732,.107,.095,green);
  put(0,.709,1.089,.321,.142,.051,'#ede5d0');
  for(let i=0;i<7;i++)put((i-3)*.035,.702,1.118,.007,.063,.01,steel);
  put(0,2.358,.38,1.42,.09,1.43,paint);
  put(-.498,2.478,.792,.14,.164,.14,'#ec9024','light');
  put(0,.022,0,1.82,.017,3.54,'#15150f','shadow');
  const cab=finish();
  cab.root.name='La Vega · Tractor de huerta';
  const wheels=[wheel(.583,.32),wheel(.583,.32),wheel(.391,.236),wheel(.391,.236)];
  wheels.forEach((v,i)=>{
    const rear=i<2;
    v.root.position.set((i%2?1:-1)*.605,rear?.583:.391,rear?.604:-.901);
    cab.root.add(v.root);
  });
  let rotation=0;
  const harrow=batch(origin);
  harrow.put(0,0,0,1.51,.128,.145,'#b64420');
  for(let i=-4;i<=4;i++){
    harrow.put(.155*i,-.126,0,.037,.312,.061,steel,'box',0,-.18);
    harrow.put(.155*i,-.242,.062,.105,.044,.162,rubber,'box',0,.3);
    harrow.put(.155*i,.072,0,.052,.032,.069,'#b7927c');
  }
  const arm=harrow.finish();
  cab.root.add(arm.root);
  function update(p:MountPosition,steer:number,travel:number){
    rotation-=travel;
    cab.root.position.set(p.x,p.y,p.z);cab.root.rotation.y=p.yaw;
    arm.root.position.set(0,.389+.014*sin(rotation*4.213),1.457);
    wheels.forEach(({root},i)=>root.rotation.set(rotation/(i<2?.583:.391),i<2?0:-.473*steer,0,'YXZ'));
  }
  return {root:cab.root,update,dispose(){cab.dispose();arm.dispose();wheels.forEach(v=>v.dispose());}};
}

export function tractorPilot(model:PlayerModel,p:HorsePose,dt:number,time:number){
  model.root.visible=true;
  model.root.position.set(p.x+.332*sin(p.yaw),p.y+1.771,p.z+.332*cos(p.yaw));
  model.root.rotation.set(0,p.yaw+PI,0,'YXZ');
  model.pilot(dt,p.turn,time,'school');
}
