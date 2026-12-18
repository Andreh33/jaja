import {
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  type Group,
  type Object3D,
  type Material,
} from 'three';
import type { Workshop } from './studio';
import { facadeShader, lamps } from './spill';

// All material coordinates are metres. They remain attached to the street during camera travel.
const noise = `
  float hash21(vec2 p) {
    vec3 n=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }
  float noise2(vec2 p) {
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash21(i),hash21(i+vec2(1,0)),u.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),u.x),u.y);
  }
  float joint(vec2 q,float edge){
    vec2 w=max(fwidth(q),vec2(.0002));
    vec2 d=min(fract(q),1.-fract(q));
    vec2 a=1.-smoothstep(vec2(edge)-.36*w,vec2(edge)+.49*w,d);
    return max(a.x,a.y);
  }
`;
type Finish =
  | 'granite'
  | 'limestone'
  | 'stucco'
  | 'plank'
  | 'flagstone'
  | 'kerb'
  | 'slate'
  | 'brick'
  | 'timber'
  | 'powder'
  | 'roof'
  | 'marble';
const finishes: Record<Finish, [number, number, string]> = {
  granite: [
    0.359,
    0.123,
    `
    vec2 slab=q/vec2(.892,.641);
    float fleck=noise2(q*172.);
    float crystal=smoothstep(.57,.775,fleck);
    float bed=smoothstep(.18,.65,noise2(q*89.));
    weather=.63+.28*bed+.84*crystal+.19*grain;
    weather*=1.-joint(slab,.0021)*.477;
    micro=.102; wet=.142*crystal;
  `,
  ],
  marble: [
    0.267,
    0.101,
    `
    vec2 slab=q/vec2(1.014,.689);
    float vein=abs(noise2(q*1.572+noise2(q*4.12)*.834)-.51);
    weather=.794+.32*noise2(q*6.4)+.051*grain+.173*hash21(floor(slab))+.182*smoothstep(.016,.047,vein);
    weather*=1.-.57*joint(slab,.0017);
    micro=.018;
  `,
  ],
  limestone: [
    0.744,
    0.016,
    `
    vec2 slab=q/vec2(1.258,.537);
    float pits=smoothstep(.685,.805,noise2(q*137.));
    weather=.684+.318*noise2(q*vec2(1.31,13.7))+.13*grain+.172*hash21(floor(slab))-.195*pits;
    weather*=1.-joint(slab,.0047)*.486;
    micro=.057;
  `,
  ],
  stucco: [
    0.883,
    0,
    `
    weather=.713+.253*noise2(q*.77)+.086*grain+.121*noise2(q*41.);
    weather*=1.-.193*smoothstep(.44,.8,noise2(q*vec2(7.5,.75)));
    micro=.113;
  `,
  ],
  plank: [
    0.473,
    0.081,
    `
    vec2 board=q/vec2(1.51,.176);
    board.x+=hash21(vec2(floor(board.y),5.91));
    float knot=noise2(vec2(q.x*1.57,q.y*32.73)+noise2(q*2.35)*1.12);
    weather=.727+.359*hash21(floor(board))+.173*knot+.088*grain;
    weather*=1.-.592*joint(board,.0063);
    micro=.029;
  `,
  ],
  flagstone: [
    0.566,
    0.044,
    `
    vec2 tile=q/vec2(.4716,.352);
    tile.x+=mod(floor(tile.y),2.)*.5;
    float channel=joint(tile,.0068);
    float glaze=smoothstep(.36,.86,noise2(q*.79)+.23*noise2(q*4.));
    weather=.584+.382*hash21(floor(tile))+.178*noise2(q*18.)+.199*grain;
    weather*=1.-channel*.802;
    weather*=1.-glaze*.243;
    micro=.109; wet=glaze*.316;
  `,
  ],
  kerb: [
    0.721,
    0.045,
    `
    weather=.721+.139*noise2(q*4.52)+.294*grain+.183*noise2(q*82.);
    micro=.077;
  `,
  ],
  slate: [
    0.482,
    0.116,
    `
    vec2 slab=q/vec2(.721,.741);
    weather=.662+.183*hash21(floor(slab))+.172*noise2(q*1.3)+.168*grain+.153*noise2(q*46.);
    weather*=1.-joint(slab,.0036)*.636;
    micro=.051;
  `,
  ],
  brick: [
    0.812,
    0.013,
    `
    vec2 brick=q/vec2(.294,.096);
    brick.x+=mod(floor(brick.y),2.)*.5;
    weather=.596+.589*hash21(floor(brick))+.171*grain+.17*noise2(q*4.712);
    float bed=joint(brick,.037);
    weather*=1.-bed*.34;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.362,.32,.265),bed*.533);
    micro=.129;
  `,
  ],
  timber: [
    0.517,
    0.08,
    `
    vec2 board=q/vec2(.137,2.51);
    float rings=noise2(vec2(q.x*84.62,q.y*1.027)+.735*noise2(q*4.53));
    weather=.59+.219*grain+.414*rings+.21*hash21(floor(board));
    weather*=1.-joint(board,.036)*.689;
    micro=.06;
  `,
  ],
  powder: [
    0.341,
    0.534,
    `
    float seam=joint(q/vec2(1.782,.737),.0029);
    weather=.938+.093*grain;
    weather*=1.-seam*.54;
    micro=.029;
  `,
  ],
  roof: [
    0.621,
    0.082,
    `
    vec2 tile=q/vec2(.227,.379);
    float roll=cos(tile.x*6.28318);
    weather=.813+.249*hash21(floor(tile))+.131*grain+.173*roll;
    weather*=1.-joint(tile,.008)*.426;
    micro=.137;
  `,
  ],
};

// One linked program for the entire palette. The branch is uniform over each draw.
const treatments = Object.values(finishes);
const surfaceShader = treatments
  .map((entry, i) => (i ? 'else ' : '') + 'if(coating==' + i + '){' + entry[2] + '}')
  .join('\n');

export function finish(s: Workshop, type: Finish, tint: string) {
  const key = 'surface/' + type + '/' + tint;
  const mat = s.material(key, () => {
    const [roughness, metalness] = finishes[type];
    const m = new MeshStandardMaterial({ color: tint, roughness, metalness });
    m.customProgramCacheKey = () => 'district/stone';
    m.onBeforeCompile = (program) => {
      program.uniforms.walk = s.distance;
      program.uniforms.rain = s.rain;
      program.uniforms.coating = { value: treatments.indexOf(finishes[type]) };
      program.uniforms.power = s.exposure;
      program.uniforms.lamps = { value: lamps };
      program.vertexShader =
        'varying vec3 pos;\n' +
        program.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        vec4 localPosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          localPosition=instanceMatrix*localPosition;
        #endif
        pos=(modelMatrix*localPosition).xyz;
      `,
        );
      program.fragmentShader =
        'varying vec3 pos;\nuniform float walk;\nuniform float rain;\nuniform int coating;\n' +
        noise +
        facadeShader +
        program.fragmentShader
          .replace(
            '#include <normal_fragment_maps>',
            `
        #include <normal_fragment_maps>
        vec3 absolute=pos+vec3(walk,0.,0.);
        vec3 facing=inverseTransformDirection(normal,viewMatrix);
        vec3 axis=abs(facing);
        vec2 q=axis.y>.69?absolute.xz:axis.x>.69?absolute.zy:absolute.xy;
        float grain=noise2(q*131.14);
        float micro=.0,weather=1.,wet=0.;
        ${surfaceShader}
        // Water collects on horizontal exterior faces, with a much drier strip under the lintel.
        if(rain>.001&&pos.z>1.174){
          float pool=rain*max(0.,facing.y)*smoothstep(1.174,2.994,pos.z);
          weather*=1.-pool*.284;
          wet+=pool*.241;
          micro*=1.-pool*.263;
        }
        diffuseColor.rgb*=max(weather,.13);
        roughnessFactor=clamp(roughnessFactor-wet,.077,1.);
        vec3 jitter=vec3(grain-.5,noise2(q*121.+8.9)-.5,noise2(q*156.+.7)-.5);
        normal=normalize(normal+micro*jitter);
      `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
        if(pos.z>1.045 && pos.y<5.89){
          vec3 spill=overhang(absolute,facing,grain);
          outgoingLight+=(diffuseColor.rgb+vec3(.039))*spill*1.573;
        }
        // Soft contact darkening beneath the lintels and where the wall meets the paving.
        float y=pos.y;
        float contact=y>5.28?exp(-abs(mod(y-5.217,2.71)-2.58)*8.56):exp(-abs(3.784-y)*10.13)+exp(-abs(y-.296)*15.38);
        outgoingLight*=1.-contact*axis.z*.247;
        #include <opaque_fragment>
      `,
          );
    };
    return m;
  });
  s.animatedPaint.add(mat);
  return mat;
}

export function plane(s: Workshop, p: Object3D, x: number, y: number, z: number, w: number, h: number, mat: Material) {
  s.animatedPaint.add(mat);
  const object = s.mesh(
    p,
    s.geometry('plane', () => new PlaneGeometry()),
    mat,
    x,
    y,
    z,
  );
  object.scale.set(w, h, 1);
  return object;
}

export function mural(
  s: Workshop,
  p: Group,
  url: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  aspect: number,
  power = 0.742,
) {
  const targetRatio = w / h;
  const mat = s.material('print/' + url + targetRatio + power, () => {
    const map = s.photo(url);
    const u = Math.min(1, targetRatio / aspect);
    const v = Math.min(1, aspect / targetRatio);
    // Geometry owns UV cropping. Reuse the same image across signs, doors and screens.
    const material = new MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      color: new Color().setScalar(power),
      side: DoubleSide,
    });
    material.userData.uv = [u, v];
    return material;
  });
  const image = plane(s, p, x, y, z, w, h, mat);
  const [u, v] = mat.userData.uv;
  if (u !== 1 || v !== 1) {
    const geometry = s.geometry('crop/' + u + '/' + v, () => {
      const geom = new PlaneGeometry(),
        uv = geom.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * u, 0.5 + (uv.getY(i) - 0.5) * v);
      return geom;
    });
    image.geometry = geometry;
  }
  image.renderOrder = 0.13;
  return image;
}

// A procedural street on the opposite side of the glass supplies parallax and Fresnel reflections.
// Unlike a second scene render, it is shared by the shop front, doors and all residential windows.
export function glazing(s: Workshop, upper = false) {
  return s.material(
    'glazing/' + upper,
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          night: s.exposure,
          walk: s.distance,
          seconds: s.time,
          rain: s.rain,
          amount: { value: upper ? 0.651 : 0.103 },
        },
        vertexShader: `
      varying vec3 pos;
      varying vec2 st;
      void main(){
        st=uv;
        vec4 v=vec4(position,1.);
        #ifdef USE_INSTANCING
          v=instanceMatrix*v;
        #endif
        vec4 world=modelMatrix*v;
        pos=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }
    `,
        fragmentShader: `
      varying vec3 pos;
      varying vec2 st;
      uniform float walk;
      uniform float seconds;
      uniform float night;
      uniform float amount;
      uniform float rain;
      ${noise}
      // Small beads collect on the pane. Heavier drops slide down curved paths, leaving
      // a short trail. Evaluate in metres and damp sub-pixel highlights at a distance.
      vec3 bead(vec2 origin,float phase,float sliding,float footprint){
        vec2 pitch=mix(vec2(.083,.091),vec2(.191,.741),sliding);
        vec2 grid=origin/pitch;
        float column=hash21(vec2(floor(grid.x),phase));
        float flow=seconds*(.182+.184*column);
        grid.y+=column*6.283+sliding*(flow+.036*sin(flow*17.314));
        vec2 index=floor(grid);
        float seed=hash21(index+phase);
        float radius=mix(.0041,.0093,seed)*mix(1.,1.384,sliding);
        if(seed<.58||radius<footprint*.201)return vec3(0.);
        float bend=.172*sin(origin.y*13.143+phase*seed);
        vec2 centre=vec2(.218+.548*hash21(index),.251+.389*seed);
        vec2 at=(fract(grid)-centre)*pitch/radius;
        at.x+=sliding*bend;
        at.y*=1.-sliding*.278;
        float r=dot(at,at);
        float trail=(1.-smoothstep(.0,.68,abs(at.x)))*smoothstep(.081,1.3,at.y)*(1.-smoothstep(1.618,7.212,at.y));
        float edge=min(.961,footprint/radius*.548);
        float shape=1.-smoothstep(1.-edge,1.+edge,r);
        float visible=smoothstep(.226,.98,radius/footprint);
        float glint=max(0.,1.-length(at-vec2(-.329,.431))*1.743);
        return vec3(shape*at.y,shape+trail*.118*sliding,glint*glint)*visible;
      }
      void main(){
        vec3 dir=normalize(cameraPosition-pos);
        float fresnel=pow(1.-clamp(dir.z,0.,1.),3.);
        vec2 plane=pos.xy+vec2(walk,0.)-dir.xy*17./max(dir.z,.18);
        plane+=.087*sin(st.yx*6.28);
        float sky=smoothstep(.35,1.,1.-night);
        float city=step(plane.y,9.+hash21(vec2(floor(plane.x*.1),7.9))*8.);
        vec2 grid=plane/vec2(2.544,2.973);
        float rows=hash21(floor(grid));
        float bars=joint(grid,.134);
        float panes=(1.-bars)*step(.358,rows)*city;
        vec3 glass=mix(vec3(.036,.073,.127),vec3(.32,.54,.88),sky);
        glass*=.27+noise2(plane*.195)*.42;
        glass*=1.-city*.53;
        float layers=smoothstep(.16,.29,fract(grid.y));
        glass+=pow(rows,2.)*panes*layers*mix(vec3(1.,.508,.197),vec3(.523,.719,1.),step(.733,rows))*.883;
        glass+=vec3(.123,.153,.174)*panes*.21;
        float ribbon=exp(-abs(plane.y-3.86)*4.184)*.572;
        glass+=ribbon*vec3(.73,.864,1.);
        float farLamp=length(vec2(mod(plane.x+4.,11.8)-5.9,plane.y-4.9));
        glass+=vec3(.994,.536,.219)*(.179/(farLamp*farLamp+.123));
        float autoX=mod(seconds*8.637+32.,72.)-36.;
        vec2 headlights=vec2(plane.x-autoX,plane.y-.933);
        glass+=vec3(.562,.798,.984)*(.14/(dot(headlights,headlights)+.091));
        float dust=noise2(st*vec2(261.,3.2))*noise2(st*56.);
        float rim=joint(st,.009);
        glass+=vec3(.121,.16,.223)*(dust*.073+rim*.413);
        float alpha=amount+.437*fresnel+.066*rim+.032*dust;
        float footprint=max(.0004,length(fwidth(pos.xy)));
        if(rain>.011&&footprint<.067){
          vec2 fixedGlass=pos.xy+vec2(walk,0.);
          vec3 beads=bead(fixedGlass,7.71,0.,footprint)+bead(fixedGlass,1.33,1.,footprint);
          float runoff=rain*smoothstep(.61,1.083,pos.z);
          glass+=runoff*(beads.x*.146+beads.z*1.479)*vec3(.69,.84,1.);
          alpha+=runoff*min(beads.y*.291,.46);
        }
        gl_FragColor=vec4(max(vec3(.0),glass),min(.899,alpha));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
      }),
  );
}

export function paintBox(s: Workshop, shade: string, energy: number = 1) {
  const mat = s.material(
    'advert/' + shade + energy,
    () =>
      new MeshBasicMaterial({
        color: new Color(shade).multiplyScalar(energy),
      }),
  );
  s.animatedPaint.add(mat);
  return mat;
}
