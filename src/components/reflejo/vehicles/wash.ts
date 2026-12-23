import { BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, type Scene } from 'three';

const angle=1.4119926706370742;
export const tunnel={
  x:3069.52-44.07*Math.cos(angle)-.069*Math.sin(angle),
  z:275.94+44.07*Math.sin(angle)-.069*Math.cos(angle),
  yaw:angle-.176,
};
type Car={x:number;y:number;z:number;speed:number};
export function inTunnel(p:Car){
  const dx=p.x-tunnel.x,dz=p.z-tunnel.z;
  if(Math.abs(dx)>12||Math.abs(dz)>12||Math.abs(p.y)>.85)return false;
  const c=Math.cos(tunnel.yaw),s=Math.sin(tunnel.yaw);
  return Math.abs(dx*c-dz*s)<1.86&&Math.abs(dx*s+dz*c)<9;
}
export function washing(scene?:Scene,mobile=false) {
  let drops:Points<BufferGeometry,PointsMaterial>|undefined;
  let time=0;
  function stop(){
    time=0;if(drops)drops.visible=false;
  }
  function step(p:Car,dt:number,mud:number) {
    if(!inTunnel(p)||Math.abs(p.speed)>2.7||mud<=0){if(time)stop();return}
    const start=time===0;
    time+=dt;
    if(!drops&&scene){
      const geometry=new BufferGeometry();
      geometry.setAttribute('position',new Float32BufferAttribute(new Float32Array((mobile?144:340)*3),3));
      drops=new Points(geometry,new PointsMaterial({transparent:true,size:.05,color:0xdeffff,opacity:.73,depthWrite:false}));
      drops.frustumCulled=false;
      drops.name='Lavado · cortina de agua';
      drops.rotation.y=tunnel.yaw;
      scene.add(drops);
    }
    if(drops){
      drops.visible=true;
      drops.position.set(p.x,p.y,p.z);
      const positions=drops.geometry.attributes.position;
      for(let i=0;i<positions.count;i++){
        const f=(i*.2481+time*1.72)%1;
        positions.setXYZ(i,(i%2?1:-1)*(.46+(i*.1283)%1+.34*f),3.29-f*(1.55+i%5*.42),Math.sin(time*1.84)*2+.63*Math.sin(i*1.272+f));
      }
      positions.needsUpdate=true;
    }
    const clean=Math.max(0,mud-dt*.35);
    if(!clean)stop();
    return {start,mud:clean};
  }
  return {step,stop,dispose(){stop();drops?.geometry.dispose();drops?.material.dispose();drops?.removeFromParent()}};
}
