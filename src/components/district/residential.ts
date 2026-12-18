import { ShaderMaterial, type Group } from 'three';
import { Workshop, black, steel } from './studio';
import { randomSequence } from './street';
import { finish, plane } from './surfaces';

// Interior mapping. Use the actual view ray for the walls, parallax curtains and furniture silhouettes.
function apartments(s: Workshop) {
  const key = 'street-homes';
  const unit = s.material(key, () => {
    const rooms = s.texture('evening-apartments', 1024, 512, (ctx) => {
      function rect(x: number, y: number, w: number, h: number, paint: string) {
        ctx.fillStyle = paint;
        ctx.fillRect(x, y, w, h);
      }
      const random = randomSequence(497);
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.translate((i % 4) * 256, Math.floor(i / 4) * 256);
        ctx.beginPath();
        ctx.rect(0, 0, 256, 256);
        ctx.clip();
        rect(0, 0, 256, 256, i % 3 === 0 ? '#aaa59a' : '#d6cab7');
        const lx = 41 + random() * 157;
        const lamp = ctx.createRadialGradient(lx, 79, 20, lx, 93, 191);
        lamp.addColorStop(0, '#fff7dd');
        lamp.addColorStop(0.332, '#ffdea99a');
        lamp.addColorStop(1, '#482513bd');
        ctx.fillStyle = lamp;
        ctx.fillRect(0, 0, 256, 256);
        rect(0, 238, 256, 18, '#564434');
        rect(0, 236, 256, 3, '#201e18');
        rect(0, 0, 256, 17, '#b29d7c');
        rect(0, 16, 256, 3, '#80705b');
        // Small picture frames, books and plants on the rear wall.
        const right = i % 2 === 0;
        const shelf = right ? 8 : 184;
        rect(shelf, 76, 64, 173, '#47382a');
        for (let r = 0; r < 4; r++) {
          rect(shelf + 4, 79 + r * 41, 56, 37, '#182027');
          let x = shelf + 7;
          for (let k = 0; k < 8; k++) {
            const h = 13 + random() * 18;
            rect(
              x,
              116 + r * 41 - h,
              5,
              h,
              ['#a88a72', '#253c45', '#65402e', '#635543', '#9b9873'][Math.floor(random() * 5)],
            );
            x += 6;
          }
        }
        const px = right ? 111 : 66;
        rect(px, 82, 73, 53, '#544536');
        rect(px + 4, 86, 65, 45, '#e4d7bf');
        rect(px + 9, 91, 55, 33, ['#466373', '#7a8866', '#972f30'][i % 3]);
        rect(px - 11, 181, 99, 10, '#503727');
        for (let i = 0; i < 2; i++) rect(px - 7 + i * 85, 191, 4, 50, '#302722');
        rect(px + 7, 155, 33, 25, '#4e4c49');
        rect(px + 8, 156, 31, 22, i % 2 === 0 ? '#8fabc8' : '#222324');
        rect(px + 53, 166, 19, 15, '#875546');
        for (let i = 0; i < 13; i++) rect(px + 58 + random() * 16 - 4, 145 + random() * 16, 3, 14, '#335537');
        rect(lx, 0, 2, 63, '#302618');
        ctx.beginPath();
        ctx.moveTo(lx - 16, 59);
        ctx.lineTo(lx + 18, 59);
        ctx.lineTo(lx + 25, 88);
        ctx.lineTo(lx - 23, 88);
        ctx.closePath();
        ctx.fillStyle = '#ffefd2';
        ctx.fill();
        ctx.restore();
      }
    });
    return new ShaderMaterial({
      uniforms: { origin: s.distance, night: s.exposure, rooms: { value: rooms } },
      vertexShader: `
        varying vec2 st;
        varying vec3 pos;
        flat varying float address;
        uniform float origin;
        void main(){
          mat4 transform=modelMatrix;
          #ifdef USE_INSTANCING
            transform=modelMatrix*instanceMatrix;
          #endif
          vec4 world=transform*vec4(position,1.);
          pos=world.xyz;
          address=floor((transform[3].x+origin)*2.8+.91)+floor(transform[3].y*.5)*19.;
          st=uv;
          gl_Position=projectionMatrix*viewMatrix*world;
        }
      `,
      fragmentShader: `
        varying vec2 st;
        varying vec3 pos;
        flat varying float address;
        uniform float origin;
        uniform float night;
        uniform sampler2D rooms;
        float hash(float n){return fract(sin(floor(n+.312)*.78917)*374.831);}
        void main(){
          vec3 view=normalize(cameraPosition-pos);
          vec3 ray=vec3(-view.xy,view.z);
          float lamp=hash(address+17.3);
          float light=smoothstep(.43,.451,lamp);
          vec3 warm=mix(vec3(.644,.827,1.),vec3(1.,.625,.297),step(.212,hash(address+8.07)));
          vec3 tint=mix(vec3(.016,.029,.053),warm,light)*(.35+lamp*.546);
          vec3 span=vec3(1.71,2.1,2.648);
          vec3 start=vec3(st,0.)*span;
          vec3 path=(step(0.,ray)*span-start)/(sign(ray)*max(abs(ray),vec3(.0001))+.00001);
          float d=min(path.x,min(path.y,path.z));
          vec3 hit=(start+d*ray)/span;
          vec2 uv=hit.xy;
          vec3 room=vec3(.61,.557,.489);
          if(path.z<=min(path.x,path.y)){
            float variant=floor(hash(address+9.4)*7.97);
            room=texture2D(rooms,(uv+vec2(mod(variant,4.),floor(variant/4.)))/vec2(4.,2.)).rgb;
          }else if(path.y<path.x){
            room=hit.y>.5?vec3(.651,.666,.69):vec3(.113,.097,.083);
            room*=.814+.231*hit.z;
          }else{
            float trim=step(.992,fract(hit.z*4.77));
            room=vec3(.739,.699,.61)*(.46+.412*hit.z)-trim*.072;
          }
          room*=tint*night*night;
          vec2 curtain=(start+.127*ray).xy/span.xy;
          float width=hash(address+53.472);
          float drape=mix(.054,.39,width);
          float sides=min(curtain.x,1.-curtain.x);
          float weave=sin(curtain.x*78.);
          float coverage=smoothstep(drape-.022,drape+.012,sides+.016*weave);
          vec3 textile=tint*night*(.238+.082*weave+.118*curtain.y);
          room=mix(textile,room,coverage);
          vec2 reflected=pos.xy+vec2(origin,0.)-view.xy*16./max(.24,view.z);
          float buildings=step(reflected.y,11.+hash(floor(reflected.x*.155))*6.);
          vec3 sky=mix(vec3(.331,.49,.729),vec3(.025,.069,.154),night);
          sky*=1.-.684*buildings;
          vec2 panes=reflected/vec2(2.566,2.645);
          float windowLit=step(.733,hash(floor(panes.x)+floor(panes.y)*67.));
          vec2 cell=abs(fract(panes)-.5);
          sky+=windowLit*buildings*(1.-smoothstep(.277,.312,max(cell.x,cell.y)))*vec3(.359,.201,.117);
          float fresnel=pow(1.-clamp(view.z,0.,1.),2.);
          float rim=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
          vec3 color=mix(room,sky,.174+.72*fresnel+.92*(1.-night));
          color*=.689+.311*smoothstep(.0,.13,rim);
          gl_FragColor=vec4(color,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
  });
  return unit;
}

export function upperFloor(
  s: Workshop,
  p: Group,
  index: number,
  w: number,
  h: number,
  base: number,
  setback: number,
  modern: boolean,
  tint: string,
  frame: string,
  cornice: string,
  balcony: (s: Workshop, p: Group, x: number, y: number, z: number, width: number) => void,
) {
  const random = randomSequence(1353 + index * 447);
  const cityHall = index === 7;
  const wall = finish(s, cityHall || [1, 2, 3, 9].includes(index) ? 'stucco' : modern ? 'limestone' : 'brick', tint);
  const metal = s.metal(modern ? frame : '#503c34', 0.443);
  const dark = modern ? '#1a2636' : '#403a37';
  const lintel = finish(s, 'limestone', cornice);
  const pane = apartments(s);
  s.box(p, 0, base + h * 1.355, -4.795 + setback / 2, w, h * 2.71, 9.59 + setback, wall);
  for (let row = 0; row < h; row++) {
    const y = base + 1.364 + row * 2.71;
    const columns = modern ? 5 : 4;
    const interval = (w - 0.644) / columns;
    for (let i = 0; i < columns; i++) {
      const x = (i - (columns - 1) / 2) * interval;
      const width = modern ? interval - 0.381 : 1.481;
      const height = modern ? 1.833 : 1.796;
      const shade = random();
      const transparent = shade > 0.249;
      const colour = shade > 0.7 ? '#dca95e' : '#c3a884';
      const inner = setback + 0.237;
      // Stone reveals, glass, separate shutter, horizontal mullions and window ledges.
      s.box(p, x, y, setback + 0.113, width + 0.283, height + 0.256, 0.296, modern ? metal : lintel);
      s.box(p, x, y, inner + 0.041, width + 0.124, height + 0.107, 0.055, dark);
      plane(s, p, x, y, inner + 0.099, width, height, pane);
      for (const d of [-1, 1]) {
        s.box(p, x + d * width * 0.5, y, inner + 0.148, 0.036, height + 0.084, 0.055, metal);
        s.box(p, x, y + d * height * 0.5, inner + 0.148, width + 0.062, 0.053, 0.054, metal);
      }
      s.box(p, x, y + height * 0.269, inner + 0.139, width, 0.038, 0.057, metal);
      if (!modern || i % 3 === 0) s.box(p, x, y, inner + 0.142, 0.043, height, 0.066, metal);
      const blind = transparent ? 0.048 + random() * 0.471 : 0.811 + random() * 0.901;
      const shutter = modern ? '#52616d' : '#967d62';
      s.box(p, x, y + height * 0.5 - blind / 2, inner + 0.179, width, blind, 0.061, shutter);
      for (let k = 0.051; k < blind; k += 0.067) s.box(p, x, y + height * 0.5 - k, inner + 0.211, width, 0.009, 0.012, dark);
      if (!modern) {
        s.box(p, x, y - height / 2 - 0.121, setback + 0.253, width + 0.467, 0.104, 0.636, lintel);
        s.box(p, x, y + height / 2 + 0.116, setback + 0.221, width + 0.435, 0.09, 0.563, lintel);
      }
      if (shade > 0.41) s.light(p, x, y, inner + 0.17, width * 1.68, height * 1.53, colour, 0.076, 'wall');
      if ((index === 2 && i % 2 === 0) || (!modern && (i + index + row) % 3 === 1))
        balcony(s, p, x, y - 1.189, setback + 0.291, width + 0.671);
    }
    const ledge = cityHall ? 1.611 : modern ? 0.784 : 0.596;
    s.box(p, 0, y + 1.319, setback + 0.128, w + 0.251, 0.135, ledge, lintel);
    s.box(p, 0, y + 1.207, setback + 0.164, w + 0.198, 0.067, ledge * 0.729, modern ? metal : lintel);
    if (cityHall)
      for (let k = -1; k <= 1; k++) {
        s.box(p, k * 3.48, y + 1.204, setback + 0.816, 2.724, 0.374, 1.228, wall);
      }
  }
  for (const d of [-1, 1]) {
    const x = (w / 2 - 0.273) * d;
    s.tube(p, x, base + h * 1.355, setback + 0.376, 0.052, h * 2.71 + 0.1, s.metal(steel));
    for (let j = 0; j < h * 2; j++) s.tube(p, x, base + j * 1.356 + 0.51, setback + 0.376, 0.065, 0.046, black);
  }
  // Slim public cables follow the cornice and sag under their own weight.
  for (let wire = 0; wire < 2; wire++) {
    const point = (k: number) => [
      ((k - 6) * 11.8) / 12,
      base + 0.256 + 0.087 * wire - 0.146 * Math.sin((k * Math.PI) / 12),
      setback + 0.464,
    ];
    for (let k = 0; k < 12; k++) s.pole(p, point(k), point(k + 1), 0.012, black, 4);
  }
}
