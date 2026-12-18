import { type Group, type CanvasTexture, TorusGeometry } from 'three';
import { type Coachwork, type XYZ, mix, PI, TAU, cosine, sine, points, smooth } from './vehicles-kit';
import { type CoachPaint, bevel, disc, face, print } from './vehicles-trim';
import { SIDES } from './vehicles-body';
import { gearConsole } from './vehicles-selector';
import { ovalScript } from './vehicles-markings';
import { navigatorPanel } from './vehicles-navigation';

function needle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, golf: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = golf ? '#f34346' : '#d7f0ff';
  ctx.shadowColor = golf ? '#ff1624' : '#48afff';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(-0.125 * r, 4);
  ctx.lineTo(r * 0.92, 1.3);
  ctx.lineTo(r * 0.92, -1.3);
  ctx.lineTo(-0.125 * r, -4);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#88969f';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.093, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#15191f';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.067, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function scale(ctx: CanvasRenderingContext2D, x: number, label: string, n: number, step: number, golf: boolean) {
  const y = 162,
    r = 122;
  ctx.save();
  ctx.translate(x, y);
  const gr = ctx.createRadialGradient(0, 0, 9, 0, 0, r);
  gr.addColorStop(0, golf ? '#191c21' : '#092041');
  gr.addColorStop(0.83, golf ? '#090a0d' : '#08132f');
  gr.addColorStop(1, golf ? '#23292b' : '#1a4c73');
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.strokeStyle = golf ? '#464d59' : '#5295cb';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '600 17px Arial';
  ctx.fillStyle = '#c2daf0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 54);
  for (let i = 0; i <= n * 5; i++) {
    const a = PI * (0.751 + (1.498 * i) / (n * 5));
    const accent = i / (n * 5) > 0.795 && n < 10;
    const c = accent ? '#e34235' : '#f3f5f5';
    const major = i % 5 === 0;
    ctx.strokeStyle = c;
    ctx.lineWidth = major ? 3.5 : 1.75;
    const dx = cosine(a),
      dy = sine(a);
    const inner = r - (major ? 18 : 8);
    ctx.beginPath();
    ctx.moveTo(dx * inner, dy * inner);
    ctx.lineTo(dx * (r - 2), dy * (r - 2));
    ctx.stroke();
    if (major) {
      ctx.font = n < 10 ? '600 27px Arial' : '600 20px Arial';
      ctx.fillStyle = c;
      ctx.fillText(String((i / 5) * step), dx * (r - 35), dy * (r - 35));
    }
  }
  ctx.restore();
}

function instruments(c: Coachwork, f: CoachPaint, world: Group, golf: boolean, y: number) {
  const picture = print(c, 'instrument-cluster', 800, 324, (ctx) => {
    ctx.fillStyle = '#060b0f';
    ctx.fillRect(0, 0, 800, 324);
    scale(ctx, 159, '×1000', 8, 1, golf);
    scale(ctx, 641, 'km/h', 12, 20, golf);
    ctx.strokeStyle = golf ? '#808ba3' : '#4182ae';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(298, 104);
    ctx.lineTo(502, 104);
    ctx.moveTo(298, 250);
    ctx.lineTo(502, 250);
    ctx.stroke();
    ctx.fillStyle = '#e3f0ff';
    ctx.font = '500 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('22°', 311, 95);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#abbfce';
    ctx.fillText('km/h', 400, 196);
  });
  const point: XYZ = [0.452, y - 0.005, -0.469];
  bevel(c, f.black, [0.098, 0.192, 0.46], [point[0] + 0.056, point[1], point[2]], 0.036);
  bevel(c, f.gloss, [0.036, 0.169, 0.429], [point[0] + 0.016, point[1], point[2]], 0.014);
  face(c, picture, [point[0] - 0.004, point[1], point[2]], 0.407, 0.161);
  for (const d of SIDES) {
    if (golf)
      c.mesh(
        f.satin,
        new TorusGeometry(0.064, 0.00295, 6, 40),
        [0.446, y - 0.005, -0.469 + d * 0.122],
        [0, PI / 2, 0],
      );
    const stick: XYZ = [0.406, y - 0.027, -0.47 + d * 0.218];
    const path: XYZ[] = [
      [0.412, y - 0.053, -0.472 + d * 0.035],
      [0.393, y - 0.052, -0.472 + d * 0.092],
      [0.389, y - 0.032, -0.472 + d * 0.147],
      stick,
    ];
    c.line(f.black, path, 0.0125, 10);
    bevel(c, f.black, [0.039, 0.038, 0.077], stick, 0.01, [0, 0, 0]);
    for (const i of [1, 2])
      bevel(c, f.satin, [0.041, 0.039, 0.003], [stick[0], stick[1], stick[2] + d * (0.008 + i * 0.011)], 0.001);
    for (let i = 0; i < 3; i++)
      bevel(
        c,
        f.whiteInk,
        [0.001, 0.0017, 0.011],
        [stick[0] - 0.02, stick[1] + (i - 1) * 0.005, stick[2] - d * 0.009],
        0.0004,
      );
  }
  // Update only when a visible number, needle, gear or indicator changes.
  // Never allocate a texture per frame.
  const texture = picture.map as CanvasTexture;
  const canvas = texture.image as HTMLCanvasElement;
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  // Keep the dial background GPU-side. A readback of all its pixels here
  // would synchronise the renderer just as the iris is opening.
  const background = document.createElement('canvas');
  background.width = 800;
  background.height = 324;
  background.getContext('2d')?.drawImage(canvas, 0, 0);
  let last = '';
  return (gear: string, speed: number, arrival: number) => {
    const blink = world.userData.blinking;
    const beam = !golf && world.userData.gear !== 'D' && c.studio.action('autos-rs-montijo') > 0.45;
    // Test the gauge motors during the opening shutter on a stationary
    // vehicle. Actual speed and warnings remain visible throughout.
    const sweep = gear === 'N' && arrival < 1.17 ? Math.round(36 * Math.sin((PI * arrival) / 1.17) ** 2) / 36 : 0;
    const key = [speed, blink, gear, beam, sweep].join(':');
    if (key === last) return;
    last = key;
    ctx.drawImage(background, 0, 0);
    ctx.fillStyle = '#f9fbff';
    ctx.font = 'bold 78px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(speed)), 400, 167);
    ctx.font = 'bold 34px Arial';
    ctx.fillText(gear, 466, 98);
    if (blink) {
      ctx.fillStyle = '#2ef691';
      ctx.beginPath();
      ctx.moveTo(412, 76);
      ctx.lineTo(431, 76);
      ctx.lineTo(431, 64);
      ctx.lineTo(451, 83);
      ctx.lineTo(431, 101);
      ctx.lineTo(431, 90);
      ctx.lineTo(412, 90);
      ctx.fill();
    }
    if (beam) {
      ctx.strokeStyle = '#4bb2ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(412, 84, 18, -PI / 2, PI / 2);
      ctx.closePath();
      ctx.stroke();
      for (const row of [72, 81, 90, 99]) {
        ctx.beginPath();
        ctx.moveTo(386, row);
        ctx.lineTo(405, row);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#94c2ff';
    ctx.font = '500 22px Arial';
    ctx.fillText(golf ? 'ÁGORA' : 'AUTOS RS', 400, 281);
    const rpm = Math.max(
      0.86,
      (gear === '1' || gear === 'R' ? 0.158 : gear === '2' ? 0.091 : 0.064) * speed + 0.5,
    );
    needle(ctx, 159, 162, 122, PI * (0.751 + 1.498 * mix(rpm / 8, 1, sweep)), golf);
    needle(ctx, 641, 162, 122, PI * (0.751 + 1.498 * mix(speed / 240, 1, sweep)), golf);
    texture.needsUpdate = true;
  };
}
function centralDisplay(c: Coachwork, f: CoachPaint, golf: boolean, y: number) {
  const home = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    const tint = ctx.createLinearGradient(0, 0, 622, 316);
    tint.addColorStop(0, golf ? '#182028' : '#091831');
    tint.addColorStop(1, golf ? '#07161a' : '#051129');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 640, 364);
    ctx.textAlign = 'left';
    ctx.font = '500 23px Arial';
    ctx.fillStyle = '#cee7fc';
    ctx.fillText(golf ? 'ÁGORA   /   CLASE PRÁCTICA' : 'AUTOS RS   /   MONTIJO', 26, 44);
    ctx.strokeStyle = '#304456';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 62);
    ctx.lineTo(620, 62);
    ctx.stroke();
    if (golf) {
      ctx.fillStyle = '#789390';
      ctx.fillRect(26, 79, 353, 255);
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 4; j++) {
          ctx.fillStyle = ['#50615f', '#52635a', '#6a736e'][(i * 3 + j) % 3];
          ctx.fillRect(32 + 69 * i, 85 + j * 64, 56, 46);
        }
      }
      ctx.strokeStyle = '#02262f';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(157, 305);
      ctx.lineTo(157, 140);
      ctx.lineTo(296, 140);
      ctx.stroke();
      ctx.strokeStyle = '#54c9ff';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.fillStyle = '#dd2d42';
      ctx.beginPath();
      ctx.arc(296, 140, 11, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.moveTo(157, 264);
      ctx.lineTo(173, 303);
      ctx.lineTo(157, 294);
      ctx.lineTo(141, 303);
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(459, 171);
      ctx.lineTo(459, 123);
      ctx.quadraticCurveTo(459, 111, 471, 111);
      ctx.lineTo(511, 111);
      ctx.moveTo(497, 95);
      ctx.lineTo(516, 111);
      ctx.lineTo(497, 127);
      ctx.stroke();
      ctx.fillStyle = '#5fccf6';
      ctx.font = '500 27px Arial';
      ctx.fillText('Maniobra', 413, 226);
      ctx.fillStyle = 'white';
      ctx.font = '600 33px Arial';
      ctx.fillText('Giro a la', 413, 271);
      ctx.fillText('derecha', 413, 311);
    } else {
      const bloom = ctx.createRadialGradient(320, 206, 5, 320, 206, 240);
      bloom.addColorStop(0, '#2d63a6');
      bloom.addColorStop(1, '#051129');
      ctx.fillStyle = bloom;
      ctx.fillRect(25, 70, 590, 251);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#efefef';
      ctx.beginPath();
      ctx.ellipse(316, 185, 146, 58, 0, 0, TAU);
      ctx.stroke();
      ovalScript(ctx, 316, 185, 253);
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      ctx.font = '500 27px Arial';
      ctx.fillText('K   U   G   A', 316, 302);
    }
    ctx.fillStyle = golf ? '#e0433e' : '#167dd7';
    ctx.fillRect(26, 346, 586, 3);
    ctx.fillStyle = golf ? '#243844' : '#183866';
    ctx.beginPath();
    ctx.roundRect(484, 10, 132, 44, 9);
    ctx.fill();
    ctx.strokeStyle = '#8cd8ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#d5efff';
    ctx.font = 'bold 27px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('MAPA', 498, 42);
    ctx.beginPath();
    ctx.moveTo(583, 31);
    ctx.lineTo(606, 20);
    ctx.lineTo(596, 44);
    ctx.lineTo(593, 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  const radio = print(c, 'stereo', 640, 364, home);
  const a = golf ? 0.458 : 0.474,
    b = y + (golf ? -0.066 : 0.111);
  const w = golf ? 0.259 : 0.307,
    h = golf ? 0.157 : 0.174;
  const tilt = golf ? -0.28 : -0.179;
  bevel(c, f.black, [0.07, h + 0.022, w + 0.041], [a + 0.04, b, 0], 0.014, [0, 0, tilt]);
  bevel(c, f.gloss, [0.016, h + 0.015, w + 0.029], [a, b, 0], 0.007, [0, 0, tilt]);
  face(c, radio, [a - 0.01, b, 0], w, h, -tilt);
  const rowY = golf ? y + 0.067 : y - 0.073;
  const rowX = golf ? 0.494 : 0.446;
  const width = golf ? 0.171 : 0.139;
  const shelf = (u: number, v: number): XYZ => {
    const z = (u - 0.5) * (golf ? 0.445 : mix(0.321, 0.499, v));
    return [
      golf ? 0.484 - 0.019 * v : 0.442 + 0.034 * v + 0.113 * z * z,
      rowY + (golf ? -0.044 : -0.051) + v * (golf ? 0.085 : 0.158),
      z,
    ];
  };
  c.patch(f.gloss, 14, 7, shelf);
  c.line(
    f.satin,
    points(18, (u) => shelf(u, 0)),
    0.005,
    18,
  );
  if (!golf) {
    // Raised audio fascia and volume/tuning controls above the vent blades.
    bevel(c, f.black, [0.065, 0.047, 0.355], [0.46, y - 0.005, 0], 0.014);
    for (const d of SIDES) {
      const z = d * 0.126;
      disc(c, f.satin, [0.415, y - 0.004, z], 0.021, 0.025);
      disc(c, f.black, [0.402, y - 0.004, z], 0.016, 0.005);
      c.line(
        f.blueInk,
        points(24, (u) => [0.399, y - 0.004 + 0.016 * sine(TAU * u), z + 0.016 * cosine(TAU * u)]).slice(0, -1),
        0.0014,
        24,
        true,
      );
      for (let i = 0; i < 2; i++) {
        const key = d * (0.024 + i * 0.046);
        bevel(c, f.black, [0.02, 0.024, 0.044], [0.426, y - 0.006, key], 0.004);
        bevel(c, f.whiteInk, [0.001, 0.002, 0.013], [0.415, y - 0.006, key], 0.0004);
      }
    }
  }
  for (const d of SIDES) {
    c.line(
      f.satin,
      points(8, (u) => shelf(d > 0 ? 1 : 0, u)),
      0.005,
      8,
    );
    const z = d * (width * 0.5 + 0.03);
    bevel(c, f.gloss, [0.045, 0.067, width + 0.01], [rowX, rowY, z], 0.007);
    for (let i = 0; i < 4; i++) {
      bevel(c, f.black, [0.018, 0.006, width], [rowX - 0.019, rowY - 0.024 + 0.016 * i, z], 0.002);
      bevel(c, f.satin, [0.002, 0.002, width], [rowX - 0.028, rowY - 0.022 + 0.016 * i, z], 0.0006);
    }
    bevel(c, f.satin, [0.009, 0.013, 0.046], [rowX - 0.03, rowY + 0.001, z], 0.002);
  }
  bevel(c, f.black, [0.049, 0.058, 0.048], [rowX - 0.004, rowY, 0], 0.003);
  const triangle: XYZ[] = [
    [rowX - 0.029, rowY + 0.014, 0],
    [rowX - 0.029, rowY - 0.011, 0.016],
    [rowX - 0.029, rowY - 0.011, -0.016],
  ];
  c.line(f.redInk, triangle, 0.002, 3, true);
  const bottom = y - (golf ? 0.196 : 0.195);
  bevel(c, f.black, [0.094, 0.109, 0.389], [0.481, bottom, 0], 0.031);
  bevel(c, f.gloss, [0.036, 0.082, 0.361], [0.446, bottom, 0], 0.014);
  bevel(c, f.gloss, [0.118, 0.086, 0.319], [0.485, bottom - 0.084, 0], 0.024);
  bevel(c, f.black, [0.019, 0.063, 0.272], [0.42, bottom - 0.078, 0], 0.008);
  for (const z of [-0.046, 0.046]) {
    bevel(c, f.satin, [0.01, 0.016, 0.026], [0.407, bottom - 0.068, z], 0.004);
    bevel(c, f.black, [0.011, 0.011, 0.021], [0.406, bottom - 0.068, z], 0.002);
    bevel(c, f.blueInk, [0.002, 0.002, 0.014], [0.4, bottom - 0.066, z], 0.0004);
  }
  const heat = print(c, 'climate', 378, 102, (ctx) => {
    ctx.fillStyle = '#11161b';
    ctx.fillRect(0, 0, 378, 102);
    ctx.font = '600 35px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = golf ? '#dededc' : '#8fc9fa';
    ctx.fillText('20.5°', 60, 47);
    ctx.fillText('AUTO', 190, 47);
    ctx.fillText('21.0°', 318, 47);
    ctx.fillStyle = '#555e68';
    ctx.fillRect(12, 58, 354, 2);
  });
  face(c, heat, [0.426, bottom + 0.01, 0], 0.211, 0.052);
  for (const d of SIDES) {
    const z = d * 0.142;
    disc(c, f.satin, [0.42, bottom, z], 0.033, 0.036);
    disc(c, f.black, [0.4, bottom, z], 0.027);
    for (const k of SIDES)
      c.line(
        k > 0 ? f.redInk : f.blueInk,
        points(16, (u) => [0.393, bottom + 0.023 * sine(PI * (u - 0.5)), z + k * 0.023 * cosine(PI * (u - 0.5))]),
        0.0015,
        16,
      );
    bevel(c, f.whiteInk, [0.003, 0.009, 0.002], [0.392, bottom + 0.019, z], 0.0004);
    for (let i = 0; i < 3; i++) {
      bevel(c, f.satin, [0.012, 0.018, 0.028], [0.422, bottom - 0.018, d * (0.018 + i * 0.034)], 0.003);
      bevel(c, f.whiteInk, [0.002, 0.002, 0.013], [0.415, bottom - 0.018, d * (0.018 + i * 0.034)], 0.0005);
    }
  }
  return { radio, home };
}

export function driverDash(c: Coachwork, f: CoachPaint, world: Group, golf: boolean, parent: Group) {
  const y = golf ? 0.966 : 1.034;
  const hood = (z: number) => 0.083 * (1 - smooth((Math.abs(z + 0.469) - 0.146) / 0.168));
  const structure = (u: number, v: number, raise = 0): XYZ => {
    const z = (u - 0.5) * 1.78;
    return [
      0.384 + 0.168 * v + 0.107 * z * z + 0.022 * sine(v * PI * 2) - raise,
      y - 0.392 + 0.431 * v + (0.104 * smooth((v - 0.597) / 0.403) * hood(z)) / 0.108,
      z,
    ];
  };
  c.patch(f.leather, 52, 10, (u, v) => structure(u, v));
  c.patch(f.leather, 52, 10, (u, v) => {
    const start = structure(u, 1);
    const endY = golf ? 1.088 : 1.132;
    return [mix(start[0], 1.29, v), mix(start[1], endY, smooth(v)), start[2] * (1 - 0.021 * v)];
  });
  const brow = (u: number, v: number): XYZ => {
    const z = -0.469 + 0.56 * (u - 0.5);
    const arch = 0.123 - 0.014 * (u * 2 - 1) ** 2 - 0.053 * smooth((Math.abs(u - 0.5) - 0.38) / 0.117);
    return [0.384 + 0.218 * v + 0.022 * (u * 2 - 1) ** 2, y + arch + 0.014 * sine(v * PI), z];
  };
  c.patch(f.leather, 36, 12, (u, v) => brow(u, v));
  c.line(
    f.black,
    points(36, (u) => brow(u, 0)),
    0.0067,
    36,
  );
  c.line(
    f.satin,
    points(36, (u) => {
      const p = brow(u, 0);
      p[1] -= 0.009;
      return p;
    }),
    0.0028,
    36,
  );
  for (const d of SIDES) {
    c.patch(f.black, 7, 5, (u, v) => {
      const p = brow(d > 0 ? 1 : 0, u);
      return [p[0], p[1] - 0.186 * v, p[2] + d * 0.027 * v];
    });
    const z = d * (d > 0 ? 0.728 : 0.753);
    const wide = d > 0 ? 0.168 : 0.115;
    bevel(c, f.black, [0.146, 0.115, wide + 0.028], [0.561, y - 0.039, z], 0.031);
    bevel(c, f.satin, [0.052, 0.092, wide], [0.502, y - 0.034, z], 0.016);
    bevel(c, f.black, [0.028, 0.084, wide - 0.008], [0.486, y - 0.034, z], 0.013);
    for (let i = 0; i < 4; i++) {
      bevel(
        c,
        f.trim,
        [0.016, 0.004, wide - 0.015],
        [0.47, y - 0.058 + 0.016 * i, z],
        0.001,
        [0, 0, 0.033],
        '#23242b',
      );
      bevel(c, f.satin, [0.003, 0.002, wide - 0.018], [0.462, y - 0.057 + 0.016 * i, z], 0.001);
    }
    bevel(c, f.satin, [0.013, 0.009, 0.041], [0.461, y - 0.032, z], 0.0025);
    if (d === 1) {
      // A sculpted passenger fascia bridges the centre stack and the vent.
      const band = (u: number, v: number, raise = 0): XYZ => {
        const z = 0.179 + 0.503 * u;
        const waist = golf ? -0.039 : -0.071 + 0.049 * smooth(u * 2);
        return [0.461 + 0.019 * u + 0.029 * z * z + 0.017 * v - raise, y + waist - 0.027 + 0.047 * v, z];
      };
      c.patch(f.nickel, 24, 7, (u, v) => band(u, v));
      const lip = (u: number, v: number): XYZ => {
        const p = band(u, 1);
        return [mix(p[0], 0.603, v), p[1] + 0.017 * v, p[2]];
      };
      c.patch(f.gloss, 18, 4, lip);
      c.line(
        f.gloss,
        points(22, (u) => band(u, 0)),
        0.011,
        22,
      );
      c.line(
        f.satin,
        points(22, (u) => band(u, 0.89, 0.003)),
        0.004,
        22,
      );
      c.line(
        golf ? f.whiteInk : f.blueInk,
        points(23, (u) => band(u, 0.015, 0.012)),
        0.001,
        23,
      );
      const box = (u: number, v: number): XYZ => {
        const z = 0.192 + 0.546 * u;
        return [0.427 + 0.039 * v + 0.061 * z * z, y - 0.318 + 0.182 * v + 0.019 * u, z];
      };
      c.patch(f.leather, 17, 7, box);
      c.line(
        f.black,
        points(23, (u) => box(u, 1)),
        0.005,
        23,
      );
      for (const edge of [0, 1])
        c.line(
          f.black,
          points(9, (u) => box(edge, u)),
          0.004,
          9,
        );
      bevel(c, f.black, [0.047, 0.042, 0.165], [0.462, y - 0.162, 0.469], 0.012);
      bevel(c, f.satin, [0.014, 0.016, 0.141], [0.439, y - 0.151, 0.469], 0.006);
    }
    for (let i = 0; i < 3; i++) {
      c.line(
        f.black,
        points(12, (u) => [
          1.034 + 0.017 * i + 0.014 * sine(PI * u),
          golf ? 1.102 : 1.146,
          d * (0.152 + 0.528 * u),
        ]),
        0.003,
        12,
      );
    }
  }
  bevel(c, f.black, [0.149, 0.249, 0.45], [0.549, y - 0.118, 0], 0.035);
  bevel(c, f.black, [0.107, 0.194, 0.283], [0.555, y + 0.011, -0.467], 0.027);
  bevel(c, f.black, [0.232, 0.091, 0.119], [0.425, y - 0.103, -0.47], 0.026, [0, 0, -0.231]);
  bevel(c, f.black, [0.094, 0.083, 0.167], [0.472, y - 0.157, -0.737], 0.023);
  disc(c, f.satin, [0.427, y - 0.157, -0.731], 0.031, 0.034);
  disc(c, f.black, [0.407, y - 0.157, -0.731], 0.027);
  bevel(c, f.blueInk, [0.001, 0.008, 0.003], [0.398, y - 0.138, -0.731], 0.0004);
  for (let i = 0; i < 3; i++)
    bevel(c, f.whiteInk, [0.001, 0.002, 0.006], [0.424, y - 0.146 + 0.012 * i, -0.782], 0.0004);
  const lever = gearConsole(c, f, golf, parent);
  const { radio, home } = centralDisplay(c, f, golf, y);
  const navigation = navigatorPanel(c.studio, world, radio.map as CanvasTexture, golf, home);
  const cluster = instruments(c, f, world, golf, y);
  let start = 0,
    last = 0;
  const tick = (t: number) => {
    const speed = Math.round((world.userData.speed ?? 0) * 4) / 4;
    const gear = lever(world.userData.gear ?? 'P', speed, Math.max(0, Math.min(0.1, t - last)));
    navigation?.tick();
    cluster?.(gear, speed, Math.max(0, t - start));
    last = t;
  };
  return {
    radio,
    start: (t: number) => {
      start = t;
      last = t - 0.1;
      tick(t);
    },
    tick,
    toggle: () => navigation?.toggle(),
  };
}
