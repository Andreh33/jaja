import * as T from 'three';
import type { Yard } from './puebla';

// A straight run between two semicircular returns. The pool, lip and
// coping share the same centres to keep the water inside the stonework.
export function pila(f: Yard, mobile: boolean) {
  function outline(r: number) {
    const path: number[] = [];
    for (const sign of [-1,1]) for (let i=0;i<=16;i++) {
      const t = Math.PI*(i/16-.5);
      path.push(sign*(2.91+r*Math.cos(t)),sign*r*Math.sin(t));
    }
    return path;
  }
  f.prism(outline(1.38),.285,.742,0xceb885);
  f.prism(outline(1.423),.369,.442,0xdac69a);
  f.wall(outline(1.384),.739,.808,0xcdb27e);
  f.wall(outline(1.246),.735,.889,0x8dbfba,0,true);
  f.wall(outline(1.448),.805,.889,0xe3ce98);
  f.ground(outline(1.448),.889,0xf1dfae,0,[outline(1.246)]);
  f.ground(outline(1.447),.805,0xdcc492,0,[outline(1.37)]);
  f.ground(outline(1.246),.768,0x5a9486,3);
  for (let i=-3;i<=3;i++) {
    f.rod([i,.759,0],[i,.857,0],.05,0x47483e,3,.033,8);
    f.rod([i,.855,0],[i,1.22,0],.024,0xb6d5dc,4,.012,5);
    f.ring(i,.776,0,.227,.023,0xaacbcc,4,14);
  }
  // Trailing foliage spills over the inside bevel of the existing curb.
  const count=mobile?87:155;
  for(let i=0;i<count;i++){
    const a=2*Math.PI*i/count, x=5.984*Math.cos(a), z=3.573*Math.sin(a);
    const h=.375+.13*f.random();
    f.rod([x,.282,z],[x,h,z],.203, i%3?0x455b2a:0x5a6f36,2,.159,5);
    f.rod([x,h-.044,z],[x*1.064,.231+.096*f.random(),z*1.071],.115,0x586637,2,.033,4);
  }
  f.box(5.17,.617,0,.581,.683,.512,0x647747,3);
  f.box(5.46,.653,0,.025,.338,.357,0xdad7c7);
}

export function surtidores(g:T.Group, mobile:boolean){
  const n=mobile?81:168, positions=new Float32Array(7*n*3);
  for(let i=0;i<7*n;i++)positions.set([Math.floor(i/n)-3,(i%n)/n,i*2.39996],3*i);
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(positions,3));
  geom.boundingSphere=new T.Sphere(new T.Vector3(0,1.31,0),3.7);
  const clock={value:0}, shade={value:0};
  g.userData.tick=(t:number,dusk:number)=>{clock.value=t;shade.value=dusk};
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock,shade},
    vertexShader:`
      uniform float clock;
      varying float glint;
      void main(){
        float id=position.z;
        float s=fract(id*.213), lift=.79+.123*sin(id*3.1)+.055*cos(position.x*1.67+clock*2.);
        float t=fract(position.y+clock*sqrt(9.81/(8.*lift)));
        float r=(.065+.23*s)*t*t;
        vec3 p=vec3(position.x+r*sin(id),.856+4.*lift*t*(1.-t)-.08*t,r*cos(id));
        glint=.41+.51*s;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(34./max(.1,-mv.z),1.,6.);
      }`,
    fragmentShader:`
      varying float glint;
      uniform float shade;
      void main(){
        vec2 p=gl_PointCoord-.5;
        gl_FragColor=vec4(vec3(.86,.95,1.)*(1.-.6*shade),glint*(1.-smoothstep(.04,.25,dot(p,p))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const jets=new T.Points(geom,mat);
  jets.name='Siete surtidores · Herradores';
  g.add(jets);
}
