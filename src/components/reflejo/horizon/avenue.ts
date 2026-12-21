import * as T from 'three';
import { crown } from '../orchard';
import { Batch, finish, random, turn, type Point } from './batch';
import type { Palette } from './sun';

const branchesVertex = `
attribute vec3 color;
attribute float flex;
uniform float uTime;
uniform float uWet;
varying vec2 vUV;
varying vec3 vWorld;
varying vec3 vTint;
varying vec3 vNormal;
void main(){
  vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
  float broad=sin(p.x*.75+p.z*.43+uTime*1.6)+.5*sin(p.z*.347-uTime*2.7);
  float wind=flex*(.79+uWet*.81)*3.3;
  p+=vec3(.93,.18,.4)*wind*broad;
  vWorld=p;
  vUV=uv;
  vTint=color;
  vNormal=mat3(instanceMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const branchesFragment = `
uniform sampler2D uLeaves;
uniform float uDusk;
uniform float uWet;
uniform vec3 uSun;
varying vec2 vUV;
varying vec3 vWorld;
varying vec3 vTint;
varying vec3 vNormal;
void main(){
  vec4 leaf=texture2D(uLeaves,vUV);
  if(leaf.a<.32)discard;
  vec3 N=normalize(vNormal);
  float facing=max(dot(normalize(vWorld-cameraPosition),uSun),0.);
  float light=max(0.,dot(N,uSun));
  float backlight=facing*facing;
  vec3 c=leaf.rgb*vTint;
  c=mix(vec3(dot(c,vec3(.29,.57,.14))),c,.81);
  vec3 radiance=c*(mix(vec3(.47,.52,.57),vec3(.073,.131,.21),uDusk)+
    mix(vec3(1.34,.93,.53),vec3(.094,.15,.25),uDusk)*(light+.35*backlight)*(1.-uWet*.62));
  float depth=max(length(cameraPosition-vWorld)-8.,0.)*(.0035+uWet*.0041);
  float transmission=exp(-depth*(.24+depth*.64));
  vec3 fog=mix(vec3(.61,.623,.582)+backlight*vec3(.24,.172,.074),vec3(.044,.075,.132),uDusk);
  gl_FragColor=vec4(mix(fog,radiance,transmission),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

type Species = 'orange' | 'cypress' | 'palm';

/** Full crowns at the waterfront use the district's own texture and branch forms.
 * The far inclines retain their lighter, mipmapped stands. */
export function avenue(root: T.Group, sun: Palette) {
  const seed = random(36571);
  const groups = new Map<string,{ type: Species; frames: T.Matrix4[] }>();
  const wood = new Batch();
  const leaves = new T.Group();
  leaves.name = 'Arboleda del muelle';
  const material = new T.ShaderMaterial({
    name: 'Sombra de azahar', vertexShader: branchesVertex, fragmentShader: branchesFragment,
    uniforms: { ...sun.uniforms, uLeaves: { value: null } }, side:T.DoubleSide,
  });
  const units: T.InstancedMesh[] = [];
  function place(x:number,y:number,z:number,h:number,type:Species) {
    const territory = type+'-'+Math.floor(x/160)+'-'+Math.floor(z/180);
    let cluster=groups.get(territory);
    if (!cluster) {
      cluster={ type, frames:[] };
      groups.set(territory,cluster);
    }
    const a=seed()*turn;
    const trunk=h*(type==='palm'?.75:type==='orange'?.44:.42);
    const side=type==='palm'?.39:.13;
    const timber=type==='palm'?0x83684f:0x493b2c;
    const top: Point=[x+side*Math.cos(a),y+trunk,z+side*Math.sin(a)];
    const r=type==='palm'?.2:.129+h*.009;
    wood.beam([x,y-.19,z],top,r,timber,finish.plaster,r*.58,6);
    if(type==='orange') {
      for(let j=0;j<4;j++) {
        const angle=a+j*1.55;
        const end:Point=[top[0]+Math.cos(angle)*h*.152,top[1]+h*.15,top[2]+Math.sin(angle)*h*.152];
        wood.beam([top[0],top[1]-h*.131,top[2]],end,r*.46,timber,finish.plaster,r*.23,5);
      }
    }
    const w=type==='cypress'?h*.29:type==='palm'?h*.59:h*.74;
    const height=type==='cypress'?h*.93:type==='palm'?h*.48:h*.7;
    const matrix = new T.Matrix4().makeRotationY(a);
    matrix.scale(new T.Vector3(w,height,w));
    matrix.setPosition(top[0],y+h-height*.51,top[2]);
    cluster.frames.push(matrix);
  }

  return {
    add:place,
    finish() {
      if(!wood.length)return;
      root.add(wood.mesh(sun.paint,'Troncos del paseo'));
      const templates = new Map<Species,T.BufferGeometry>();
      for (const {type,frames} of groups.values()) {
        let template=templates.get(type);
        if (!template) {
          template=crown({x:0,y:0,z:0,w:1,h:1,d:1,color:'#385733',surface:'plant',foliage:type},true);
          templates.set(type,template);
        }
        const stands=new T.InstancedMesh(template,material,frames.length);
        for(let i=0;i<frames.length;i++)stands.setMatrixAt(i,frames[i]);
        stands.computeBoundingSphere();
        stands.name='Copas de '+(type==='orange'?'naranjo':type==='palm'?'palmera':'ciprés');
        units.push(stands);
        leaves.add(stands);
      }
      groups.clear();
      root.add(leaves);
      leaves.visible=false;
    },
    atlas(image:T.Texture) {
      material.uniforms.uLeaves.value=image;
      leaves.visible=true;
    },
    dispose() {
      for(const unit of units)unit.dispose();
      material.dispose();
    },
  };
}
