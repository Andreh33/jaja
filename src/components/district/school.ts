import type { Group } from 'three';
import { Workshop, black, paper } from './studio';
import { Joinery, chrome, ivory, umber } from './interiors-shared';
import { randomSequence } from './street';
import { MeshBasicMaterial } from 'three';
import { plane } from './surfaces';

const timber = '#a37950',
  oak = '#cea56e',
  green = '#355840';
const binders = ['#a34639', '#48695e', '#244461', '#d5a846', '#f3d9bd', '#755b4c'];
const { PI, sin, cos } = Math;

function board(s: Workshop, p: Group) {
  const holder = new Joinery(s, 'easel');
  for (const d of [-1, 1]) {
    const x = 1.928 * d;
    holder.block([x, 0.11, 0], [0.093, 0.081, 1.187], green, holder.brass);
    holder.block([x, 1.327, 0], [0.098, 2.411, 0.097], green, holder.brass);
    holder.pipe([x, 1.843, 0], 0.065, 0.31, chrome, holder.brass, [0, 0, PI * 0.5]);
    for (const z of [-0.511, 0.511]) {
      holder.pipe([x, 0.072, z], 0.077, 0.059, black, holder.matte, [0, 0, PI * 0.5]);
      holder.pipe([x + d * 0.033, 0.072, z], 0.038, 0.016, chrome, holder.brass, [0, 0, PI * 0.5]);
    }
    holder.line(
      holder.brass,
      [
        [x, 0.192, 0.421],
        [x, 0.551, 0.113],
        [x, 0.893, 0],
      ],
      0.018,
      8,
      false,
      chrome,
    );
  }
  holder.block([0, 0.561, 0], [3.859, 0.091, 0.065], green);
  holder.block([0, 0.635, 0.019], [2.841, 0.03, 0.214], oak);
  holder.block([0.651, 0.699, 0.027], [0.279, 0.13, 0.157], umber, holder.matte, 0.013);
  for (let n = 0; n < 3; n++)
    holder.pipe([-0.583 + n * 0.174, 0.664, 0.025], 0.013, 0.129, ['#fce5d2', '#e1b356', '#cfefba'][n], holder.matte, [
      0,
      0,
      PI * 0.5,
    ]);
  holder.attach(p, true);
  const chalkboard = s.group(p, 0, 1.84, 0);
  const rim = s.metal('#bfaa8b', 0.469);
  s.box(chalkboard, 0, 0, 0, 3.713, 1.885, 0.084, rim, 0.018);
  for (const d of [-1, 1]) {
    const key = 'blackboard/' + d;
    const texture = s.texture(key, 1024, 512, (ctx) => {
      const rnd = randomSequence(839 + d * 73);
      const gradient = ctx.createLinearGradient(0, 0, 1024, 512);
      gradient.addColorStop(0, d === 1 ? '#214c3f' : '#163b38');
      gradient.addColorStop(1, d === 1 ? '#102f28' : '#1f4644');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 16300; i++) {
        ctx.fillStyle = 'rgba(180,205,192,' + rnd() * 0.074 + ')';
        ctx.fillRect(rnd() * 1024, rnd() * 512, 1 + rnd() * 14, rnd() * 2);
      }
      for (let i = 0; i < 23; i++) {
        ctx.strokeStyle = '#e3f7de19';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(17, 19 + i * 21);
        ctx.lineTo(1007, 19 + i * 21);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffefd2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 600 65px Georgia';
      ctx.fillText(d === 1 ? 'Colegio Santo Tomás' : 'El sistema solar', 512, 82);
      ctx.strokeStyle = '#fff0ce';
      ctx.lineWidth = 3.485;
      ctx.beginPath();
      ctx.moveTo(218, 134);
      ctx.lineTo(802, 134);
      ctx.stroke();
      if (d === 1) {
        for (let i = 0; i < 3; i++) {
          const x = 201 + i * 311;
          ctx.font = 'italic 122px Georgia';
          ctx.fillStyle = ['#ffe9a8', '#cef6ee', '#ffceb9'][i];
          ctx.fillText(['Aa', 'Bb', 'Cc'][i], x, 275);
          ctx.font = 'italic 48px Georgia';
          ctx.fillText(['aula', 'bosque', 'casa'][i], x, 397);
        }
      } else {
        for (let n = 0; n < 77; n++) {
          ctx.fillStyle = '#ffffff98';
          ctx.fillRect(33 + rnd() * 958, 173 + rnd() * 279, 1 + rnd() * 3, 1 + rnd() * 3);
        }
        ctx.save();
        ctx.translate(515, 314);
        ctx.rotate(-0.227);
        for (let i = 4; i >= 0; i--) {
          const radius = 119 + i * 66;
          const a = i * 1.04;
          ctx.beginPath();
          ctx.ellipse(0, 0, radius, radius * 0.316, 0, 0, 2 * PI);
          ctx.strokeStyle = '#e0f8e796';
          ctx.stroke();
          ctx.fillStyle = ['#e58057', '#dee4d6', '#377cb5', '#d9997d', '#ccae88'][i];
          ctx.beginPath();
          ctx.arc(cos(a) * radius, sin(a) * radius * 0.316, 14 + i * 4, 0, 2 * PI);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 52, 0, 2 * PI);
        ctx.fillStyle = '#ffd06b';
        ctx.fill();
        ctx.restore();
      }
    });
    const text = plane(
      s,
      chalkboard,
      0,
      0,
      0.048 * d,
      3.624,
      1.783,
      s.material(key, () => new MeshBasicMaterial({ map: texture })),
    );
    if (d === -1) text.rotation.x = PI;
  }
  s.animate(chalkboard, () => {
    chalkboard.rotation.x = PI * s.action('colegio-santo-tomas');
  });
}

function globe(s: Workshop, p: Group) {
  const cradle = s.group(p, -2.14, 0.794, 0.697);
  const brass = s.metal('#d6a86a', 0.258);
  s.tube(cradle, 0, 0.041, 0, 0.268, 0.078, brass, 0.77);
  s.tube(cradle, 0, 0.152, 0, 0.048, 0.207, brass);
  s.ring(cradle, 0, 0.613, 0, 0.411, 0.043, brass);
  const planet = s.group(cradle, 0, 0.613, 0);
  s.ball(planet, 0, 0, 0, 0.357, '#254f72');
  for (let j = 0; j < 8; j++) {
    const circle = s.ring(planet, 0, 0, 0, 0.358, 0.0072, brass);
    circle.rotation.y = j * 0.3927;
  }
  for (let j = -3; j <= 3; j++) {
    const y = j * 0.085;
    const ring = s.ring(planet, 0, y, 0, Math.sqrt(0.358 * 0.358 - y * y), 0.008, brass);
    ring.rotation.x = PI * 0.5;
  }
  const mainlands = [
    [-0.964, 0.64, 0.76, 0.481],
    [-0.736, -0.324, 0.413, 0.832],
    [0.572, 0.885, 0.52, 0.33],
    [1.482, 0.582, 1.348, 0.375],
    [0.486, 0.094, 0.594, 0.823],
    [2.88, -0.559, 0.54, 0.369],
  ];
  const rnd = randomSequence(218);
  for (const [lon, lat, w, h] of mainlands) {
    for (let i = 0; i < 19; i++) {
      const a = lon + (rnd() - 0.5) * w,
        b = lat + (rnd() - 0.5) * h;
      const r = 0.356;
      const patch = s.ball(
        planet,
        r * sin(a) * cos(b),
        r * sin(b),
        r * cos(a) * cos(b),
        0.053 + rnd() * 0.025,
        i % 2 ? '#b4a577' : '#98ae81',
        true,
      );
      patch.scale.z = 0.018;
      patch.rotation.set(-b, a, 0, 'YXZ');
    }
  }
  s.animate(planet, (t) => {
    planet.rotation.set(0, 0.277 * t + s.action('colegio-santo-tomas') * PI, 0.335, 'ZXY');
  });
}

export function classroom(s: Workshop, p: Group) {
  const art = new Joinery(s, 'primary');
  const rnd = randomSequence(629);
  const easel = s.group(p, -0.483, 0, -1.62);
  easel.rotation.y = 0.076;
  board(s, easel);
  for (const d of [-1, 1]) {
    const x = d < 0 ? -2.136 : 1.04,
      z = d < 0 ? 0.837 : 0.588;
    art.block([x, 0.737, z], [1.832, 0.092, 0.846], oak, art.matte, 0.034);
    art.block([x, 0.528, z - 0.279], [1.643, 0.173, 0.033], green, art.brass);
    for (const dx of [-0.796, 0.796]) {
      for (const dz of [-0.332, 0.332]) {
        art.pipe([x + dx, 0.343, z + dz], 0.027, 0.69, green);
        art.pipe([x + dx, 0.029, z + dz], 0.033, 0.051, black);
      }
      art.block([x + dx, 0.397, z], [0.037, 0.041, 0.641], green, art.brass);
    }
    s.shadow(p, x, 0.013, z, 3.213, 1.817, 0.748);
    for (let k = 0; k < 4; k++) {
      const h = 0.808 + k * 0.055;
      art.block([x + 0.449, h, z + 0.112], [0.455, 0.054, 0.369], binders[(k + 3) % 6], art.matte, 0.007);
      art.block([x + 0.465, h, z + 0.117], [0.433, 0.034, 0.374], paper);
    }
    const chair = x - 0.221,
      cz = z + 0.662;
    for (const u of [-0.267, 0.267]) {
      for (const v of [-0.191, 0.191])
        art.pipe([chair + u, v > 0 ? 0.436 : 0.24, cz + v], 0.019, v > 0 ? 0.869 : 0.454, green);
      art.block([chair + u, 0.253, cz], [0.024, 0.029, 0.383], green, art.brass);
    }
    art.block([chair, 0.446, cz], [0.601, 0.062, 0.484], timber, art.matte, 0.021);
    art.block([chair, 0.798, cz + 0.199], [0.592, 0.217, 0.045], oak, art.matte, 0.021);
    s.shadow(p, chair, 0.009, cz, 1.093, 0.998);
  }
  globe(s, p);
  for (let i = -1; i < 2; i++) {
    const x = 0.728 + i * 0.273;
    art.block([x, 0.909, 0.599], [0.255, 0.256, 0.256], binders[1 + i], art.matte, 0.014);
    s.text(p, x, 0.919, 0.739, 0.219, 0.209, String.fromCharCode(i + 66), paper, 'bold 127px Georgia', true);
  }
  for (const side of [-1, 1]) {
    const x = side * 3.501,
      z = -2.526;
    art.block([x, 1.179, z], [1.291, 2.358, 0.433], timber);
    art.block([x, 1.196, z + 0.219], [1.145, 2.201, 0.021], umber);
    for (let row = 0; row < 5; row++) {
      const y = 0.134 + row * 0.462;
      art.block([x, y, z + 0.25], [1.226, 0.036, 0.492], oak);
      for (let n = 0; n < 12; n++) {
        const w = 0.074 + rnd() * 0.02,
          h = 0.227 + rnd() * 0.169;
        const xx = x - 0.492 + n * 0.089;
        art.block([xx, y + 0.019 + h / 2, z + 0.317], [w, h, 0.317], binders[Math.floor(rnd() * binders.length)]);
        art.block([xx, y + h * 0.76, z + 0.482], [w * 0.67, 0.016, 0.015], ivory);
      }
    }
  }
  art.attach(p, true);
}
