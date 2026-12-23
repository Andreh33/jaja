import * as T from 'three';
import type { Ground } from '../ground';
import { assembly, recycle } from '../pistas-formas';

type Position = { x: number; y: number; z: number };

function helicopter(mobile: boolean) {
  const root = new T.Group(), fuselage = assembly(), rotor = assembly(), tail = assembly();
  const white = 0xeeede6, glass = 0x112637, green = 0x074931, metal = 0x273337;
  const ellipsoid = (x: number,y: number,z: number,w: number,h: number,d: number,color: number) =>
    fuselage.put(new T.SphereGeometry(1,mobile ? 12 : 20,10),x,y,z,color,w,h,d);
  // Nose points along local +Z, with the tail boom clearing the rear skid.
  ellipsoid(0,0,0,1.08,1.12,2.7,white);
  ellipsoid(0,-.06,.12,1.12,.81,2.59,green);
  ellipsoid(0,.29,1.1,1.055,.79,1.68,glass);
  ellipsoid(0,1,-.65,.73,.45,1.68,white);
  ellipsoid(0,-.98,1.3,.27,.25,.27,metal);
  fuselage.bar([0,.05,-1.62],[0,.64,-7.12],.67,green,12,.14);
  fuselage.bar([0,.44,-6.84],[0,2.16,-7.29],.37,white,8,.13);
  fuselage.bar([0,1,0],[0,1.79,0],.09,metal);
  fuselage.box(0,.82,-5.66,3.04,.062,.56,white);
  fuselage.bar([0,.43,2.76],[0,.98,1.97],.036,white);
  for (const sign of [-1,1]) {
    const x = sign*.98;
    for (const z of [-1.34,.83]) fuselage.bar([x*.57,-.62,z],[x,-1.53,z],.05,metal);
    fuselage.bar([x,-1.53,-2.16],[x,-1.53,1.87],.065,metal);
    fuselage.bar([x,-1.53,1.87],[x,-1.31,2.21],.065,metal);
    fuselage.box(x,.33,-.38,.086,.63,.94,glass);
    fuselage.bar([x*.47,1.04,-1.2],[x*.47,1.26,-2.22],.22,metal,12,.17);
    rotor.box(sign*2.7,0,0,5.25,.04,.18,metal);
    rotor.box(sign*5.31,0,0,.32,.045,.18,0xedc650);
    tail.box(0,0,sign*.59,.045,.16,1.16,metal);
  }
  rotor.box(0,0,0,.18,.04,10.56,metal);
  const blades = rotor.mesh('Rotor principal'), stabilizer = tail.mesh('Rotor de cola');
  blades.position.y = 1.77; stabilizer.position.set(.35,1.09,-7.01);
  const beacon = new T.Mesh(new T.SphereGeometry(.115,8,6),new T.MeshBasicMaterial({color:0xff361b}));
  beacon.position.set(0,2.22,-7.29);
  root.add(fuselage.mesh('Apoyo aéreo · Guardia Civil',.35,.2),blades,stabilizer,beacon);
  root.name = 'Patrulla aérea';
  return {root, blades, stabilizer, beacon};
}

// Procedural penumbra; no extra lights, textures or shadow passes on mobile.
function lightVolume(foot: boolean) {
  const geometry = foot ? new T.PlaneGeometry(2,2) : new T.CylinderGeometry(.022,1,1,24,1,true);
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    side:foot ? T.FrontSide : T.BackSide,
    vertexShader:`varying vec2 vUV;
      void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUV;
      void main(){
        float intensity=${foot ? '.42*(1.-smoothstep(.16,.5,distance(vUV,vec2(.5))))' : '.045+.23*pow(vUV.y,4.)'};
        gl_FragColor=vec4(.98,.94,.79,intensity);
      }`
  });
  return new T.Mesh(geometry,material);
}

export function airPatrol(scene:T.Scene,ground:Ground,mobile:boolean) {
  const group = new T.Group(), last = new T.Vector3(), aim = new T.Vector3(), unit = new T.Vector3(0,1,0);
  const light = new T.Vector3(), direction = new T.Vector3();
  let chopper: ReturnType<typeof helicopter> | undefined;
  let beam:ReturnType<typeof lightVolume>, patch:ReturnType<typeof lightVolume>;
  let elapsed=0, check=0, obstruction=Infinity;
  function reset() { group.visible=false; elapsed=check=0; obstruction=Infinity }
  function update(dt:number, target:Position, wanted:boolean, hidden:boolean) {
    if (!wanted) { reset(); return }
    elapsed+=dt;
    if (!hidden) last.set(target.x,target.y,target.z);
    if (elapsed < 12 || hidden && !group.visible) return;
    if (!chopper) {
      chopper=helicopter(mobile); beam=lightVolume(false); patch=lightVolume(true);
      patch.rotation.x=-Math.PI*.5;
      group.add(chopper.root,beam,patch);
      scene.add(group);
    }
    const {root,blades,stabilizer,beacon}=chopper;
    const age=elapsed-12, a=age*.32, range=22+65*Math.exp(-age*.74);
    const x=last.x+Math.sin(a)*range, z=last.z+Math.cos(a)*range;
    const y=last.y+33+Math.sin(age*1.1)*.86;
    if (!group.visible) { root.position.set(x,y,z); aim.copy(last) }
    group.visible=true;
    const follow=1-Math.exp(-dt*2.7);
    root.position.x+=(x-root.position.x)*follow;
    root.position.y+=(y-root.position.y)*follow;
    root.position.z+=(z-root.position.z)*follow;
    root.rotation.set(-.073+Math.cos(a)*.024,Math.atan2(last.x-root.position.x,last.z-root.position.z),.14,'YXZ');
    blades.rotation.y=age*25; stabilizer.rotation.x=-age*37;
    beacon.visible=age%1<.14;
    const spread=hidden ? 11 : 1.7;
    aim.x+=(last.x+spread*Math.sin(age*1.33)-aim.x)*follow;
    aim.z+=(last.z+spread*Math.cos(age*1.71)-aim.z)*follow;
    aim.y=ground.surfaceHeight(aim.x,aim.z,last.y)+.062;
    light.set(0,-.98,1.3).applyQuaternion(root.quaternion).add(root.position);
    direction.subVectors(aim,light);
    const distance=Math.max(1,direction.length());
    direction.normalize();
    // Stop the cone at a rooftop or facade instead of illuminating through it.
    if ((check-=dt)<=0) {
      check=mobile?.14:.062;
      const hit=ground.ray(light,direction,distance,'aim',o=>o.part.solid!==false&&!o.part.automobile&&o.part.traffic===undefined&&!o.part.motion);
      obstruction=hit.length+1<distance ? hit.length : Infinity;
    }
    const length=Math.min(distance,obstruction), width=4.5*length/distance;
    beam.position.copy(light).addScaledVector(direction,length*.5);
    beam.quaternion.setFromUnitVectors(unit,direction.negate());
    beam.scale.set(width,length,width);
    patch.visible=length>=distance;
    patch.position.copy(aim); patch.scale.setScalar(width*1.3);
    return Math.hypot(root.position.x-target.x,root.position.y-target.y,root.position.z-target.z);
  }
  reset();
  return { update,reset,get active(){return group.visible},dispose(){recycle(group)} };
}
