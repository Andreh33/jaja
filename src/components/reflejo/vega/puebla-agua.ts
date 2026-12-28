import * as T from 'three';

type Site = readonly [number, number];
type Stem = readonly [number, number, number];

// A cylindrical cross section of the real square as seen from the basin.
// R = eave height/distance, G = foliage profile, B = species/span, A = wall colour.
// Built once per streamed plaza, not a render target or a live capture.
export function poolProfile(
  blocks: number[][],
  levels: number[],
  colours: number[],
  trees: Site[],
  palms: readonly Stem[],
  compact: boolean,
) {
  const size = compact ? 256 : 512;
  const pixels = new Uint8Array(size * 4);
  const canopy = [
    ...trees.map(([x, z]) => [x, z, 4.59, 2.52, 1.72]),
    ...palms.map(([x, z, h]) => [x, z, h + 0.93, 3.54, 2.63]),
  ];
  const tint = new T.Color();
  for (let i = 0; i < size; i++) {
    const angle = (2 * Math.PI * (i + 0.5)) / size;
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    let distance = 80,
      top = 0.06,
      sandstone = 0.23;
    for (let b = 0; b < blocks.length; b++) {
      const row = blocks[b];
      for (let j = 0, k = row.length - 2; j < row.length; k = j, j += 2) {
        const ax = row[k],
          az = row[k + 1],
          ux = row[j] - ax,
          uz = row[j + 1] - az;
        const det = dx * uz - dz * ux;
        if (Math.abs(det) < 0.00001) continue;
        const u = (ax * dz - az * dx) / det,
          t = (ax * uz - az * ux) / det;
        if (u < 0 || u > 1 || t <= 0 || t >= distance) continue;
        distance = t;
        top = (levels[b] - 1.12) / t;
        tint.setHex(colours[b]);
        sandstone = Math.min(1, 0.06 + (tint.r - tint.b) * 1.32);
      }
    }
    const p = i * 4;
    pixels[p] = Math.round(Math.min(1, top) * 255);
    pixels[p + 3] = Math.round(sandstone * 255);
    for (const [x, z, h, r, half] of canopy) {
      const t = x * dx + z * dz,
        cut = (x * dz - z * dx) / r;
      if (t < 1 || Math.abs(cut) >= 1) continue;
      pixels[p + 1] = Math.round(255 * Math.min(1, (h - 1.12) / t));
      pixels[p + 2] = Math.round(255 * Math.min(1, (4 * half * Math.sqrt(1 - cut * cut)) / t));
    }
  }
  const image = new T.DataTexture(pixels, size, 1);
  image.name = 'Puebla · perfil de la fuente';
  image.minFilter = image.magFilter = T.LinearFilter;
  image.wrapS = T.RepeatWrapping;
  image.needsUpdate = true;
  return image;
}

export const basinLight = `
uniform sampler2D plazaProfile;
vec3 surroundings(vec2 q,vec3 ray,float night,float wet,float cloud,float scatter) {
  // Parallax within the 8 m bowl. A cylinder for the ring of trees in
  // front of the façades makes their reflected silhouettes move with us.
  vec2 planar=ray.xz;
  float run=max(.03,length(planar));
  vec2 axis=planar/run;
  float along=dot(q,axis);
  vec2 bearing=axis*18.+q;
  float turn=atan(bearing.y,bearing.x+.00001)*.15915494;
  vec4 outline=textureLod(plazaProfile,vec2(turn,.5),0.);
  float slope=ray.y*(1.-along*.047)/run;
  float height=slope/max(.01,outline.r);
  float roof=smoothstep(outline.r-.023,outline.r+.024,slope);
  float crown=1.-smoothstep(.0,.032,abs(slope-outline.g)-.25*outline.b+.046*(scatter-.5));
  crown*=step(.001,outline.b);
  float shutters=smoothstep(.22,.37,abs(fract(turn*46.)-.5))*smoothstep(.08,.26,abs(fract(height*2.)-.5));
  vec3 wall=mix(vec3(.48,.422,.345),vec3(.69,.304,.071),outline.a);
  wall*=.57+.35*axis.x+.28*axis.y;
  wall=mix(wall,vec3(.052,.073,.081),.84*shutters);
  wall=mix(wall,vec3(.014,.019,.028)+vec3(.223,.109,.04)*shutters,night);
  vec3 view=mix(wall,skyRadiance(ray,night,wet,cloud),roof);
  view=mix(view,vec3(.041,.073,.026)*(.53+.88*scatter)*(1.-.86*night),crown);
  return view+3.4*solarLobe(ray,night,wet,186.)*roof*(1.-crown);
}
`;

// One double-sided draw for all the rising columns and parabolic jets.
// Opacity and the travelling highlight both follow the flow along the jet,
// including the descending side, where vertical scrolling went backwards.
export function streams(geometry: T.BufferGeometry, clock: T.IUniform<T.Vector2>) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { uPuebla: clock },
    vertexShader: `
      uniform vec2 uPuebla;
      varying vec3 vEye, vNormalJet;
      varying vec2 vFlow;
      void main(){
       vec3 p=position;
       float r=length(p.xz);
       float arc=step(.63,r);
       float t=mix(clamp((p.y-1.27)/3.98,0.,1.),clamp((2.94-r)*.462,0.,1.),arc);
       float phase=dot(normalize(p.xz+vec2(.0001)),vec2(3.2,2.1));
       float clock=uPuebla.x;
       float wrinkle=sin(phase+t*18.-clock*10.4);
       float breeze=sin(phase+.73*clock);
       float drift=mix(t*t,4.*t*(1.-t),arc);
       p.xz+=drift*vec2(.026*breeze+.008*wrinkle,.017*breeze);
       p.y+=drift*(.026+.077*(1.-arc))*wrinkle;
       vec4 eye=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*eye;
       vEye=-eye.xyz;vNormalJet=normalMatrix*normal;
       vFlow=vec2(t*mix(79.,62.,arc)+phase-clock*mix(18.,23.,arc),arc);
      }`,
    fragmentShader: `
      uniform vec2 uPuebla;
      varying vec3 vEye,vNormalJet;
      varying vec2 vFlow;
      void main(){
       float d=abs(dot(normalize(vEye),normalize(vNormalJet)));
       float rim=(1.-d)*(1.-d);
       float phase=vFlow.x;
       float wave=sin(phase)+sin(phase*2.39)*.43;
       float glint=smoothstep(.64,1.38,wave)*(.29+rim);
       float surge=1.-vFlow.y;
       vec3 ice=mix(vec3(.131,.24,.286),vec3(.664,.836,.984),rim);
       ice=mix(ice,vec3(.107,.59,.79),uPuebla.y*.7);
       ice+=vec3(.14,.225,.257)*surge+glint*vec3(1.21,1.17,1.08);
       float a=clamp(.18+.389*rim+.107*wave+.139*surge+.171*glint,.11,.93);
       gl_FragColor=vec4(ice,a);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`,
  });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geometry, mat);
  mesh.name = 'Agua en suspensión · Puebla';
  mesh.renderOrder = 1;
  return mesh;
}

// Keep the halos in the same scene as the glass. Reverse the camera's
// rotation in the vertex shader and still let trees and masonry occlude them.
export function plazaLights(points: Site[], height: number) {
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = [];
  for (const [x, z] of points) {
    const i = positions.length / 3;
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(x, height, z);
      uv.push(u, v);
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.computeBoundingSphere();
  geometry.boundingSphere!.radius += 1.51;
  const intensity = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { intensity },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 offset;
      varying float fade;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        fade=smoothstep(.7,1.96,-mv.z)*(1.-smoothstep(42.,89.,-mv.z));
        offset=uv;
        mv.xy+=uv*1.37;
        mv.z+=.23;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform float intensity;
      varying vec2 offset;
      varying float fade;
      void main(){
        float s=dot(offset,offset);
        float aura=(.192*exp(-s*4.86)+.84*exp(-s*22.38))*(1.-smoothstep(.74,1.,s));
        gl_FragColor=vec4(1.,.51,.173,fade*intensity*aura);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Farolas de Puebla · difusión';
  mesh.visible = false;
  mesh.renderOrder = 3;
  return {
    mesh,
    update(dusk: number, rain: number) {
      intensity.value = T.MathUtils.smoothstep(dusk, 0.26, 0.81) * (0.48 + 0.19 * rain);
      mesh.visible = intensity.value > 0.003;
    },
  };
}
