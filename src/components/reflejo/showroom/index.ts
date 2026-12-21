import * as T from 'three';
import type { Ground, Piece } from '../ground';
import sheet from './sheet.json';
import { daylight } from './daylight';
import { baseUrl, nearPrints } from './detail';

const metalMounts = new Set(['05-maquinaria','autos-rs-montijo','gonzalez-del-viejo','panelex','monopatinmonkey','autoescuela-agora','zonasport']);
const prints = new Map<string, number[][]>(Object.entries(sheet.pages));

/** Compose the offset in the box's local coordinates. Its physical matrix
 * already includes the width, height, depth and Euler angles of the support. */
function face(box: Piece['part']) {
  const side = box.showroom?.side ?? 'front';
  const angle = side === 'front' ? 0 : side === 'back' ? Math.PI : side === 'left' ? -Math.PI / 2 : Math.PI / 2;
  const sideways = side === 'left' || side === 'right';
  const width = sideways ? box.d : box.w;
  const length = sideways ? box.w : box.d;
  const gap = .5 + .0035 / length;
  return new T.Matrix4().makeRotationY(angle)
    .setPosition(Math.sin(angle) * gap, 0, Math.cos(angle) * gap)
    .scale(new T.Vector3(1 - .012 / width, 1 - .012 / box.h, 1));
}

// Every print, including the portrait pieces rotated for packing, shares
// one draw and a base atlas. Lighting stays independent of exposure.
const vertex = `
attribute vec4 page, detailPage;
attribute float printOwner;
attribute vec4 fittings, aperture;
uniform float activeOwner;
varying vec2 art, mount;
varying vec3 eye, detail;
varying vec4 frame, windowSpace;
varying float windowHeight;
#include <fog_pars_vertex>
void main(){
  mount = uv;
  vec2 source = page.z < 0.0 ? uv.yx : vec2(uv.x, 1.0 - uv.y);
  art = page.xy + source * abs(page.zw);
  detail = vec3(detailPage.xy + source * abs(detailPage.zw), 1.0-step(.5,abs(activeOwner-printOwner)));
  mat4 panel = modelMatrix * instanceMatrix;
  vec4 world = panel * vec4(position, 1.0);
  frame = vec4(length(panel[0].xyz),length(panel[1].xyz),fittings.xy);
  windowSpace = aperture;
  windowHeight = fittings.z;
  vec3 ray = cameraPosition - world.xyz;
  eye = vec3(dot(ray, normalize(panel[0].xyz)), dot(ray, normalize(panel[1].xyz)), dot(ray, normalize(panel[2].xyz)));
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const fragment = `
uniform sampler2D portfolio, closeBook;
uniform float focus;
uniform float dusk;
varying vec2 art, mount;
varying vec3 eye, detail;
varying vec4 frame, windowSpace;
varying float windowHeight;
#include <fog_pars_fragment>
void main(){
  vec3 ink = texture2D(portfolio, art).rgb;
  if(detail.z > .5) ink = mix(ink, texture2D(closeBook,detail.xy).rgb, focus);
  vec2 edge = min(mount,1.0-mount) * frame.xy;
  float rim = min(edge.x,edge.y);
  float inset = smoothstep(0.0, .051, rim);
  vec2 body = (mount-.5) * frame.xy;
  vec3 look = normalize(eye);
  float fresnel = pow(1.0 - clamp(look.z, 0., 1.), 4.);
  vec3 light = mix(vec3(.82,.81,.76), vec3(.51,.43,.38), dusk);
  vec3 warm = vec3(1.,.86,.68);
  vec3 sheen = vec3(.22,.31,.38) * (.009 + .27*fresnel) * (1.-.55*dusk);
  float pixel = max(.0001,fwidth(rim));
  float rail = frame.z;
  if (rail>.5) {
    // At a shallow viewing angle the rail reappears in the glass. Its
    // projection is in metres relative to the actual lip in letterpress.
    vec2 lamp = vec2(0.,frame.y*.5+.11);
    vec2 ray = body - look.xy*(.282 / max(.05,look.z));
    vec2 footprint = abs(ray-lamp) - vec2(frame.x*.255,.02);
    float d = length(max(vec2(0.),footprint));
    float specular = 1.-smoothstep(.0,.034+pixel,d);
    vec2 delta = (mount - vec2(.5, 1.11)) * vec2(1.34, 1.0);
    float pool = max(0.0, 1.0 - dot(delta, delta));
    light += warm*pool*pool*(.14 + .48*dusk);
    sheen += warm*(.025*(1.-smoothstep(0.,.20,d))+.115*specular);
  }
  if (windowHeight>.0 && pixel<.029 && look.z>.12) {
    vec2 samplePoint = body - look.xy*(windowSpace.z/look.z) - windowSpace.xy;
    vec2 delta = abs(samplePoint) - vec2(windowSpace.w,windowHeight);
    float aa = .027 + .005*windowSpace.z + pixel*2.;
    float glass = 1.-smoothstep(-aa,aa,max(delta.x,delta.y));
    float horizon = smoothstep(-1.,1.,samplePoint.y/windowHeight);
    vec3 gleam = mix(vec3(.26,.26,.23),vec3(.69,.8,.93),horizon);
    gleam = mix(gleam, vec3(.034,.059,.12), dusk);
    sheen += gleam * glass * (.038+.18*fresnel);
  }
  vec3 pigment = ink * light * (.72 + .28*inset) + sheen;
  if (frame.w>.5 && rim < .073 && pixel < .026) {
    // Brushed metal standoffs are flush with the protective acrylic sheet.
    vec2 p = (edge-.041) / .017;
    float r = length(p);
    float a = min(1.,pixel/.017);
    float shadow = 1.-smoothstep(1.-a,1.45+a,length(p-vec2(.02,.18)));
    float screw = 1.-smoothstep(.89-a,1.+a,r);
    vec3 n = normalize(vec3(p,sqrt(max(.0,1.-dot(p,p)))));
    vec3 beam = normalize(look+vec3(.29,.64,.8));
    float brushed = .6+.35*p.y+.26*smoothstep(.22,.39,abs(p.x));
    float head = smoothstep(.08,.13+a,abs(p.x+.41*p.y))*.62+.29;
    vec3 nickel = vec3(.64,.62,.59)*brushed*head+warm*pow(max(0.,dot(n,beam)),15.);
    pigment = mix(pigment*(1.-.45*shadow),nickel,screw);
  }
  gl_FragColor = vec4(pigment, 1.);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function showroom(scene: T.Scene, ground: Ground, mobile: boolean, dusk = {value: 0}, manager?: T.LoadingManager) {
  const addresses = new Map<number, {index:number; face:T.Matrix4}>();
  const panels = ground.pieces.filter(({part}) => part.showroom);
  if (!panels.length) return {
    update() {},
    dispose() {},
  };
  const geometry = new T.PlaneGeometry(1,1);
  const pages = new T.InstancedBufferAttribute(new Float32Array(panels.length*4),4);
  geometry.setAttribute('page', pages);
  const windows = daylight(ground,panels.length);
  geometry.setAttribute('aperture',windows.aperture);
  const fittings = new T.InstancedBufferAttribute(new Float32Array(panels.length*4),4);
  geometry.setAttribute('fittings',fittings);
  const material = new T.ShaderMaterial({
    uniforms: {...T.UniformsUtils.clone(T.UniformsLib.fog), portfolio:{value:null}, dusk},
    vertexShader:vertex, fragmentShader:fragment,
    fog:true, toneMapped:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
  });
  const mesh = new T.InstancedMesh(geometry,material,panels.length);
  const details = nearPrints(mesh, ground);
  mesh.name = 'Exposiciones de los comercios';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const scratch = new T.Matrix4();
  const hidden = new T.Matrix4().makeScale(.00001,.00001,.00001).setPosition(0,-500,0);
  function update(piece: Piece, matrix?: T.Matrix4) {
    const target = addresses.get(piece.id);
    if (!target) return;
    mesh.setMatrixAt(target.index, !matrix && piece.dead
      ? hidden : scratch.multiplyMatrices(matrix ?? piece.matrix, target.face));
    mesh.instanceMatrix.needsUpdate = true;
    const visible = !matrix && !piece.dead ? fittings.getW(target.index) : 0;
    if (visible !== fittings.getZ(target.index)) {
      fittings.setZ(target.index, visible);
      fittings.needsUpdate = true;
    }
  }
  for (const piece of panels) {
    const {project,slot = 0} = piece.part.showroom!;
    const item = prints.get(project)?.[slot];
    if (!item) continue;
    const [x,y,w,h] = item;
    const index = addresses.size;
    const offset = face(piece.part);
    addresses.set(piece.id, {index, face:offset});
    details.assign(index, project, slot);
    const span = windows.project(index,scratch.multiplyMatrices(piece.matrix,offset));
    const lamp = piece.part.extra?.some(item=>item.surface==='light');
    fittings.setXYZW(index, lamp ? 1 : 0, metalMounts.has(project) ? 1 : 0, span, span);
    pages.setXYZW(index,x/sheet.width,y/sheet.height,w/sheet.width,h/sheet.height);
    update(piece);
  }
  mesh.count = addresses.size;
  scene.add(mesh);

  const loader = new T.TextureLoader(manager);
  let disposed = false;
  let artwork: T.Texture | undefined;
  function load(compact: boolean) {
    const url = baseUrl + (compact ? sheet.small : sheet.large);
    artwork = loader.load(url, texture => {
      if (disposed) {texture.dispose(); return;}
      texture.colorSpace = T.SRGBColorSpace;
      texture.flipY = false;
      texture.anisotropy = compact ? 2 : 4;
      material.uniforms.portfolio.value = texture;
      mesh.visible = true;
    }, undefined, () => {
      if (disposed || compact) return;
      artwork?.dispose();
      load(true);
    });
  }
  if (mesh.count) load(mobile || details.compact);
  return {
    update,
    dispose() {
      disposed = true;
      mesh.removeFromParent();
      details.dispose();
      mesh.dispose();
      geometry.dispose();
      material.dispose();
      artwork?.dispose();
      artwork = undefined;
      material.uniforms.portfolio.value = null;
      addresses.clear();
    },
  };
}
