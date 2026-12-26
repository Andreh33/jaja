import * as T from 'three';
import { joint, type Person, type Rig } from '../paseantes/rig';
import { Yard } from './puebla';
const stores = [
  'zonasport',
  'panelex',
  '05-maquinaria',
  'autos-rs-montijo',
  'precios-locos',
  'jdc-gallery',
  'autoescuela-agora',
  'gonzalez-del-viejo',
];
const tones = [0x243b80, 0x243262, 0x292c33, 0x163382, 0xcf1d14, 0x363330, 0xd96d2b, 0x478046];

// All printed bags still share one draw call. Decode the public brand image
// only on a first purchase nearby, and remove pending callbacks on disposal.
function packaging(material: T.MeshStandardMaterial) {
  const printer = typeof document === 'undefined' ? undefined : document.createElement('canvas');
  if (printer) {
    printer.width = 1024;
    printer.height = 320;
  }
  const ctx = printer?.getContext('2d', { alpha: false });
  const map = printer && ctx ? new T.CanvasTexture(printer) : undefined;
  const pending = new Map<number, HTMLImageElement>();
  if (map) {
    map.colorSpace = T.SRGBColorSpace;
    map.flipY = false;
    map.anisotropy = 4;
    map.name = 'Bolsas · comercios';
    material.customProgramCacheKey = () => 'vega-shopping-1';
    material.onBeforeCompile = (shader) => {
      shader.uniforms.prints = { value: map };
      shader.vertexShader =
        'attribute float store;varying vec4 bagPaper;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n bagPaper=vec4(position,store);',
        );
      shader.fragmentShader =
        'uniform sampler2D prints;varying vec4 bagPaper;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    if(bagPaper.w>.5&&abs(bagPaper.x)>.071){
      vec2 uv=vec2(.5-sign(bagPaper.x)*bagPaper.z/.234,(-bagPaper.y-.176)/.153);
      if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
       // Round before modulo. Interpolation near an atlas seam can make a
       // constant 1.0 slightly less than one on some WebGL drivers.
       float code=floor(bagPaper.w+.5)-1.;
       vec2 slot=vec2(mod(code,4.),floor(code/4.));
       diffuseColor.rgb=texture2D(prints,(slot+uv)*vec2(.25,.5)).rgb;
      }
    }`,
        );
    };
  }
  return {
    load(index: number) {
      if (!ctx || !map || pending.has(index)) return;
      const img = new Image();
      pending.set(index, img);
      const x = (index % 4) * 256,
        y = Math.floor(index / 4) * 160;
      ctx.fillStyle = index === 1 ? '#182b54' : index === 4 ? '#cf1d14' : '#fff9ec';
      ctx.fillRect(x, y, 256, 160);
      ctx.font = 'bold 20px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = index === 1 || index === 4 ? '#ffffff' : '#252935';
      const line = stores[index].replaceAll('-', ' ').toUpperCase();
      ctx.fillText(line, x + 128, y + 80, 230);
      map.needsUpdate = true;
      img.onload = () => {
        const scale = Math.min(231 / img.naturalWidth, 137 / img.naturalHeight);
        ctx.fillStyle = index === 1 ? '#182b54' : index === 4 ? '#cf1d14' : '#fff9ec';
        ctx.fillRect(x, y, 256, 160);
        const w = img.naturalWidth * scale,
          h = img.naturalHeight * scale;
        ctx.drawImage(img, x + 128 - w * 0.5, y + 80 - h * 0.5, w, h);
        map.needsUpdate = true;
        img.onload = null;
      };
      img.src = '/district/brands/' + stores[index] + '.webp';
    },
    dispose() {
      for (const img of pending.values()) img.onload = null;
      pending.clear();
      map?.dispose();
    },
  };
}

// Folded side gussets, a rolled rim, two braided cords and a printed band.
// The handle follows the knuckles, while gravity keeps the load vertical.
function bagShape() {
  const shape = new Yard();
  const lip = 0xfff7dc,
    paper = 0xf3dbbb,
    inner = 0x7d6853,
    ink = 0x4c4239;
  for (const sign of [-1, 1]) {
    const x = 0.072 * sign;
    shape.quad([x, -0.147, -0.144], [x, -0.147, 0.144], [x, -0.432, 0.127], [x, -0.432, -0.127], paper);
    shape.quad(
      [x, -0.147, -0.144],
      [x * 0.81, -0.141, -0.14],
      [x * 0.81, -0.141, 0.14],
      [x, -0.147, 0.144],
      lip,
    );
    shape.quad(
      [x * 0.81, -0.141, -0.14],
      [x * 0.81, -0.218, -0.14],
      [x * 0.81, -0.218, 0.14],
      [x * 0.81, -0.141, 0.14],
      inner,
    );
    for (const seam of [-1, 1]) {
      shape.quad(
        [0.072 * seam, -0.147, 0.144 * sign],
        [0.072 * seam, -0.432, 0.127 * sign],
        [0, -0.432, 0.121 * sign],
        [0, -0.147, 0.119 * sign],
        0xb39772,
      );
      shape.rod([x, -0.168, 0.069 * seam], [0.012 * sign, -0.022, 0.043 * seam], 0.0061, ink, 0, 0.0057, 5);
      shape.rod([0.012 * sign, -0.022, 0.043 * seam], [0, 0, 0], 0.0058, ink, 0, 0.0057, 5);
    }
    shape.box(x * 1.014, -0.371, 0, 0.002, 0.028, 0.256, ink);
    shape.box(x * 1.014, -0.405, 0, 0.002, 0.007, 0.254, ink);
  }
  shape.box(0, -0.431, 0, 0.144, 0.003, 0.253, inner);
  shape.box(0, -0.207, 0, 0.115, 0.003, 0.231, inner);
  return shape.finish();
}

export function shoppingBags(root: T.Group, capacity: number) {
  const material = new T.MeshStandardMaterial({ roughness: 0.88, side: T.DoubleSide, vertexColors: true });
  const bags = new T.InstancedMesh(bagShape(), material, capacity);
  const art = packaging(material);
  const mark = new T.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(T.DynamicDrawUsage);
  bags.geometry.setAttribute('store', mark);
  bags.name = 'Vecinos · bolsas de papel';
  bags.frustumCulled = bags.visible = false;
  bags.count = 0;
  bags.instanceMatrix.setUsage(T.DynamicDrawUsage);
  bags.receiveShadow = true;
  root.add(bags);
  const pivot = new T.Vector3(),
    swing = new T.Euler(),
    matrix = new T.Matrix4(),
    tint = new T.Color();
  const palette = [0xfff5dc, 0x97e2b9, 0xf9a47e, 0xd5e9ff, 0xd7bb90];
  return {
    begin() {
      bags.count = 0;
    },
    draw(person: Pick<Person,'id'|'yaw'|'speed'>, pose: Rig, time: number, project?: string) {
      if (bags.count >= capacity) return;
      // The phone, when present, stays in the other hand.
      const id = person.id,
        yaw = person.yaw;
      pivot.set(-0.008, -0.108, 0).applyMatrix4(pose[joint.leftHand]);
      const lift = Math.min(1, person.speed * 0.84);
      const angle = 0.025 * Math.sin(time * 2.71 + id) + 0.125 * lift * Math.sin(time * 5.86 + id * 0.81);
      swing.set(angle, yaw + 0.093 * Math.sin(time * 1.92 + id), -0.146, 'YXZ');
      matrix.makeRotationFromEuler(swing).setPosition(pivot);
      bags.setMatrixAt(bags.count, matrix);
      const store = project ? stores.indexOf(project) : -1;
      if (store >= 0) art.load(store);
      mark.setX(bags.count, store + 1);
      bags.setColorAt(bags.count++, tint.setHex(store >= 0 ? tones[store] : palette[id % palette.length]));
    },
    end() {
      bags.visible = bags.count > 0;
      if (bags.visible) {
        bags.instanceMatrix.needsUpdate = true;
        bags.instanceColor!.needsUpdate = true;
        mark.needsUpdate = true;
      }
    },
    dispose() {
      root.remove(bags);
      art.dispose();
      bags.geometry.dispose();
      material.dispose();
      bags.dispose();
    },
  };
}
