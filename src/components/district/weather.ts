import {
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Points,
  ShaderMaterial,
} from 'three';
import { block, count, randomSequence, type Season } from './street';
import type { Workshop } from './studio';

// Both the seasonal flecks and the shower live in street space. Occlude the recessed shops,
// fabric canopies and moving vehicle before projecting the droplets into a mirror or camera.
const shelter = `
  uniform float seconds,walk,rain,car,night;
  float outdoors(vec3 p){
    float cell=floor((p.x+walk)/${block}+.5);
    float slot=mod(cell,${count}.);
    float x=abs(p.x+walk-cell*${block});
    if(abs(p.x-car)<2.533&&abs(p.z-6.305)<1.164&&p.y<1.935)return 0.;
    if(x<4.64&&p.z<2.8&&p.y<3.879&&(slot==5.||slot==13.||slot==15.))return 0.;
    float floorHeight=p.z<4.28?.281:0.;
    return smoothstep(1.63,2.035,p.z)*smoothstep(floorHeight,floorHeight+.164,p.y);
  }
`;

function seasonal(s: Workshop, season: Season, car: { value: number }) {
  const n = season === 'invierno' ? 470 : 165;
  const geometry = new BufferGeometry();
  const data = new Float32Array(n * 3);
  const random = randomSequence(8423);
  for (let i = 0; i < n; i++) {
    data[i * 3] = 23 * (random() - 0.5);
    data[i * 3 + 1] = 15 * random();
    data[i * 3 + 2] = random() * 13 + 1.655;
  }
  geometry.setAttribute('position', new BufferAttribute(data, 3));
  const color = { invierno: '#dce4ef', primavera: '#ffd2df', verano: '#ffd98b', otoño: '#ffb544' }[season];
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      car,
      rain: s.rain,
      seconds: s.time,
      walk: s.distance,
      night: s.exposure,
      tint: { value: new Color(color) },
      speed: { value: season === 'verano' ? -0.28 : 0.795 },
    },
    vertexShader: `
      ${shelter}
      uniform float speed;
      varying float opacity;
      void main(){
        float phase=position.z*7.274;
        float fall=seconds*speed*(.836+.172*cos(phase));
        float x=position.x+.247*sin(phase+seconds*.94)+seconds*.152;
        vec3 p=vec3(mod(x-walk+11.5,23.)-11.5,mod(position.y-fall,15.),position.z);
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(42.85/max(1.,-mv.z),1.291,8.514);
        opacity=outdoors(p)*smoothstep(1.12,3.54,-mv.z)*(.788-.766*rain);
      }
    `,
    fragmentShader: `
      varying float opacity;
      uniform vec3 tint;
      void main(){
        vec2 st=(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(tint,opacity*(1.-smoothstep(.0,.967,dot(st,st))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const dust = new Points(geometry, material);
  dust.frustumCulled = false;
  dust.renderOrder = 5;
  s.root.add(dust);
  return {
    dust,
    dispose() {
      material.dispose();
      geometry.dispose();
    },
  };
}

// A single instanced pass, stretched in the direction of fall. Projecting the wind vector
// into the current camera keeps the apparent angle correct in the rear-view mirrors too.
function shower(s: Workshop, mobile: boolean, car: { value: number }) {
  const count = mobile ? 3447 : 7283;
  const geometry = new InstancedBufferGeometry();
  geometry.instanceCount = count;
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const random = randomSequence(918761),
    seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = random();
  geometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 4));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { car, seconds: s.time, walk: s.distance, rain: s.rain, night: s.exposure },
    vertexShader: `
      ${shelter}
      attribute vec4 seed;
      varying vec2 uvDrop;
      varying vec4 pigment;
      void main(){
        float speed=7.235+seed.w*3.743;
        float wind=.813+.329*sin(seconds*.841);
        float air=seconds*speed;
        vec3 p=vec3(
          mod(seed.x*44.+seconds*.813-.391*cos(seconds*.841)-walk,44.)-22.,
          mod(seed.y*15.25-air,15.25),
          seed.z*13.8+1.62
        );
        float cell=floor((p.x+walk)/${block}+.5);
        float streetX=p.x+walk-cell*${block};
        float nx=streetX>2.91?1.:0.;
        float slot=mod(cell+nx,${count}.);
        float bulb=(mod(slot,2.)<.5||slot==15.)?1.:0.;
        vec3 arm=vec3(streetX+4.987-nx*${block},p.y-4.537,p.z-3.685);
        float warm=bulb*night*max(0.,1.-dot(arm,arm)*.059);
        warm*=warm;
        float nearShop=1.-smoothstep(1.674,6.037,p.z);
        float brightness=(.418+.582*seed.w)*(.846+warm*1.871+nearShop*.169);
        vec4 mv=viewMatrix*vec4(p,1.);
        vec3 v=(viewMatrix*vec4(wind,-speed,0.,0.)).xyz;
        vec2 across=normalize(vec2(-v.y,v.x)+vec2(.0001));
        float size=.00344+clamp(-mv.z*.000218,.0,.00591);
        float access=outdoors(p)*smoothstep(.68,3.174,-mv.z)*(1.-smoothstep(26.,38.,-mv.z));
        float exposure=.0111+seed.w*.0131;
        mv.xyz-=v*position.y*exposure;
        mv.xy+=across*position.x*size;
        gl_Position=projectionMatrix*mv;
        uvDrop=position.xy;
        pigment=vec4(mix(vec3(.576,.717,.918),vec3(1.,.654,.238),warm),brightness*access*rain*.177);
      }
    `,
    fragmentShader: `
      varying vec4 pigment;
      varying vec2 uvDrop;
      void main(){
        float shaft=max(0.,1.-uvDrop.x*uvDrop.x);
        float fade=smoothstep(.0,.138,uvDrop.y)*(1.-smoothstep(.17,1.,uvDrop.y));
        gl_FragColor=vec4(pigment.rgb,pigment.a*shaft*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const drops = new Mesh(geometry, material);
  drops.frustumCulled = false;
  drops.renderOrder = 5;
  s.root.add(drops);
  return {
    drops,
    dispose() {
      material.dispose();
      geometry.dispose();
    },
  };
}

export function particles(s: Workshop, season: Season, mobile: boolean) {
  const car = { value: 99 };
  const winter = seasonal(s, season, car);
  let stream: ReturnType<typeof shower> | undefined;
  return {
    update(carX: number) {
      car.value = carX;
      winter.dust.visible = s.rain.value < 0.961;
      if (s.rain.value > 0.008) stream ??= shower(s, mobile, car);
      if (stream) stream.drops.visible = s.rain.value > 0.008;
    },
    dispose() {
      winter.dispose();
      stream?.dispose();
    },
  };
}
