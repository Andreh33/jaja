import {
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Material,
  type MeshPhysicalMaterial,
} from 'three';
import { type Coachwork, type XYZ, mix, TAU, cosine, sine, points } from './vehicles-kit';
import { type Measures, type Finishes, carbon, ends, nickel, piano, SIDES, silver } from './vehicles-body';

function transfer(
  c: Coachwork,
  key: string,
  draw: (ctx: CanvasRenderingContext2D) => void,
  w: number,
  h: number,
  lit = false,
) {
  return c.studio.material('vehicle/mark/' + key, () => {
    const map = c.studio.texture('veh/' + key, w, h, draw);
    if (key === 'learner' || key === 'kuga-card')
      return new MeshBasicMaterial({ map, alphaTest: 0.25, side: DoubleSide, toneMapped: false });
    return new MeshStandardMaterial({
      map,
      side: DoubleSide,
      roughness: 0.36,
      metalness: 0.1,
      alphaTest: 0.39,
      emissive: lit ? '#ffffff' : '#000000',
      emissiveMap: lit ? map : null,
      emissiveIntensity: 0.23,
    });
  });
}
function decals(c: Coachwork, m: Measures, roof = false) {
  return c.studio.material('vehicle/livery/' + m.golf + (roof ? '/roof' : ''), () => {
    const map = c.studio.photo(
      m.golf ? '/district/brands/autoescuela-agora.webp' : '/district/brands/autos-rs-montijo.webp',
    );
    if (roof) return new MeshBasicMaterial({ map, alphaTest: 0.193, side: DoubleSide, toneMapped: false });
    return new MeshStandardMaterial({
      map,
      alphaTest: 0.261,
      roughness: 0.653,
      metalness: 0.031,
      envMapIntensity: 0.22,
      side: DoubleSide,
      emissiveMap: map,
      emissive: '#ffffff',
      emissiveIntensity: 0.124,
    });
  });
}

// Licence plates carry the shop branding instead of a private vehicle number.
export function plates(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { golf, face } = m;
  const plaque = transfer(
    c,
    'plate/' + golf,
    (ctx) => {
      ctx.fillStyle = '#eeeef2';
      ctx.fillRect(0, 0, 640, 136);
      ctx.strokeStyle = '#11151c';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(3.5, 3.5, 633, 129, 12);
      ctx.stroke();
      ctx.fillStyle = '#084296';
      ctx.fillRect(8, 7, 67, 122);
      ctx.fillStyle = '#ffd867';
      for (let i = 0; i < 12; i++) {
        const a = (TAU * i) / 12;
        ctx.beginPath();
        ctx.arc(41 + 22 * cosine(a), 40 + 22 * sine(a), 2.6, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 43px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('E', 41, 114);
      if (golf) {
        ctx.fillStyle = '#18191d';
        ctx.font = 'bold 104px Arial';
        ctx.fillText('ÁGORA', 347, 111);
      }
      ctx.fillStyle = '#817e7c';
      ctx.beginPath();
      ctx.arc(99, 69, 4.4, 0, TAU);
      ctx.moveTo(615, 69);
      ctx.arc(611, 69, 4.4, 0, TAU);
      ctx.fill();
    },
    640,
    136,
  );
  for (const end of ends) {
    const y = end > 0 ? (golf ? 0.599 : 0.424) : golf ? 0.718 : 0.713;
    const x = face(end, 0, y, end === 1 ? (golf ? 0.044 : 0.059) : 0.034)[0];
    const w = golf ? 0.635 : 0.61,
      h = w * 0.212;
    if (!road)
      c.rounded(f.trim, [0.039, h + 0.018, w + 0.022], 1, 0.009, [x - 0.021 * end, y, 0], [0, 0, 0], piano);
    c.patch(plaque, 1, 1, (u, v) => [x, y + (v - 0.5) * h, end * (0.5 - u) * w]);
    if (!golf) {
      c.patch(decals(c, m), 1, 1, (u, v) => [
        x + end * 0.002,
        y + (v - 0.5) * 0.084,
        end * ((0.5 - u) * 0.458 - 0.029),
      ]);
    }
  }
}

// The same script is shared by the bonnet, hatch and wheel pad. A small
// set of curves holds up at this scale without relying on a system font.
export function ovalScript(ctx: CanvasRenderingContext2D, x: number, y: number, width: number) {
  ctx.save();
  ctx.translate(x - width / 2, y - width * 0.196);
  ctx.scale(width / 200, width / 200);
  ctx.lineWidth = 5.1;
  ctx.strokeStyle = '#f8fdff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const path of [
    'M 28 33 C 13 16 39 5 78 14 Q 108 20 118 11 Q 110 26 75 20 Q 40 14 29 27',
    'M 81 20 Q 68 23 54 49 C 38 79 9 68 26 54 C 29 52 33 51 35 54',
    'M 49 43 Q 63 44 74 35 Q 78 31 74 31 Q 70 31 70 37 Q 71 42 74 42',
    'M 96 39 C 96 27 73 38 69 55 C 65 73 85 64 92 50 C 95 43 94 38 90 40 C 84 44 94 58 110 41',
    'M 111 36 L 94 63 M 100 56 Q 119 27 123 37 Q 119 53 134 40',
    'M 153 40 C 153 25 128 40 125 55 C 123 72 140 64 158 40 L 178 13',
    'M 163 33 L 146 58 Q 144 72 166 53',
  ])
    ctx.stroke(new Path2D(path));
  ctx.restore();
}

function label(c: Coachwork, key: string, value: string, typeface: string, background: string, color: string) {
  return transfer(
    c,
    key,
    (ctx) => {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 384, 146);
      ctx.font = typeface;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(value, 192, 79, 340);
    },
    384,
    146,
  );
}

export function badges(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { face, golf } = m;
  for (const end of ends) {
    const y = end === 1 ? (golf ? 0.802 : 0.866) : golf ? 0.937 : 0.998;
    const center = face(end, 0, y, end === 1 ? (golf ? 0.042 : 0.017) : 0.017);
    const r = golf ? 0.091 : 0.075;
    const project = (u: number, v: number, offset = 0): XYZ => [
      center[0] + end * (offset - (golf ? 0.04 : end === 1 ? 0.351 : 0.047) * v * r),
      y + v * r * (golf ? 1 : 0.415),
      -end * u * r,
    ];
    const fill = (mat: Material, inside: number, outside: number, offset: number, hex: string) => {
      c.patch(
        mat,
        road ? 16 : 36,
        1,
        (u, v) =>
          project(mix(inside, outside, v) * cosine(u * TAU), mix(inside, outside, v) * sine(u * TAU), offset),
        true,
        hex,
      );
    };
    fill(f.trim, 0.001, 1.12, -0.001, piano);
    if (!road)
      c.patch(
        f.trim,
        32,
        1,
        (u, v) => project(1.09 * cosine(u * TAU), 1.09 * sine(u * TAU), -0.028 * v),
        true,
        piano,
      );
    fill(f.bright, 0.862, 1, 0.003, golf ? '#dce4ef' : '#c6daee');
    if (!road)
      c.patch(
        f.bright,
        36,
        3,
        (u, v) =>
          project(
            (0.918 + 0.089 * v) * cosine(u * TAU),
            (0.918 + 0.089 * v) * sine(u * TAU),
            0.006 + 0.002 * sine(v * Math.PI),
          ),
        true,
        '#e1e6e9',
      );
    fill(f.trim, 0.001, 0.885, 0.005, golf ? '#030609' : '#0c3b75');
    if (golf) {
      const strokes = [
        [
          [-0.426, 0.833],
          [0, 0.088],
          [0.426, 0.833],
        ],
        [
          [-0.882, 0.278],
          [-0.446, -0.66],
          [0, -0.068],
          [0.446, -0.66],
          [0.882, 0.278],
        ],
      ];
      for (const path of strokes)
        for (let i = 0; i < path.length - 1; i++) {
          const [x0, y0] = path[i],
            [x1, y1] = path[i + 1];
          const dy = y1 - y0,
            dx = x1 - x0,
            L = Math.hypot(dx, dy);
          const bevel = (u: number, v: number, raise: number) =>
            project(
              mix(x0, x1, u) + ((v - 0.5) * 0.159 * dy) / L,
              mix(y0, y1, u) - ((v - 0.5) * 0.159 * dx) / L,
              raise,
            );
          c.patch(f.bright, 2, 1, (u, v) => bevel(u, 0.085 + 0.83 * v, 0.011), true, '#e1e6e9');
          if (!road)
            for (const edge of [0, 1])
              c.patch(
                f.bright,
                1,
                1,
                (u, v) => bevel(u, mix(edge, edge ? 0.89 : 0.11, v), 0.007 + 0.004 * v),
                true,
                silver,
              );
        }
    } else if (!road) {
      const mark = transfer(c, 'ford', (ctx) => ovalScript(ctx, 192, 79, 359), 384, 159, true);
      c.patch(mark, 2, 2, (u, v) => project((u - 0.5) * 1.68, (v - 0.5) * 1.68, 0.009));
    }
  }
  if (!road && !golf) {
    const card = transfer(
      c,
      'kuga-card',
      (ctx) => {
        ctx.fillStyle = '#f9f8f3';
        ctx.fillRect(0, 0, 492, 337);
        ctx.fillStyle = '#0c243d';
        ctx.fillRect(6, 6, 480, 325);
        ctx.fillStyle = '#fa4350';
        ctx.fillRect(8, 51, 476, 4);
        ctx.fillStyle = 'white';
        ctx.font = '600 25px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('AUTOS RS  ·  MONTIJO', 246, 38);
        ctx.font = 'bold 48px Arial';
        ctx.fillText('FORD KUGA', 246, 115);
        ctx.fillStyle = '#7390ab';
        ctx.fillRect(28, 139, 438, 71);
        ctx.fillStyle = '#263444';
        ctx.fillRect(28, 210, 438, 34);
        ctx.fillStyle = '#eef4f7';
        ctx.beginPath();
        ctx.moveTo(119, 208);
        ctx.lineTo(126, 176);
        ctx.lineTo(159, 178);
        ctx.lineTo(192, 147);
        ctx.lineTo(284, 146);
        ctx.lineTo(327, 175);
        ctx.lineTo(375, 187);
        ctx.lineTo(379, 210);
        ctx.fill();
        for (const x of [173, 322]) {
          ctx.fillStyle = '#15223a';
          ctx.beginPath();
          ctx.arc(x, 210, 24, 0, TAU);
          ctx.fill();
          ctx.fillStyle = 'white';
          ctx.beginPath();
          ctx.arc(x, 210, 14, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = 'white';
        ctx.font = '600 19px Arial';
        ctx.fillText('Vehículos de ocasión', 246, 283);
        ctx.fillRect(122, 301, 248, 3);
      },
      492,
      337,
      true,
    );
    c.patch(card, 3, 3, (u, v) => [0.973 - 0.151 * v, 1.128 + 0.187 * v, 0.58 - 0.241 * u - 0.038 * v], false);
    const inspection = transfer(
      c,
      'inspection',
      (ctx) => {
        ctx.fillStyle = '#82ba46';
        ctx.fillRect(0, 0, 180, 118);
        ctx.strokeStyle = '#344939';
        ctx.lineWidth = 7;
        ctx.strokeRect(4, 4, 172, 111);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1b2b15';
        ctx.font = '900 57px Arial';
        ctx.fillText('ITV', 90, 58);
        for (const row of [10, 99]) for (let i = 0; i < 6; i++) ctx.fillRect(11 + 27 * i, row, 19, 9);
      },
      180,
      118,
    );
    c.patch(inspection, 4, 2, (u, v) => m.top(0.458 - 0.045 * v, 0.721 - 0.088 * u, -0.006), true);
    c.patch(
      f.trim,
      18,
      1,
      (u, v) => m.top(1.075 - 0.044 * v * sine(TAU * u), 0.729 + 0.042 * v * cosine(TAU * u), -0.003),
      false,
      '#37a9c1',
    );
    c.patch(
      f.trim,
      18,
      1,
      (u, v) => m.top(1.075 - 0.032 * v * sine(TAU * u), 0.729 + 0.033 * v * cosine(TAU * u), -0.002),
      false,
      '#123149',
    );
    c.patch(f.bright, 3, 2, (u, v) => m.top(1.116 + 0.044 * v, 0.34 + 0.123 * u, -0.006), false, '#b7d4ee');
  }
  if (!road && !golf) {
    const name = transfer(
      c,
      'rear/kuga',
      (ctx) => {
        ctx.font = '600 88px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#eeeef0';
        for (let i = 0; i < 4; i++) ctx.fillText('KUGA'[i], 96 + i * 192, 95);
      },
      768,
      128,
    );
    c.patch(name, 12, 2, (u, v) => face(-1, (u - 0.5) * 0.51, 0.902 + (v - 0.5) * 0.082, 0.014));
  }
  if (!road && golf) {
    const badge = transfer(
      c,
      'r-line',
      (ctx) => {
        ctx.fillStyle = '#edf3f7';
        ctx.fill(
          new Path2D(
            'M 28 117 L 88 35 L 192 35 Q 230 37 199 68 Q 183 80 159 84 L 187 115 L 146 115 L 119 81 L 150 66 Q 169 56 153 56 L 111 56 L 72 117 Z',
          ),
        );
        ctx.fillRect(216, 68, 124, 5);
        ctx.fillRect(213, 81, 73, 4);
      },
      384,
      146,
    );
    c.patch(badge, 4, 1, (u, v) => face(1, 0.368 - 0.124 * u, 0.779 + 0.047 * v, 0.032));
    const word = label(c, 'rear/golf', 'GOLF', 'bold 108px Arial', 'transparent', '#333b46');
    c.patch(word, 3, 2, (u, v) => face(-1, (u - 0.5) * 0.205 - 0.485, 0.751 + (v - 0.5) * 0.077, 0.019));
  }
}

// Side projection of the school's vinyl. One UV field runs across the
// rear quarter, body and sill. This prevents z-fighting between decals and
// the sharply curved steel around the rear wheel.
function vinyl(c: Coachwork, paint: Material) {
  const map = c.studio.texture('veh/stripes', 1536, 640, (ctx) => {
    ctx.scale(0.75, 0.83333333);
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 2048, 768);
    ctx.scale(2048 / 3.5, -768 / 1.5);
    ctx.translate(2.25, -1.5);
    const blue = ctx.createLinearGradient(-1.73, 1.396, -1.719, 0.776);
    blue.addColorStop(0, '#00a7f8');
    blue.addColorStop(0.581, '#00a4ff');
    blue.addColorStop(1, '#00a5ff');
    const patch = (fill: string | CanvasGradient, commands: string) => {
      ctx.fillStyle = fill;
      ctx.fill(new Path2D(commands));
    };
    // Each ribbon follows the shoulder of the arch in a single path. The
    // white edge of the fender flare is left clear of the lower blue ink.
    patch(
      blue,
      'M -2.164 .866 Q -2.118 1.273 -1.867 1.461 C -1.655 1.272 -1.553 1.133 -1.356 1.009 Q -1.029 .686 -.741 .593 C -.308 .444 .785 .469 1.116 .372 L 1.116 .268 L -.957 .387 L -1.261 .49 L -1.536 .805 L -1.947 .841 Z',
    );
    patch(
      '#014999',
      'M -2.169 .846 Q -2.113 1.157 -1.978 1.351 C -1.731 1.109 -1.583 .995 -1.341 .891 Q -1.098 .641 -.818 .524 C -.398 .387 .621 .412 1.116 .315 L 1.116 .267 C .238 .317 -.687 .392 -1.088 .459 L -1.311 .579 L -1.537 .794 L -1.97 .837 Z',
    );
    patch('#8e29b1', 'M -1.115 .443 C -.77 .389 .397 .344 .707 .269 L -1.114 .264 Z');
    patch('#571074', 'M -1.115 .387 C -.68 .324 .145 .318 .708 .269 L -1.117 .263 Z');
    patch(
      '#ffffff',
      'M -1.09 .443 C -.694 .387 .437 .337 .719 .264 L .701 .277 C .222 .355 -.712 .399 -1.099 .462 Z',
    );
  });
  (paint as MeshPhysicalMaterial).map = map;
  const b = c.batch(paint);
  for (let i = 0; i < b.position.length; i += 3) {
    const j = (i / 3) * 2;
    const x = b.position[i],
      y = b.position[i + 1];
    b.uv[j] = Math.min(1, Math.max(0, (x + 2.25) / 3.5));
    b.uv[j + 1] = Math.min(1, Math.max(0, y / 1.5));
  }
}

export function schoolLivery(c: Coachwork, m: Measures, f: Finishes) {
  const { side } = m;
  const mark = decals(c, m);
  const roofMark = decals(c, m, true);
  vinyl(c, f.shell);
  for (const d of SIDES) {
    c.patch(
      mark,
      28,
      12,
      (u, v) => {
        const x = -0.012 + d * (u - 0.5) * 1.633;
        return side(x, mix(0.589, 0.909, v) - x * 0.036, d, 0.009);
      },
      d < 0,
    );
  }
  // Trapezoidal instructor's roof crown. Print the same mark on both
  // broad faces and a learner plate at the narrow end of each side.
  const plate = transfer(
    c,
    'learner',
    (ctx) => {
      ctx.fillStyle = '#003b83';
      ctx.beginPath();
      ctx.roundRect(0, 0, 240, 240, 16);
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.font = 'bold 220px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('L', 113, 201);
    },
    240,
    240,
    true,
  );
  const white = c.paint('sign', '#e6e8ed', 0.031, 0.574);
  const x = -0.851,
    y = 1.733;
  c.rounded(f.trim, [0.348, 0.029, 1.192], 2, 0.017, [x, y, 0], [0, 0, 0], carbon);
  const point = (u: number, v: number, d: number, extra = 0): XYZ => [
    x + d * (mix(0.162, 0.064, v) + extra),
    y + 0.015 + v * 0.186,
    (0.5 - u) * mix(1.16, 1.061, v) * d,
  ];
  for (const end of ends) {
    c.patch(white, 2, 2, (u, v) => point(u, v, end));
    c.patch(roofMark, 4, 2, (u, v) => point(mix(0.043, 0.766, u), mix(0.105, 0.893, v), end, 0.004));
    c.patch(plate, 2, 2, (u, v) => point(mix(0.795, 0.966, u), mix(0.094, 0.909, v), end, 0.004));
    c.patch(
      white,
      2,
      2,
      (u, v) => [x + (u - 0.5) * mix(0.324, 0.128, v), y + 0.015 + 0.186 * v, end * mix(0.58, 0.5305, v)],
      end < 0,
    );
    c.line(
      f.bright,
      points(4, (u) => point(u, 1, end)),
      0.008,
      4,
      false,
      nickel,
    );
  }
  c.rounded(white, [0.138, 0.018, 1.072], 1, 0.009, [x, y + 0.204, 0]);
}
