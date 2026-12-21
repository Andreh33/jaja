import * as T from 'three';
import { Yard } from './puebla';
import type { Front } from './facades';

export const ink = 0x20232b,
  nickel = 0xb9bec1,
  paper = 0xf6f2e9,
  wood = 0xbe8855;
export const floor = 1,
  grain = 2,
  brushed = 3,
  lamp = 4,
  glass = 5,
  slat = 6,
  weave = 7,
  pegboard = 8,
  oak = 9;
export const sides = [-1, 1];
export type Theme = {
  trim: number;
  face: number;
  wall: number;
  tile: number;
  words: [string, string];
  warm?: boolean;
};
type Sign = { at: number; aspect: number; text: string; back: number; colour: number; photo?: number };
const { PI, cos, sin, min, max } = Math;

// Room origin is the centre of the opening. The furnishings share one
// vertex-coloured batch with the room. All printed matter uses one atlas.
export class Room extends Yard {
  readonly half: number;
  readonly height: number;
  private labels: Sign[] = [];
  private prints = new Yard();
  constructor(
    readonly f: Front,
    readonly width: number,
    readonly depth: number,
    readonly mobile: boolean,
    readonly theme: Theme,
  ) {
    super();
    this.half = width * 0.5;
    this.height = min(2.73, f.h - 0.045);
  }
  sign(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    text: string,
    back: number,
    colour = paper,
    photo?: number,
  ) {
    const p = this.prints;
    p.place(this.x, this.z, Math.atan2(this.s, this.c));
    this.labels.push({ at: p.material.length, aspect: w / h, text, back, colour, photo });
    p.panel(x, y, z, w, h, 0xffffff);
  }
  // Existing game merchandise is normalized to its authored bounding box.
  // Bake each piece in the local shelf frame including its smooth normals.
  item(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    coat = 0,
    tint = 0xffffff,
    turn = 0,
  ) {
    const { position, normal, color } = g.attributes;
    const at = this.material.length;
    const a = cos(turn),
      b = sin(turn);
    const v = new T.Vector3(),
      shade = new T.Color(tint);
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i) * w,
        t = position.getZ(i) * d;
      const X = x + a * u + b * t,
        Z = z + a * t - b * u;
      this.pos.push(
        this.x + this.c * X - this.s * Z,
        y + position.getY(i) * h,
        this.z + this.s * X + this.c * Z,
      );
      const nx = normal.getX(i) / w,
        nz = normal.getZ(i) / d;
      v.set(a * nx + b * nz, normal.getY(i) / h, a * nz - b * nx).normalize();
      this.normal.push(this.c * v.x - this.s * v.z, v.y, this.s * v.x + this.c * v.z);
      this.tone.push(
        shade.r * (color?.getX(i) ?? 1),
        shade.g * (color?.getY(i) ?? 1),
        shade.b * (color?.getZ(i) ?? 1),
      );
      this.material.push(coat);
    }
    const idx = g.index;
    if (idx) for (const j of idx.array) this.ids.push(at + j);
    else for (let j = 0; j < position.count; j++) this.ids.push(at + j);
  }
  printMesh() {
    if (typeof document === 'undefined' || !this.labels.length) return;
    const {
      labels,
      f: { project },
    } = this;
    const canvas = document.createElement('canvas'),
      size = this.mobile ? 768 : 1024;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = this.mobile ? 2 : 4;
    const uv = new Float32Array(this.prints.material.length * 2);
    const img = new Image(),
      logo = new Image();
    const hex = (k: number) => '#' + k.toString(16).padStart(6, '0');
    // Two rows of artwork and a ribbon of wayfinding and counter lettering.
    // Repeated catalogue photos are blitted from a single district sheet.
    const cells = this.labels.map((q) => (q.photo === undefined ? 0 : q.photo === -1 ? 1 : 2));
    const n = cells.filter((k) => k === 0).length;
    const used = [0, 0, 0];
    const rects = cells.map((k, j) => {
      const order = used[k]++;
      const i = k === 2 ? (this.labels[j].photo ?? 0) : order;
      const col = k === 2 ? 2 : k === 1 ? 1 : 2;
      const row = k === 2 ? 2 : k === 1 ? 1 : Math.ceil(n / 2);
      const y0 = k === 2 ? 0 : k === 1 ? 0.59 : 0.79;
      const span = k === 2 ? 0.59 : k === 1 ? 0.2 : 0.21;
      const w = size / col,
        h = (size * span) / row;
      return [(i % col) * w + 3, y0 * size + Math.floor(i / col) * h + 3, w - 6, h - 6];
    });
    const draw = (kind: number) => {
      const blitted = new Set<number>();
      for (let j = 0; j < labels.length; j++) {
        const { at, aspect, text, back, colour, photo } = labels[j];
        const [x, y, w, h] = rects[j];
        if (kind < 0)
          uv.set(
            [
              x / size,
              1 - (y + h) / size,
              (x + w) / size,
              1 - (y + h) / size,
              (x + w) / size,
              1 - y / size,
              x / size,
              1 - y / size,
            ],
            at * 2,
          );
        else if (kind !== cells[j]) continue;
        if (photo !== undefined) {
          if (blitted.has(photo)) continue;
          blitted.add(photo);
        }
        ctx.fillStyle = hex(back);
        ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
        const source = photo === -1 ? logo : img;
        if (photo !== undefined && source.naturalWidth) {
          if (photo === -1) {
            const r = source.naturalWidth / source.naturalHeight / aspect;
            const W = w * 0.915 * min(1, r),
              H = h * 0.915 * min(1, 1 / r);
            ctx.drawImage(source, x + (w - W) / 2, y + (h - H) / 2, W, H);
          } else {
            // The archive stores JDC's fashion portraits rotated by 90°.
            const portrait = project === 'jdc-gallery' && (photo === 1 || photo === 2);
            const sx = 12 + (photo % 2) * 800,
              sy = 12 + Math.floor(photo / 2) * 540;
            ctx.save();
            ctx.translate(x + w / 2, y + h / 2);
            if (portrait) ctx.rotate(-PI * 0.5);
            const W = portrait ? h : w,
              H = portrait ? w : h;
            ctx.drawImage(source, sx, sy, 776, 516, -W / 2, -H / 2, W, H);
            ctx.restore();
          }
        } else {
          ctx.save();
          ctx.font = '700 100px Arial, sans-serif';
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'center';
          ctx.fillStyle = hex(colour);
          ctx.translate(x + w / 2, y + h / 2);
          const scale = min(0.765, (0.905 * aspect * 100) / max(1, ctx.measureText(text).width));
          ctx.scale((scale * w) / (100 * aspect), (scale * h) / 100);
          ctx.fillText(text, 0, 3);
          ctx.restore();
        }
      }
      map.needsUpdate = true;
    };
    draw(-1);
    logo.onload = () => {
      draw(1);
      logo.onload = null;
    };
    img.onload = () => {
      draw(2);
      img.onload = null;
    };
    if (used[1]) logo.src = '/district/brands/' + this.f.project + '.webp';
    if (used[2]) img.src = '/district/reflejo/showroom/detalle/' + this.f.project + '.webp';
    map.addEventListener('dispose', () => {
      logo.onload = img.onload = null;
    });
    const geo = this.prints.finish();
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    return new T.Mesh(geo, new T.MeshBasicMaterial({ map, color: 0xf9f6f1, side: T.DoubleSide }));
  }
}

export function fittingsMaterial(r: Room) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.71 });
  const chamber = new T.Vector4(r.half, r.height, r.depth, r.theme.warm ? 1 : 0);
  mat.customProgramCacheKey = () => 'vega-retail-01';
  mat.onBeforeCompile = (s) => {
    s.uniforms.chamber = { value: chamber };
    const vary = 'varying vec4 vShop; varying vec3 vLocal;\n';
    s.vertexShader =
      'attribute float coat;\n' +
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vShop=vec4(position,coat); vLocal=normal;',
      );
    s.fragmentShader =
      'uniform vec4 chamber; uniform mat4 modelMatrix;\n' +
      vary +
      s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
      #include <normal_fragment_begin>
      // Lamp positions and the two lines of light in the polished stone
      // use the actual rail spacing. No extra light sources or frame grabs.
      vec3 p=vShop.xyz;
      vec3 n=normalize(vLocal);
      vec3 tone=diffuseColor.rgb;
      float coat=floor(.5+vShop.w);
      float side=chamber.x-abs(p.x);
      float rear=chamber.z+p.z;
      float wall=max(.0,min(side,rear));
      float seed=fract(52.982*fract(dot(floor(p*341.),vec3(.06711,.00523,.04382))));
      float ao=(.52+.48*smoothstep(.04,.67,wall+p.y))*(.63+.37*smoothstep(.04,.36,wall+chamber.y-p.y));
      float lamps=abs(fract(p.z/chamber.z*ceil(chamber.z/1.82))-.5);
      float cone=1.-smoothstep(.0,.54,lamps);
      float perimeter=1.-smoothstep(.1,1.3,wall);
      float glow=.071+.8*cone*perimeter+.18*perimeter;
      float shade=smoothstep(.04,.31,wall);
      ao*=.53+.47*max(shade,smoothstep(.13,.41,abs(p.y-1.42)));
      vec3 bounce=mix(vec3(.942,.954,.983),vec3(1.,.839,.692),chamber.w);
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float spec=.0;
      if(coat==1.||coat==9.){
        vec2 st=p.xz*vec2(1.48);
        if(coat==9.){
          st=p.xz*vec2(5.7,.74);
          st.y+=.39*floor(st.x);
        }
        vec2 line=abs(fract(st+.5)-.5);
        vec2 px=clamp(fwidth(st)*.62,.001,.1);
        vec2 joint=(1.-smoothstep(.004-px,.004+px,line))*.004/(px+.004);
        float tile=fract(52.98*fract(dot(floor(st),vec2(.06711,.07513))));
        tone*=(.852+.168*tile+.067*seed)*(1.-.57*max(joint.x,joint.y));
        float nearDesk=rear+.41*max(0.,abs(p.x)-1.);
        ao*=.52+.48*smoothstep(.47,1.08,min(nearDesk,side+.22));
        roughnessFactor=.392;
        vec3 localRay=transpose(mat3(viewMatrix*modelMatrix))*reflect(-normalize(vViewPosition),normal);
        vec2 h=p.xz+localRay.xz*(chamber.y-.17)/max(.01,localRay.y);
        float strip=abs(abs(h.x)-(chamber.x-.82));
        float breadth=.093+min(.3,fwidth(strip));
        float reflected=exp(-strip*strip/(breadth*breadth))*step(-chamber.z,h.y)*step(h.y,0.);
        float threshold=1.-smoothstep(.08,1.1,abs(h.x));
        spec+=.101*reflected+.086*threshold*smoothstep(-1.,1.,h.y);
      }
      if(coat==2.||coat==9.){
        float wood=(coat==9.?p.x:dot(p.xz,vec2(.918,.459)))+p.y*.11+.01*sin(p.y*6.66+p.z*2.7+sin(7.*p.x));
        tone*=.904+.111*seed+.089*sin(wood*112.)*(1.-smoothstep(.008,.025,fwidth(wood)))+.04*sin(wood*31.);
      }
      if(coat==3.||coat==5.){
        float horizon=1.-smoothstep(.004,.086,abs(ray.y-.16));
        spec+=(.014+.151*horizon+.064*smoothstep(.13,.21,ray.y));
        roughnessFactor=coat==5.?.16:.33;
        metalnessFactor=coat==5.?.31:.58;
      }
      if(coat==6.) {
        float a=abs(fract(p.y*14.3)-.5);
        tone*=1.-.53*(1.-smoothstep(.015,.048+fwidth(p.y)*3.,a))*(1.-smoothstep(.004,.032,fwidth(p.y)));
      }
      if(coat==7.)tone*=.93+.156*seed;
      if(coat==8.){
        vec2 st=vec2(p.x+p.z,p.y)*19.5;
        float d=length(fract(st)-.5);
        tone*=1.-.78*(1.-smoothstep(.062,.092+fwidth(d),d))*(1.-smoothstep(.074,.36,fwidth(st.y)));
      }
      // The room remains lit after sunset. Exterior illumination still
      // reaches the entrance and falls off toward the back wall.
      float key=.731+.472*n.y+.233*n.z+.148*n.x;
      diffuseColor.rgb=tone*ao*(.19+.23*smoothstep(-chamber.z,0.,p.z));
      totalEmissiveRadiance+=tone*bounce*key*ao*(.407+glow*.648)+vec3(.891,.935,.981)*spec;
      if(coat==4.) totalEmissiveRadiance+=tone*bounce*3.1;
    `,
      );
  };
  return mat;
}
