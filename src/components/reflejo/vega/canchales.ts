import * as T from 'three';
import type { Terrain } from './altimetry';
import type { River } from './cauces';
import { Yard } from './puebla';

// One signal per scene. A second preview or a disposed fishing rig must not
// leave an invisible float in the live game.
const signals = new WeakMap<T.Scene,T.Vector3>();
export function floatSignal(scene:T.Scene) {
  let signal=signals.get(scene);
  if (!signal) { signal=new T.Vector3(); signals.set(scene,signal); }
  return signal;
}

// Draw the actual reservoir outline and its islands, including the bays
// beyond the far clip plane. Heights come from the low-resolution MDT25.
// The three bands are a visual horizon only. Swimming and casting always use
// the unmodified water polygon. One cached geometry, no ray casts per frame.
export function bankProfile(lake:River, terrain:Pick<Terrain,'elevation'>, mobile:boolean) {
  const pos:number[]=[], colors:number[]=[], indices:number[]=[];
  const tint=new T.Color();
  const level=terrain.elevation(11195,-7342);
  const push=(x:number,y:number,z:number,hex:number,light:number)=>{
    pos.push(x,y,z);
    tint.setHex(hex).multiplyScalar(light);
    colors.push(tint.r,tint.g,tint.b);
  };
  const relief=(x:number,z:number)=>{
    const y=terrain.elevation(x,z)-level;
    return Number.isFinite(y)?Math.max(0,Math.min(42,y)):0;
  };
  for (const [ring,xy] of [lake[3],...(lake[4]??[])].entries()) {
    let area=0;
    for (let i=0,j=xy.length-2;i<xy.length;j=i,i+=2)
      area+=xy[j]*xy[i+1]-xy[j+1]*xy[i];
    const side=(area>0?1:-1)*(ring===0?1:-1);
    const first=pos.length/3;
    let u=first;
    for (let i=0;i<xy.length;i+=2) {
      const j=(i+2)%xy.length;
      const x=xy[i]/10,z=xy[i+1]/10;
      const dx=xy[j]/10-x,dz=xy[j+1]/10-z;
      const length=Math.hypot(dx,dz);
      if (length<.01) continue;
      const nx=side*dz/length,nz=-side*dx/length;
      const count=Math.ceil(length/(mobile?18:11));
      for (let k=0;k<count;k++) {
        const a=x+dx*k/count,b=z+dz*k/count;
        const soil=relief(a+nx*34,b+nz*34);
        const ridge=Math.max(soil,relief(a+nx*94,b+nz*94),relief(a+nx*217,b+nz*217));
        const seed=Math.sin(.131*a+.173*b)+.37*Math.cos(.26*b-.084*a);
        const height=2.1+soil*.42+1.39*seed;
        // The narrow mud apron follows the real edge, also in the foreground.
        push(a-nx*.23,.053,b-nz*.23,0x55452f,.83+.14*seed);
        push(a+nx*(.49+.14*seed),.061,b+nz*(.49+.14*seed),0x897755,.91+.11*seed);
        push(a+nx*7,height,b+nz*7,seed>0?0x566338:0x75814b,.87+.11*seed);
        push(a+nx*29,Math.max(height+.35,ridge*.68+3.1),b+nz*29,0x858366,.94+.06*seed);
        if(u!==first) for(let m=0;m<3;m++) {
          const n=u+m;
          indices.push(n-4,n-3,n,n-3,n+1,n);
        }
        u+=4;
      }
    }
    if(u>first+4) for(let m=0;m<3;m++)
      indices.push(u-4+m,u-3+m,first+m,u-3+m,first+m+1,first+m);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function distantShore(lake:River, terrain:Terrain, mobile:boolean) {
  const geometry=bankProfile(lake,terrain,mobile);
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.customProgramCacheKey=()=> 'vega-canchales-mdt-1';
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 ray=position.xz-cameraPosition.xz;
      float rangeToBank=length(ray);
      // Lower the distant vegetation into the surveyed ground as the
      // physical grove takes over. Keep the shoreline itself at grade.
      transformed.y=mix(-1.1,position.y,position.y<.09?1.:smoothstep(122.,216.,rangeToBank));
      if(rangeToBank>172.){
        float projected=172.+104.*(1.-exp((172.-rangeToBank)/104.));
        transformed.xz=cameraPosition.xz+ray*(projected/rangeToBank);
        transformed.y*=mix(.53,1.,projected/rangeToBank);
      }
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      #if defined(USE_FOG) && defined(FOG_EXP2)
        float haze=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.55);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,haze);
      #endif
    `);
  };
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Los Canchales · perfil del embalse';
  mesh.frustumCulled=false;
  return {mesh,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}};
}

// A willow root in the shallows, left of the casting lane. All branches
// share the same mesh and dip below the water plane.
export function willowRoot() {
  const f=new Yard();
  const root=0x5e4930;
  f.rod([0,-.085,.46],[.13,.37,-.04],.149,root,0,.123,7);
  f.rod([.13,.37,-.04],[.47,.128,-.416],.123,root,0,.071,7);
  for (let i=0;i<5;i++) {
    const x=i*.397-.38, z=-.87-.21*Math.sin(i*1.72);
    f.rod([.24,.249,-.21],[x,.111,z],.063,0x513922,0,.041,5);
    f.rod([x,.111,z],[x+.22*Math.sin(1.7*i),-.044,z-.42],.041,0x3c3123,0,.016,5);
  }
  const mesh=new T.Mesh(f.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.72}));
  mesh.name='Los Canchales · raíz sumergida';
  mesh.position.set(11172.97,0,-7320.16);
  mesh.rotation.y=-.6998;
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
