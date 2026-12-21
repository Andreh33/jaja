import * as T from 'three';
import { random, turn } from './batch';
import { atmosphere } from './atmosphere';
import { avenue } from './avenue';
import type { Palette } from './sun';

const width = 224;
const height = 320;
const variants = 6;

/** High-frequency branch silhouettes for distant stands. The atlas is generated once
 * in local space, with sunlight and foliage density independent of the camera. */
function canopy() {
  const c = document.createElement('canvas');
  c.width = width * variants;
  c.height = height;
  const g = c.getContext('2d')!;
  const rng = random(1719);
  function stroke(x: number, y: number, tx: number, ty: number, width: number, value: string) {
    g.lineWidth = width;
    g.strokeStyle = value;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(tx, ty);
    g.stroke();
  }
  g.lineCap = 'round';
  for (let tile = 0; tile < variants; tile++) {
    g.save();
    g.translate(tile * width, 0);
    g.beginPath();
    g.rect(3, 5, width - 6, height - 8);
    g.clip();
    const x = width * .5;
    const bark = '#352f28';
    const conifer = tile === 0 || tile === 3;
    const cypress = tile === 2 || tile === 5;
    const y0 = conifer ? 23 : cypress ? 59 : 71;
    const x0 = x - 9 + rng() * 18;
    stroke(x, 319, x0, y0, 7, bark);
    stroke(x + 2.4, 319, x0, y0, 2.4, '#715948');
    const twigs: [number, number, number][] = [];
    const count = conifer ? 59 : cypress ? 100 : 30;
    for (let k = 0; k < count; k++) {
      const t = k / count;
      const side = k % 2 ? 1 : -1;
      const span = (conifer ? (7 + 76 * t) : cypress ? 12 + Math.sin(t * Math.PI) * 53 : 63);
      const left = x0 + (x - x0) * t;
      const tx = left + span * (.23 + .66 * rng()) * side;
      const y = conifer ? y0 + t * 229 : cypress ? y0 + t * 228 : 68 + t * 89;
      const ty = y + (conifer ? 20 * t : -15) + 22 * (rng() - .5);
      const ty0 = cypress ? y + 34 : conifer ? y + 7 : y + 67;
      const size = cypress ? 12+Math.sin(t*Math.PI)*18 : conifer ? 8 + 14 * t : 28 + 9 * rng();
      stroke(left, ty0, (left + tx) * .5, (ty0 + ty) * .5, conifer ? 2.5 : 4.7, bark);
      stroke((left + tx) * .5, (ty0 + ty) * .5, tx, ty, 2.2, bark);
      twigs.push([tx, ty, size], [left * .38 + tx * .62, ty + 9 * rng(), size * .85]);
    }
    const ramp = cypress
      ? ['#182c25','#22382d','#284632','#39583c','#506747','#707648']
      : conifer ? ['#172e29','#263e35','#315541','#486048','#5a704e','#808052']
      : ['#21352d','#304839','#435c3e','#576d3e','#708349','#9c974f'];
    for (const [tx, ty, size] of twigs) {
      for (let i = 0; i < 46; i++) {
        const a = turn * rng(), r = Math.sqrt(rng()) * size;
        const x1 = Math.cos(a) * r;
        const y1 = Math.sin(a) * r * (cypress ? 1.0 : .68);
        const light = (.65 * x1 - 1.21 * y1) / size + .64 * rng();
        const value = Math.min(5, Math.max(0, Math.floor(light * 2.3 + .94)));
        const d = 1.27 + 4.39 * rng();
        g.fillStyle = ramp[value];
        g.beginPath();
        g.ellipse(tx + x1, ty + y1, d, d * .72, 1.35 * a, 0, turn);
        g.fill();
      }
    }
    g.restore();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  map.needsUpdate = true;
  return map;
}

const vertex = `
attribute vec4 tree;
attribute vec3 crown;
uniform float uTime;
uniform float uWet;
varying vec2 vMap;
varying vec3 vWorld;
varying float vLight;
void main(){
  vec3 direction = cameraPosition-tree.xyz;
  vec3 right = normalize(vec3(direction.z,0.,-direction.x));
  float sway = sin(tree.x*.7+uTime*1.03)*.035+sin(tree.z*2.7+uTime*2.44)*.012;
  vec3 world = tree.xyz + right*(position.x*crown.x*tree.w) + vec3(0.,tree.w*uv.y,0.);
  world.x += sway*uv.y*uv.y*(1.+uWet*2.5);
  vMap = vec2((uv.x+crown.y)/${variants}.0, uv.y);
  vWorld = world;
  vLight = crown.z;
  gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
}`;

const fragment = `
uniform float uDusk;
uniform float uWet;
uniform sampler2D uCanopy;
uniform vec3 uSun;
${atmosphere}
varying vec2 vMap;
varying vec3 vWorld;
varying float vLight;
void main(){
  vec4 leaf = texture2D(uCanopy,vMap);
  if(leaf.a<.42) discard;
  // Unpremultiply partially covered pixels at branch tips to avoid
  // dark rectangular edges when viewing a stand against the sky.
  leaf.rgb*=1./max(.7,leaf.a);
  float dist = length(vWorld-cameraPosition);
  float facing = max(dot(normalize(vWorld-cameraPosition),uSun),0.);
  float backlight = facing*facing;
  vec3 radiance = mix(leaf.rgb,vec3(dot(leaf.rgb,vec3(.29,.57,.14))),.28) * vLight;
  radiance *= (.459+vMap.y*.666)*(1.-backlight*.28);
  radiance *= mix(vec3(1.,.92,.865), vec3(.105,.18,.29), uDusk);
  radiance *= 1.-uWet*.23;
  vec4 fog = airLayer(vWorld,normalize(cameraPosition-vWorld),dist);
  gl_FragColor = vec4(mix(fog.rgb,radiance,fog.a),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export type Orchard = ReturnType<typeof orchard>;

export function orchard(group: T.Group, sun: Palette) {
  const seed = random(18423);
  const patches = new Map<number, { trees: number[]; crowns: number[]; box: T.Box3 }>();
  const leaf = canopy();
  const street = avenue(group, sun);
  const material = new T.ShaderMaterial({
    name: 'Pinar de costa', vertexShader: vertex, fragmentShader: fragment,
    uniforms: { ...sun.uniforms, uCanopy: { value: leaf } },
    side: T.DoubleSide,
  });
  return {
    street: street.add,
    atlas: street.atlas,
    add(x: number, y: number, z: number, h: number, variety: number) {
      const cell = Math.floor(x / 190) * 100 + Math.floor(z / 190);
      let patch = patches.get(cell);
      if (!patch) {
        patch = { trees: [], crowns: [], box: new T.Box3() };
        patches.set(cell, patch);
      }
      const w = (.82 + .35 * seed()) * [.64, .79, .315][variety];
      patch.trees.push(x, y, z, h);
      patch.crowns.push(w, variety + (seed() > .5 ? 3 : 0), .68 + .52 * seed());
      patch.box.expandByPoint(new T.Vector3(x, y, z));
    },
    finish() {
      street.finish();
      const quad = new T.PlaneGeometry(1, 1);
      for (const { trees, crowns, box } of patches.values()) {
        const g = new T.InstancedBufferGeometry();
        g.setIndex(quad.index);
        g.setAttribute('position', quad.getAttribute('position'));
        g.setAttribute('uv', quad.getAttribute('uv'));
        g.setAttribute('tree', new T.InstancedBufferAttribute(new Float32Array(trees), 4));
        g.setAttribute('crown', new T.InstancedBufferAttribute(new Float32Array(crowns), 3));
        g.instanceCount = trees.length / 4;
        g.boundingSphere = box.expandByScalar(15).getBoundingSphere(new T.Sphere());
        const mesh = new T.Mesh(g, material);
        mesh.name = 'Pinos y cipreses';
        group.add(mesh);
      }
      patches.clear();
    },
    dispose() {
      street.dispose();
      material.dispose();
      leaf.dispose();
    },
  };
}
