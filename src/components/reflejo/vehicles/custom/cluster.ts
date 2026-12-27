import * as T from 'three';
import { digitGLSL } from '../instruments';
import { models } from './catalog';
import { type Layout, PI, sin, cos } from './layout';

export const accents = ['#63caff', '#ff6159', '#72ddd7', '#afe76d', '#ffae34', '#6cefd5', '#ffbc8f', '#d2f550', '#f9baae', '#ff8152', '#ffd47c'];
// Both displays share one atlas. Its lettering and fine graduations are
// rasterised only the first time the driver's seat is used. Each frame
// animates needles, status lights, gear and telemetry via uniforms.
function atlas(l: Layout) {
  if (typeof document === 'undefined') return;
  const sheet = document.createElement('canvas');
  sheet.width = 1536;
  sheet.height = 424;
  const c = sheet.getContext('2d', { alpha: false });
  if (!c) return;
  const ink = '#eef4f7',
    grey = '#98adbf',
    ice = accents[l.id],
    alarm = '#ff493b';
  const text = (
    x: number,
    y: number,
    msg: string,
    size = 18,
    tone = ink,
    weight = 600,
    align: CanvasTextAlign = 'center',
  ) => {
    c.fillStyle = tone;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.font = weight + ' ' + size + 'px Arial, sans-serif';
    c.fillText(msg, x, y);
  };
  const line = (x: number, y: number, X: number, Y: number, width: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  };
  const fill = (x: number, y: number, w: number, h: number, tone: string) => {
    c.fillStyle = tone;
    c.fillRect(x, y, w, h);
  };
  const grad = c.createLinearGradient(0, 0, 0, 424);
  grad.addColorStop(0, '#1b2c40');
  grad.addColorStop(0.24, '#0e1821');
  grad.addColorStop(0.83, '#05080c');
  grad.addColorStop(1, '#111f2c');
  c.fillStyle = grad;
  c.fillRect(0, 0, 1536, 424);
  c.save();
  c.scale(1, 424 / 296);
  for (const x of [154, 614]) {
    const tach = x < 200,
      y = 148,
      limit = tach ? 8 : 12;
    const arc = (r: number, w: number, a: number, b: number, col: string) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(x, y, r, PI * (0.75 + 1.5 * a), PI * (0.75 + 1.5 * b));
      c.stroke();
    };
    const gradient = c.createRadialGradient(x + 24, y + 18, 5, x, y, 145);
    gradient.addColorStop(0, '#0f1216');
    gradient.addColorStop(0.6, '#090d13');
    gradient.addColorStop(0.9, '#233342');
    gradient.addColorStop(1, '#05090e');
    c.fillStyle = gradient;
    c.beginPath();
    c.arc(x, y, 143, 0, Math.PI * 2);
    c.fill();
    if (!l.coupe) {
      arc(142, 3, 0, 1.333, '#647586');
      arc(137, 2, 0, 1.333, '#cad7e0');
    }
    arc(129, l.id === 4 ? 8 : 4, 0, 1, ice);
    if (tach) arc(129, 9, 0.75, 1, alarm);
    for (let i = 0; i <= limit * 5; i++) {
      const a = PI * (0.75 + (1.5 * i) / (limit * 5)),
        dx = cos(a),
        dy = sin(a),
        large = i % 5 === 0,
        offset = large ? 104 : 116;
      const tone = tach && i >= 30 ? alarm : ink;
      line(x + dx * offset, y + dy * offset, x + dx * 128, y + dy * 128, large ? 4 : 1.75, tone);
      if (large) text(x + dx * 84, y + dy * 84, '' + (i / 5) * (tach ? 1 : 20), tach ? 26 : 19, tone);
    }
    text(x, 191, tach ? '×1000' : 'km/h', 18, grey);
    text(x, 257, tach ? 'RPM' : 'ABS', 20, ice);
  }
  text(384, 38, models[l.id].toUpperCase(), 24);
  line(312, 63, 456, 63, 3, ice);
  text(384, 172, 'km/h', 21, grey, 400);
  text(325, 224, 'R', 27, grey);
  text(365, 224, 'N', 27, grey);
  text(405, 224, 'D', 27, grey);
  c.restore();
  c.translate(768, 0);
  fill(0, 0, 768, 424, '#070e16');
  const mist = c.createLinearGradient(0, 0, 600, 0);
  mist.addColorStop(0, '#192835');
  mist.addColorStop(1, '#0c141c');
  c.fillStyle = mist;
  c.fillRect(12, 86, 744, 244);
  text(34, 42, models[l.id].toUpperCase(), 34, ink, 700, 'left');
  text(726, 42, 'RS   /   DINÁMICA', 23, ice, 600, 'right');
  line(34, 85, 734, 85, 2, '#263540');
  // Draw the actual longitudinal profile of this chassis; the same belt,
  // wheelbase and greenhouse stations are used by the exterior surfaces.
  c.save();
  c.translate(470, 251);
  c.scale(104, -104);
  c.fillStyle = '#28394a';
  c.strokeStyle = ice;
  c.lineWidth = 0.024;
  c.beginPath();
  c.moveTo(-l.L, l.bottom);
  c.lineTo(-l.L, l.beltline(-l.L));
  for (let k = 0; k <= 70; k++) {
    const z = l.L * (k / 35 - 1);
    c.lineTo(z, l.top(z, 0)[1]);
  }
  c.lineTo(l.L, l.bottom);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(l.A, l.top(l.A, 0)[1]);
  c.quadraticCurveTo(l.C - 0.11, l.H, l.C + 0.06, l.H);
  c.quadraticCurveTo(l.D - 0.14, l.H + 0.07, l.D + 0.036, l.H - 0.05);
  c.quadraticCurveTo(l.D + 0.34, l.H - 0.208, l.B, l.top(l.B, 0)[1]);
  c.fillStyle = '#0e1c29';
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-0.31, l.belt);
  c.lineTo(-0.407, l.H);
  c.stroke();
  for (const x of [l.F, l.J]) {
    c.beginPath();
    c.arc(x, l.R, l.R + 0.042, 0, 2 * PI);
    c.fillStyle = '#05090d';
    c.fill();
    c.strokeStyle = '#547287';
    c.stroke();
    c.beginPath();
    c.arc(x, l.R, l.R * 0.73, 0, 2 * PI);
    c.strokeStyle = '#becbd4';
    c.stroke();
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 0.4;
      c.beginPath();
      c.moveTo(x, l.R);
      c.lineTo(x + cos(a) * l.R * 0.65, l.R + sin(a) * l.R * 0.65);
      c.stroke();
    }
  }
  c.restore();
  text(37, 131, 'MOTOR', 23, grey, 600, 'left');
  text(37, 232, 'CHASIS', 23, grey, 600, 'left');
  line(256, 279, 716, 279, 2, '#354554');
  text(258, 304, 'EJE TRASERO', 16, grey, 600, 'left');
  text(721, 304, 'EJE DELANTERO', 16, grey, 600, 'right');
  text(36, 373, 'RPM', 24, grey, 600, 'left');
  for (let i = 0; i < 35; i++) fill(126 + 17 * i, 351, 13, 39, '#1d303e');
  const map = new T.CanvasTexture(sheet);
  map.name = 'Instrumentos · ' + models[l.id];
  map.flipY = false;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

const shader =
  digitGLSL +
  `
varying vec2 tile;
uniform sampler2D face;
uniform vec3 tint;
uniform vec4 engine;
uniform vec2 lights;
uniform vec4 hubLoad;
void main(){
 vec3 col=texture2D(face,tile).rgb;
 float speed=min(240.,abs(engine.x)*3.6),rpm=engine.y,wear=engine.z,ratio=engine.w;
 if(tile.x<.5){
  vec2 p=tile*vec2(1536.,296.);
  float aa=clamp(max(fwidth(p.x),fwidth(p.y))*.56,.9,5.);
  bool tach=p.x<300.;
  vec2 rel=p-vec2(tach?154.:614.,148.);
  float theta=2.35619+4.71239*(tach?rpm/8000.:speed/240.);
  vec2 dir=vec2(cos(theta),sin(theta));
  vec2 local=vec2(dot(dir,rel),dot(vec2(-dir.y,dir.x),rel));
  col=mix(col,vec3(2.42,.09,.028),dialBar(local-vec2(51.,0.),vec2(68.,5.-local.x*.021),aa));
  col=mix(col,vec3(.39,.46,.54),1.-smoothstep(8.-aa,8.+aa,length(rel)));
  vec2 pos=p-vec2(384.,113.);
  float count=speed>=99.5?3.:speed>=9.5?2.:1.;
  float cell=clamp(floor(pos.x/47.+count*.5),0.,count-1.);
  pos.x-=(cell+.5-count*.5)*47.;
  float unit=count-cell>2.5?100.:count-cell>1.5?10.:1.;
  float digit=mod(floor(floor(speed+.5)/unit),10.);
  col=mix(col,vec3(1.38,1.51,1.62),digits(pos*.83,digit,aa));
  if(ratio>0.)col+=tint*digits((p-vec2(445.,224.))*1.81,ratio,aa*1.8);
  col+=tint*dialBar(p-vec2(365.+sign(ratio)*40.,246.),vec2(13.,3.),aa);
  col+=vec3(.03,1.23,.41)*lights.x*(1.-smoothstep(9.-aa,9.+aa,length(p-vec2(282.,46.))));
  col+=vec3(1.45,.08,.008)*lights.y*(1.-smoothstep(4.-aa,4.+aa,abs(length(p-vec2(486.,46.))-9.)));
 }else{
  vec2 p=(tile-vec2(.5,0.))*vec2(1536.,424.);
  float aa=clamp(max(fwidth(p.x),fwidth(p.y))*.55,.9,6.);
  // Match each axle to actual wheel travel. Amber at the bump stop.
  for(int wheel=0;wheel<4;wheel++){
   float travel=hubLoad[wheel];
   float axle=wheel<2?407.:536.;
   float x=axle+float(wheel-2*(wheel/2))*24.;
   float lamp=dialBar(p-vec2(x,304.),vec2(8.,14.),aa);
   col=mix(col,vec3(.048,.092,.13),lamp);
   float extent=clamp(7.+travel*73.,1.,14.);
   col=mix(col,travel>.076?vec3(2.,.48,.027):tint,dialBar(p-vec2(x,318.-extent),vec2(8.,extent),aa));
  }
  float meter=clamp(floor((p.x-126.)/17.),0.,34.);
  float bar=dialBar(p-vec2(132.5+17.*meter,370.),vec2(6.5,19.),aa);
  col=mix(col,meter>29.?vec3(2.1,.04,.025):tint,bar*clamp(rpm/200.-meter,0.,1.));
  for(int j=0;j<2;j++){
   float w=j==0?float(rpm>0.):1.-wear;
   float x=81.*w;
   float h=175.+float(j)*100.;
   col=mix(col,vec3(.08,.14,.192),dialBar(p-vec2(118.,h),vec2(81.,9.),aa));
   if(x>0.)col=mix(col,w<.33?vec3(1.37,.17,.052):tint,dialBar(p-vec2(37.+x,h),vec2(x,9.),aa));
  }
 }
 gl_FragColor=vec4(col*(.97-.18*lights.x),1.);
 #include <colorspace_fragment>
}
`;

export type Display = { x: number; y: number; z: number; w: number; h: number; tilt: number; yaw: number };
export function cluster(l: Layout, displays: Display[]) {
  const texture = atlas(l);
  const g = new T.BufferGeometry();
  const pos = [],
    uv = [],
    indices = [];
  for (const [i, d] of displays.entries()) {
    const { w, h, x, y, z, yaw, tilt } = d;
    for (let j = 0; j < 4; j++) {
      const u = j % 2,
        v = j >> 1,
        dx = (0.5 - u) * w,
        dy = (0.5 - v) * h;
      pos.push(
        x + dx * cos(yaw),
        y + cos(tilt) * dy + dx * sin(tilt) * sin(yaw),
        z - dx * sin(yaw) * cos(tilt) + dy * sin(tilt),
      );
      uv.push((i + 0.002 + 0.996 * u) * 0.5, 0.003 + 0.994 * v);
    }
    const a = i * 4;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  const hubLoad = new T.Vector4(0,0,0,0);
  const engine = new T.Vector4(),
    lights = new T.Vector2();
  const mat = new T.ShaderMaterial({
    uniforms: {
      face: { value: texture },
      engine: { value: engine },
      lights: { value: lights },
      hubLoad: { value: hubLoad },
      tint: { value: new T.Color(accents[l.id]) },
    },
    vertexShader:
      'varying vec2 tile;void main(){tile=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: shader,
    side: T.DoubleSide,
  });
  const root = new T.Mesh(g, mat);
  root.name = 'Cuadro digital';
  return {
    root,
    update(speed: number, rpm: number, light: number, damage: number, suspension?: readonly number[]) {
      hubLoad.set(suspension?.[0]??0,suspension?.[1]??0,suspension?.[2]??0,suspension?.[3]??0);
      const v = Math.abs(speed);
      engine.set(
        speed,
        rpm,
        damage,
        !rpm || v < 0.1 ? 0 : speed < -0.1 ? -1 : v < 7 ? 1 : v < 13 ? 2 : v < 20 ? 3 : v < 28 ? 4 : 5,
      );
      lights.set(light & 1, light & 10 ? 1 : 0);
    },
    dispose() {
      texture?.dispose();
      mat.dispose();
      g.dispose();
    },
  };
}
