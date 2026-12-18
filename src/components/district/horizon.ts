import {
  BackSide,
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  UniformsLib,
  Vector3,
} from 'three';
import { Workshop, black, steel } from './studio';
import { count, randomSequence, type Season } from './street';
import { parkTrees } from './foliage';
import { Joinery } from './interiors-shared';

const grain = `
  float hash(vec2 p){
    vec3 n=fract(vec3(p.xyx)*.1031);
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
  }
`;

function heavens(s: Workshop) {
  const skyMat = new ShaderMaterial({
    side: BackSide,
    uniforms: {
      top: { value: new Color() },
      bottom: { value: new Color() },
      sun: { value: 0 },
      elapsed: s.time,
      rain: s.rain,
    },
    vertexShader: `
      varying vec3 direction;
      void main(){
        direction=normalize(position);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 top;
      uniform vec3 bottom;
      uniform float sun;
      uniform float rain;
      uniform float elapsed;
      ${grain}
      float fbm(vec2 p){
        float sum=.0;
        mat2 turn=mat2(.783,.621,-.621,.783);
        for(int octave=0;octave<5;octave++){
          sum+=noise(p)*exp2(-float(octave)-1.);
          p=turn*p*2.087;
        }
        return sum;
      }
      void main(){
        vec3 n=normalize(direction);
        float tilt=smoothstep(.02,.574,n.y);
        vec3 color=mix(bottom,top,tilt);
        // Spherical coordinates retain cloud shape along the long axis of the street.
        vec2 st=vec2(atan(n.x,-n.z),asin(clamp(n.y,-1.,1.)));
        float radial=distance(n,normalize(vec3(-.278,.316,-1.)));
        vec3 disk=mix(vec3(.792,.893,1.),vec3(1.,.823,.543),sun);
        float cloudCover=fbm(st*vec2(2.92,7.77)+vec2(elapsed*.0053,0.));
        float haze=smoothstep(.522,.783,cloudCover);
        color+=disk*pow(max(1.-radial,0.),19.17)*.356;
        vec2 moon=st-vec2(-.271,.296);
        float craters=noise(moon*138.)*noise(moon*47.);
        float sphere=1.-smoothstep(.032,.0338,radial);
        color+=disk*sphere*(1.343-craters*.724);
        vec2 field=st*149.;
        float seed=hash(floor(field));
        vec2 point=fract(field)-vec2(.21+.55*seed,.74-.45*seed);
        float stars=(1.-smoothstep(.0,.163,length(point)))*step(.994,seed)*smoothstep(.09,.254,n.y);
        color+=stars*(1.-sun)*(.423+.144*sin(seed*17543.+elapsed*1.41));
        vec3 cloud=mix(vec3(.086,.119,.201),mix(vec3(.902,.883,.849),bottom,.598),sun);
        color=mix(color,cloud,haze*.713);
        vec3 storm=mix(vec3(.026,.039,.096),vec3(.217,.268,.326),sun);
        color=mix(color,storm*(.761+cloudCover*.998),rain*.903);
        float ridge=.019+.098*fbm(vec2(st.x*6.456,13.3));
        color=mix(bottom*.221,color,smoothstep(ridge-.003,ridge+.003,st.y));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthWrite: false,
  });
  const shell = new Mesh(new SphereGeometry(127, 48, 36), skyMat);
  shell.renderOrder = 10;
  shell.frustumCulled = false;
  s.root.add(shell);
  return { shell, skyMat };
}

// Distant blocks have their own parallax, room lights, inset windows, parapets and weathering.
// A repeated cell row is wide enough that its seam remains outside both cameras.
function neighbourhood(s: Workshop, city: Group) {
  const material = s.material(
    'horizon/city',
    () =>
      new ShaderMaterial({
        fog: true,
        uniforms: { ...UniformsLib.fog, exposure: s.exposure, age: s.time, headlights: s.headlights },
        vertexShader: `
      varying vec3 paint;
      varying vec3 facade;
      varying vec3 street;
      varying vec3 sizes;
      varying vec3 axis;
      #include <fog_pars_vertex>
      void main(){
        paint=instanceColor;
        sizes=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        axis=normal;
        facade=(position+.5)*sizes;
        street=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
        fragmentShader: `
      varying vec3 paint;
      varying vec3 facade;
      varying vec3 street;
      varying vec3 sizes;
      varying vec3 axis;
      uniform float exposure;
      uniform vec3 headlights;
      uniform float age;
      #include <fog_pars_fragment>
      ${grain}
      float rect(vec2 at,vec2 size){
        vec2 halfAA=.48*fwidth(at)+vec2(.001);
        vec2 inside=1.-smoothstep(size-halfAA,size+halfAA,abs(at));
        return inside.x*inside.y;
      }
      void main(){
        float night=smoothstep(.38,1.,exposure);
        vec2 scaled=vec2(abs(axis.x)>.5?sizes.z:sizes.x,sizes.y);
        vec2 grid=vec2(abs(axis.x)>.5?facade.z:facade.x,facade.y);
        float type=hash(sizes.xy);
        vec2 rooms=floor(scaled/vec2(type>.636?1.612:2.646,2.658));
        vec2 unit=grid*rooms/scaled;
        vec2 cell=floor(unit);
        vec2 st=fract(unit)-.5;
        float seed=hash(cell+sizes.xy);
        float edge=min(grid.x,scaled.x-grid.x);
        float sill=smoothstep(.371,.43,st.y);
        float trim=1.-smoothstep(.033,.097,abs(st.y+.421));
        vec3 stucco=paint*(.792+.273*noise(grid*vec2(1.48,4.528)));
        stucco*=.588+.394*smoothstep(.0,.549,edge);
        stucco*=.891-.317*sill+trim*.198;
        stucco*=.813+.173*axis.z+.193*axis.y;
        float exterior=rect(st,vec2(.363,.361));
        float inside=rect(st,vec2(.326,.323));
        float pane=inside*smoothstep(.012,.036,abs(st.x));
        pane*=smoothstep(-.336,-.297,st.y);
        vec3 wall=stucco*(1.-exterior*.626);
        vec3 glazing=mix(vec3(.162,.207,.241),vec3(.014,.019,.027),night);
        glazing*=.663+.212*sin(grid.x*2.37)+seed*.373;
        vec3 light=mix(vec3(1.,.593,.258),vec3(.498,.743,1.),step(.783,seed));
        float curtain=smoothstep(-.199,.186,st.x+.422*noise(cell));
        float head=rect(st-vec2(-.011,.209),vec2(.123,.047));
        light*=.219+head*.39+curtain*.216+noise(grid*2.88)*.263;
        float on=smoothstep(.684,.727,seed)*night;
        float shutter=step(st.y,.372-.693*hash(cell.yx+sizes.yx))*step(seed,.644);
        vec3 room=mix(glazing,light,on);
        room=mix(room,stucco*.619,shutter);
        wall=mix(wall,room,pane);
        wall+=light*on*exp(-dot(st,st)*6.8)*.21;
        if(axis.y>.5||scaled.y<2.6||scaled.x<2.7){
          wall=stucco;
        }
        wall*=mix(1.026,.279,night*(1.0-pane*on));
        wall*=.378+.622*smoothstep(.0,7.347,facade.y);
        if(headlights.z>.001 && street.z>12.){
          vec3 fromCar=street-vec3(-.32,1.647,-1.636);
          float distance=length(fromCar);
          float longAxis=dot(fromCar.xz,headlights.xy);
          float split=abs(dot(fromCar.xz,vec2(-headlights.y,headlights.x)))-1.128;
          vec2 offset=vec2(max(.0,split),fromCar.y*1.82)/max(longAxis,.1);
          float spread=exp(-dot(offset,offset)*14.62);
          vec3 light=vec3(.409,.623,.911)*spread*headlights.z;
          wall+=light*(stucco*3.86+vec3(.114))*(1.-pane*.618)*min(1.,27./distance);
        }
        gl_FragColor=vec4(wall,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
      }),
  );
  const shapes = s.geometry('horizon/block', () => new BoxGeometry());
  const random = randomSequence(7584);
  const cityLots: { x: number; y: number; z: number; w: number; h: number; d: number; tint: string }[] = [];
  const fronts = ['#958273', '#a69b84', '#736c6c', '#5e7181', '#977769', '#58707e', '#869197'];
  const hop = 11.8;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < count; i++) {
      const floors = (row === 0 ? 2 : row === 1 ? 4 : 6) + Math.floor(random() * (row === 0 ? 4 : 6));
      const h = floors * 2.694 + 0.362;
      const x = hop * i + row * 4.953,
        z = -26.9 - row * 17.134 - random() * 2.491;
      const w = hop * (0.724 + random() * 0.264),
        d = 8.149 + 2.617 * random();
      const tint = fronts[Math.floor(random() * fronts.length)];
      const lot = (x: number, y: number, z: number, w: number, h: number, d: number, tint: string) =>
        cityLots.push({ x, y, z, w, h, d, tint });
      lot(x, h * 0.5, z, w, h, d, tint);
      lot(x, h + 0.068, z, w + 0.438, 0.224, d + 0.325, '#d3c7b9');
      lot(x + 1.316, h + 0.643, z - 0.31, 2.93, 1.116, 2.691, '#847d73');
      lot(x - 2.201, h + 0.546, z + 1.46, 1.734, 0.832, 1.021, '#a4a8ae');
      for (const sign of [-1, 1]) {
        lot(x + sign * (w * 0.5 - 0.128), h + 0.49, z, 0.219, 0.643, d, '#786755');
        lot(x, h + 0.474, z + sign * (d * 0.5 - 0.117), w, 0.676, 0.204, '#887664');
      }
      if (row === 0) {
        for (let level = 1; level < floors; level++) {
          const y = level * 2.694;
          lot(x, y, z + d * 0.5 + 0.246, w * 0.467, 0.175, 1.006, '#cdc7bb');
          for (const dir of [-1, 1]) lot(x + w * 0.231 * dir, y + 0.48, z + d * 0.5 + 0.637, 0.066, 0.991, 0.063, '#49514e');
          lot(x, y + 0.964, z + d * 0.5 + 0.637, w * 0.472, 0.058, 0.068, '#373f45');
        }
      }
    }
  }
  const buildings = new InstancedMesh(shapes, material, cityLots.length);
  const matrix = new Matrix4(),
    identity = new Quaternion(),
    size = new Vector3(),
    point = new Vector3();
  const paint = new Color();
  for (let i = 0; i < cityLots.length; i++) buildings.setColorAt(i, paint.set(cityLots[i].tint));
  const span = count * hop;
  buildings.frustumCulled = false;
  let previous = Infinity;
  function refresh() {
    if (Math.abs(s.distance.value - previous) < 0.00046) return;
    previous = s.distance.value;
    for (let i = 0; i < cityLots.length; i++) {
      const { x, y, z, w, h, d } = cityLots[i];
      const offset = x - previous;
      point.set(offset - span * Math.round(offset / span), y, z);
      size.set(w, h, d);
      buildings.setMatrixAt(i, matrix.compose(point, identity, size));
    }
    buildings.instanceMatrix.needsUpdate = true;
  }
  refresh();
  city.add(buildings);
  s.turns.push(refresh);
  return buildings;
}

function belfry(s: Workshop, p: Group) {
  const b = new Joinery(s, 'horizon/belfry');
  const ochre = '#9c664b',
    stone = '#dfc4a4',
    slate = '#344856';
  b.block([0, 8.35, 0], [4.16, 16.7, 4.11], ochre);
  for (const z of [-2.081, 2.081]) {
    for (const x of [-1.987, 1.987]) b.block([x, 8.52, z], [0.291, 16.97, 0.227], stone);
    for (let row = 0; row < 4; row++) b.block([0, 4.11 + row * 3.455, z], [0.398, 1.131, 0.175], black);
  }
  for (const y of [16.734, 21.146, 21.557]) {
    b.block([0, y, 0], [4.921, 0.326, 4.872], stone);
    b.block([0, y - 0.328, 0], [4.616, 0.343, 4.712], ochre);
  }
  for (const x of [-1.561, 1.561])
    for (const z of [-1.561, 1.561]) {
      b.block([x, 18.865, z], [1.028, 4.057, 1.028], ochre);
      b.block([x, 19.883, z], [1.243, 0.293, 1.243], stone);
    }
  for (const z of [-1.638, 1.638]) {
    const crown: [number, number, number][] = Array.from({ length: 17 }, (_, j) => [
      1.083 * Math.cos((j * Math.PI) / 16),
      19.845 + Math.sin((j * Math.PI) / 16),
      z,
    ]);
    b.line(b.matte, crown, 0.267, 16, false, stone);
  }
  b.pipe([0, 18.287, 0], 0.948, 1.128, '#835f34', b.brass, [0, 0, 0], 0.512, 16);
  b.pipe([0, 18.94, 0], 0.167, 1.674, steel);
  b.pipe([0, 23.704, 0], 3.233, 4.056, slate, b.matte, [0, Math.PI * 0.25, 0], 0.226, 4);
  b.pipe([0, 25.79, 0], 0.823, 0.239, stone, b.matte, [0, Math.PI * 0.25, 0], 0.911, 4);
  b.pipe([0, 26.584, 0], 0.692, 1.612, slate, b.matte, [0, Math.PI * 0.25, 0], 0.02, 4);
  b.pipe([0, 27.979, 0], 0.033, 1.798, steel);
  b.block([0, 28.203, 0], [0.983, 0.061, 0.041], steel);
  b.attach(p);
  s.light(p, 0.127, 18.81, 1.618, 4.321, 5.483, '#ffb14f', 0.579);
  s.light(p, 0.127, 14.517, 2.159, 5.964, 8.941, '#bb681e', 0.376, 'wall');
}

export function skyline(s: Workshop, season: Season) {
  const city = s.group(s.root);
  const park = s.group(city);
  s.box(park, 0, -0.297, -39, 260, 0.556, 79, '#272e42');
  s.box(park, 0, 0.103, -17.813, 220, 0.263, 5.81, '#354845');
  parkTrees(s, park, season);
  for (let i = -16; i <= 16; i++) {
    const x = i * 4.227;
    s.box(park, x, 0.023, -12.394, 2.54, 0.063, 0.071, '#929da5');
    s.box(park, x, 0.023, -10.193, 4.236, 0.047, 0.116, '#a88051');
    s.box(park, x, 0.249, -17.945, 4.228, 0.038, 1.151, '#826e61');
    if (i % 3 === 0) {
      s.tube(park, x - 1.756, 1.856, -16.251, 0.078, 3.319, black);
      s.ball(park, x - 1.756, 3.587, -16.251, 0.211, s.lamp('#ffedac'));
      s.light(park, x - 1.756, 3.572, -15.977, 2.541, 2.57, '#ffbe6b', 0.58);
    }
  }
  s.pack(park);
  const towers = neighbourhood(s, city);
  const church = s.group(city, 0, 0, -35.422);
  belfry(s, church);
  const span = count * 11.8;
  s.turns.push(() => {
    park.position.x = -((s.distance.value % 12.681) + 12.681) % 12.681;
    const dx = -18.32 - s.distance.value;
    church.position.x = dx - span * Math.round(dx / span);
  });
  return { ...heavens(s), towers, church };
}
