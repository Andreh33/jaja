import * as T from 'three';
import type { Shape } from './duplex';

// Small, deterministic repeatable sheets shared between plots. The atlas for
// the moving TV is intentionally separate and never enters this cache.
const sheets = new Map<Shape, HTMLCanvasElement>();

export function grain(shape: Shape) {
  const cached = sheets.get(shape);
  if (cached) return cached;
  const canvas = document.createElement('canvas'),
    s = 256;
  canvas.width = canvas.height = s;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, s, s);
  let seed = 155;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  if (shape === 'shade' || shape === 'glow') {
    c.clearRect(0, 0, s, s);
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    if (shape === 'shade') {
      g.addColorStop(0, '#fff');
      g.addColorStop(0.51, '#ffffff95');
      g.addColorStop(1, '#ffffff00');
    } else {
      g.addColorStop(0, '#ffecb293');
      g.addColorStop(0.4, '#ffd5973c');
      g.addColorStop(1, '#ffedb000');
    }
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  } else if (shape === 'timber') {
    for (let i = 0; i < 8; i++) {
      const x = 32 * i;
      c.fillStyle = 'rgba(91,49,32,' + (0.03 + random() * 0.15) + ')';
      c.fillRect(x, 0, 32, s);
      c.fillStyle = '#2e190770';
      c.fillRect(x, 0, 0.91, s);
      const y = Math.floor(random() * s);
      c.fillRect(x, y, 32, 0.98);
      c.fillStyle = '#fff8e981';
      c.fillRect(x + 1, 0, 1, s);
      for (let j = 0; j < 68; j++) {
        const u = x + 2 + random() * 28,
          v = random() * s;
        const h = 12 + random() * 135;
        const d = (random() - 0.5) * 8;
        c.strokeStyle = 'rgba(65,36,13,' + (0.034 + random() * 0.17) + ')';
        c.lineWidth = 0.2 + random() * 0.58;
        for (const z of [v, v - 256]) {
          c.beginPath();
          c.moveTo(u, z);
          c.bezierCurveTo(u - d, z + h * 0.24, u + d, z + h * 0.66, u, z + h);
          c.stroke();
        }
      }
    }
  } else if (shape === 'linen') {
    for (let i = 0; i < s; i += 2) {
      c.fillStyle = 'rgba(90,80,74,' + (0.12 + random() * 0.26) + ')';
      c.fillRect(i, 0, 0.94, s);
      c.fillRect(0, i, s, 0.95);
      for (let j = i % 4; j < s; j += 4) {
        c.fillStyle = '#fff8';
        c.fillRect(i, j, 1, 1);
      }
    }
  } else if (shape === 'brick' || shape === 'tile') {
    const h = shape === 'brick' ? 16 : 64;
    c.fillStyle = '#9b9690';
    c.fillRect(0, 0, s, s);
    for (let j = 0; j < 256; j += h)
      for (let i = shape === 'brick' && j % 32 ? -32 : 0; i < 256; i += 64) {
        c.fillStyle = '#646264';
        c.fillRect(i + 1, j + 1, 62, h - 1);
        c.fillStyle = '#faf9fa';
        c.fillRect(i + 0.5, j + 0.5, 62.5, h - 2);
        c.fillStyle = 'rgba(92,72,65,' + (0.01 + random() * (shape === 'tile' ? 0.04 : 0.17)) + ')';
        c.fillRect(i + 1.5, j + 1.5, 61, h - 3);
      }
  } else if (shape === 'marble') {
    for (let i = 0; i < 12; i++) {
      const v = random() * s,
        shift = random() * 6.28,
        h = random() * 10;
      for (let k = 0; k < 8; k++) {
        c.strokeStyle = 'rgba(66,59,46,' + (0.014 + random() * 0.053) + ')';
        c.lineWidth = k ? random() * 2 : 0.58;
        for (const off of [-s, 0, s]) {
          c.beginPath();
          for (let x = 0; x <= 256; x += 2) {
            const phase = (x * 2 * Math.PI) / s;
            c.lineTo(
              x,
              off +
                v +
                x +
                h * Math.sin(phase * 3 + shift) +
                2 * Math.sin(phase * 8) +
                Math.sin(phase * 17) * 0.8 +
                random() * k * 0.64,
            );
          }
          c.stroke();
        }
      }
    }
  }
  if (shape !== 'shade' && shape !== 'glow') {
    const pixels = c.getImageData(0, 0, s, s),
      data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = (random() - 0.68) * (shape === 'linen' ? 34 : shape === 'lime' ? 20 : 29);
      data[i] += v;
      data[i + 1] += v;
      data[i + 2] += v;
    }
    c.putImageData(pixels, 0, 0);
  }
  sheets.set(shape, canvas);
  return canvas;
}

// Three uses a world-space light list shared by the entire scene. Encode
// the nearest unobstructed lamp in house space instead so opening a home
// never changes the programs used by the rest of the city.
export function illumination(mat: T.MeshStandardMaterial, dusk?: T.IUniform<number>, duplex = false) {
  mat.customProgramCacheKey = () => 'residencia-3';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.homeDusk = dusk ?? { value: 0 };
    shader.uniforms.homeDuplex = { value: Number(duplex) };
    shader.vertexShader =
      'attribute vec4 lampData; varying vec4 vHomeLamp; varying vec3 vHomePosition;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        vec3 homePos=(instanceMatrix*vec4(position,1.)).xyz;
        vHomeLamp=vec4(lampData.xyz-homePos,lampData.w);
        vHomePosition=homePos-vec3(0.,.12,0.);
        #ifdef USE_MAP
          vec3 sides=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          vec3 n=abs(normal);
          vec2 metric=n.y>.7 ? sides.xz : (n.x>.7 ? sides.zy : sides.xy);
          vMapUv*=max(metric,vec2(.085));
          #ifdef USE_BUMPMAP
            vBumpMapUv=vMapUv;
          #endif
        #endif
      `,
      );
    shader.fragmentShader =
      'varying vec4 vHomeLamp; varying vec3 vHomePosition; uniform float homeDusk,homeDuplex;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
        #include <emissivemap_fragment>
        float reach2=dot(vHomeLamp.xyz,vHomeLamp.xyz);
        float energy=vHomeLamp.w*(1.-smoothstep(3.,16.,reach2))/(1.+reach2*.91);
        // Project the porch sconces and the recessed strips on their own
        // surfaces. Light cannot leak onto the back of a bedroom partition.
        vec3 p=vHomePosition;
        float practical=0.;
        if(homeDusk>.09){
          if(p.z>11.94 && p.y<3.12){
            vec4 r=abs(p.x-vec4(4.51,6.49,9.43,17.74));
            float edge=min(min(r.x,r.y),min(r.z,r.w));
            float y=abs(p.y-1.868);
            float across=abs(p.z-12.14);
            float cone=1.-smoothstep(.07,.38+.34*y,edge);
            practical+=cone*(1.-smoothstep(.08,.72,across))*.86/(1.+1.47*y*y);
            float lamp=max(0.,abs(p.x-5.5)-1.04);
            practical+=.57/(1.+lamp*lamp*5.+(p.z-12.76)*(p.z-12.76)*3.+(3.-p.y)*(3.-p.y));
          }
          if(p.x>10. && p.y<3.01 && p.z>4. && p.z<12.36){
            float beam=abs(abs(p.x-14.)-2.);
            float end=max(0.,abs(p.z-8.)-2.1);
            practical+=.46/(1.+1.74*beam*beam+end*end+.58*(3.-p.y)*(3.-p.y));
          }
          if(homeDuplex>.5 && p.y>3.32 && p.y<6.57){
            float z=max(0.,abs(p.z-8.71)-2.91);
            vec3 delta=vec3(p.x-12.32,p.y-6.186,z);
            if(p.x>9.985)practical+=.77/(1.+dot(delta,delta));
            float fascia=abs(abs(p.z-8.02)-4.47);
            float eave=1.-smoothstep(9.68,10.64,p.x);
            practical+=eave*.51/(1.+3.*fascia*fascia+1.23*(p.y-6.306)*(p.y-6.306));
          }
          energy+=practical*smoothstep(.09,.84,homeDusk);
        }
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.61,.274)*energy;
      `,
      );
  };
}
