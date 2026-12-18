import {
  CircleGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  DoubleSide,
  type Group,
} from 'three';
import type { Workshop } from './studio';
import { clamp, smooth } from './vehicles-kit';
import { randomSequence } from './street';
import {
  caseImage,
  charcoal,
  chrome,
  coal,
  flat,
  ivory,
  Joinery,
  roseGold,
  stock,
  umber,
} from './interiors-shared';

const { PI } = Math;

function barberChair(s: Workshop, p: Group, x: number, z: number, angle: number, index: number) {
  const leather = stock(s, 'chair', 'leather');
  const seat = new Joinery(s, 'salon/seat/' + index);
  const brown = '#984c31',
    darkBrown = '#5b2a1e',
    stitch = '#ffb77d';
  const base = new Joinery(s, 'salon/base/' + index);
  s.shadow(p, x, 0.011, z, 2.093, 1.617, 0.83);
  base.pipe([x, 0.049, z], 0.421, 0.075, charcoal, base.matte, flat, 1, 28);
  base.pipe([x, 0.102, z], 0.419, 0.057, chrome, base.brass, flat, 0.817, 28);
  base.pipe([x, 0.255, z], 0.111, 0.271, chrome);
  base.pipe([x, 0.371, z], 0.087, 0.251, chrome);
  base.pipe([x, 0.435, z], 0.239, 0.068, darkBrown);
  base.trim([x, 0.087, z], 0.397, 0.011, '#edc28a', base.brass, [PI / 2, 0, 0]);
  base.line(
    base.brass,
    [
      [x + 0.11, 0.193, z],
      [x + 0.275, 0.121, z],
      [x + 0.339, 0.149, z + 0.082],
    ],
    0.018,
    6,
    false,
    chrome,
  );
  base.attach(p);

  const stand = s.group(p, x, 0, z);
  const arm = (d: number) => {
    seat.line(
      seat.brass,
      [
        [d * 0.396, 0.489, -0.271],
        [d * 0.476, 0.52, -0.274],
        [d * 0.497, 0.813, -0.24],
        [d * 0.498, 0.829, 0.209],
        [d * 0.498, 0.571, 0.214],
        [d * 0.411, 0.493, 0.213],
      ],
      0.024,
      14,
      false,
      chrome,
    );
    seat.block([d * 0.493, 0.862, -0.049], [0.155, 0.109, 0.734], brown, leather, 0.049);
    seat.block([d * 0.493, 0.797, -0.049], [0.143, 0.031, 0.712], chrome, seat.brass, 0.011);
    seat.line(
      seat.brass,
      [
        [d * 0.292, 0.514, 0.264],
        [d * 0.322, 0.438, 0.459],
        [d * 0.313, 0.236, 0.53],
        [d * 0.312, 0.204, 0.678],
      ],
      0.022,
      8,
      false,
      chrome,
    );
    seat.pipe([d * 0.425, 0.731, -0.368], 0.079, 0.063, chrome, seat.brass, [0, 0, PI / 2], 1, 16);
  };
  arm(-1);
  arm(1);
  seat.block([0, 0.511, 0], [0.929, 0.114, 0.735], chrome, seat.brass, 0.045);
  seat.block([0, 0.625, 0.007], [0.889, 0.227, 0.789], brown, leather, 0.105);
  seat.line(
    seat.matte,
    [
      [-0.427, 0.664, 0.29],
      [-0.387, 0.664, 0.365],
      [0, 0.664, 0.393],
      [0.387, 0.664, 0.365],
      [0.427, 0.664, 0.29],
    ],
    0.005,
    11,
    false,
    stitch,
  );
  seat.block([0, 0.937, -0.343], [0.855, 0.744, 0.201], darkBrown, leather, 0.077, [-0.159, 0, 0]);
  seat.block([0, 0.976, -0.292], [0.799, 0.612, 0.208], brown, leather, 0.073, [-0.159, 0, 0]);
  // Raised leather channels and welt stitching catch the virtual shop lights.
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.108;
    seat.block([x, 0.987, -0.212], [0.109, 0.525, 0.117], brown, leather, 0.051, [-0.159, 0, 0]);
  }
  for (const d of [-1, 1]) {
    seat.pipe([d * 0.138, 1.336, -0.396], 0.022, 0.186, chrome);
    seat.line(
      seat.matte,
      [
        [d * 0.346, 0.768, -0.136],
        [d * 0.347, 1.004, -0.178],
        [d * 0.347, 1.191, -0.213],
      ],
      0.004,
      6,
      false,
      stitch,
    );
  }
  seat.block([0, 1.435, -0.375], [0.448, 0.187, 0.219], brown, leather, 0.079, [-0.124, 0, 0]);
  seat.block([0, 0.194, 0.671], [0.755, 0.056, 0.309], chrome, seat.brass, 0.025);
  for (let i = -4; i <= 4; i++)
    seat.block([i * 0.077, 0.232, 0.669], [0.043, 0.022, 0.283], charcoal, seat.matte, 0.008);
  seat.attach(stand);
  s.turns.push(() => {
    const a = s.action('my-special-hair');
    stand.rotation.y = angle + 0.524 * smooth(clamp((a - 0.08 * index) * 1.14)) * (index === 2 ? -1 : 1);
  });
}

export function salon(s: Workshop, p: Group, id: string) {
  const shop = new Joinery(s, 'salon/studio');
  const oak = '#73513f',
    marble = '#dbc6aa';
  const reflectionMap = s.texture('interior/mirror-image', 256, 256, (ctx) => {
    const tint = ctx.createLinearGradient(36, 8, 198, 256);
    tint.addColorStop(0, '#a69b90');
    tint.addColorStop(0.24, '#514c4c');
    tint.addColorStop(0.59, '#4c4852');
    tint.addColorStop(1, '#938c80');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 256, 256);
    // Diffuse reflected strips of the front glazing and a row of ceiling lights.
    for (let i = 0; i < 4; i++) {
      const x = -33 + i * 89;
      ctx.fillStyle = 'rgba(16,23,29,.28)';
      ctx.fillRect(x + 4, 55, 89, 117);
      const glass = ctx.createLinearGradient(0, 61, 0, 166);
      glass.addColorStop(0, '#c7c1af');
      glass.addColorStop(0.52, '#909e9f');
      glass.addColorStop(1, '#655b60');
      ctx.fillStyle = glass;
      ctx.fillRect(x + 9, 61, 79, 105);
      ctx.fillStyle = '#504e54';
      ctx.fillRect(x + 49, 61, 2.4, 105);
      ctx.shadowColor = '#ffe6b4';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#fff0c1';
      ctx.beginPath();
      ctx.ellipse(x + 58, 30, 8, 3, 0, 0, PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.save();
    ctx.translate(88, 120);
    ctx.rotate(0.47);
    ctx.fillStyle = 'rgba(250,248,241,.13)';
    ctx.fillRect(0, -195, 39, 391);
    ctx.fillRect(47, -195, 12, 391);
    ctx.restore();
    // Deliberately softened reflections, avoiding a separate mirror render for every station.
    ctx.filter = 'blur(3px)';
    ctx.drawImage(ctx.canvas, 0, 0);
  });
  const image = s.material(
    'interior/mirror-image',
    () => new MeshBasicMaterial({ map: reflectionMap }),
  ) as MeshBasicMaterial;
  const imageOff = new Color('#9a9392'),
    imageOn = new Color('#f2ecda');
  const lighting = s.material(
    'interior/mirror-led',
    () => new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
  ) as MeshBasicMaterial;
  const lookingGlass = s.material(
    'interior/mirror',
    () =>
      new MeshStandardMaterial({
        metalness: 0.887,
        roughness: 0.165,
        envMapIntensity: 1.482,
        vertexColors: true,
        side: DoubleSide,
      }),
  ) as MeshStandardMaterial;
  const off = new Color('#58483c'),
    on = new Color('#fff0cb');
  const trimOff = new Color('#24242b'),
    trimOn = new Color('#675f58');
  const display = shop.finishPaint('bottles', 0.22, 0.093);
  const bottleColors = ['#303235', '#67402c', '#f0eadc', '#8b5937', '#393f35'];
  const random = randomSequence(51);
  function products(x: number, y: number, z: number, count: number, spread: number) {
    for (let i = 0; i < count; i++) {
      const radius = 0.035 + random() * 0.022;
      const h = 0.143 + 0.124 * random(),
        key = bottleColors[(i + 1) % bottleColors.length];
      const u = x + (i - (count - 1) * 0.5) * spread,
        v = z + 0.081 * random();
      shop.pipe([u, y + h * 0.5, v], radius, h, key, display, flat, 0.968, 12);
      shop.pipe([u, y + h + 0.015, v], radius * 0.98, 0.032, key, display, flat, 0.451, 12);
      shop.pipe([u, y + h + 0.045, v], radius * 0.446, 0.043, chrome);
      if (i % 2 === 0) shop.block([u + 0.016, y + h + 0.066, v], [0.085, 0.019, 0.027], charcoal);
      shop.pipe(
        [u, y + h * 0.52, v],
        radius * 1.022,
        0.073,
        i % 2 === 1 ? '#ebe4d6' : '#b49359',
        shop.matte,
        flat,
        1,
        12,
      );
    }
  }
  shop.block([-0.704, 0.477, -1.185], [6.866, 0.856, 0.633], coal, shop.matte, 0.028);
  shop.block([-0.704, 0.961, -1.172], [6.984, 0.138, 0.738], marble, shop.matte, 0.04);
  shop.block([-0.704, 0.869, -0.831], [6.843, 0.026, 0.037], '#efcf97', lighting);
  shop.block([-0.704, 0.054, -1.189], [6.53, 0.091, 0.581], charcoal);
  for (let k = 0; k < 8; k++) {
    const x = -3.641 + k * 0.834;
    shop.block([x, 0.476, -0.862], [0.789, 0.701, 0.054], oak, shop.matte, 0.012);
    shop.block([x, 0.762, -0.824], [0.188, 0.021, 0.058], roseGold, shop.brass);
    for (let j = 0; j < 3; j++)
      shop.block([x - 0.26 + j * 0.26, 0.459, -0.831], [0.007, 0.616, 0.012], umber);
  }
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 2.277 - 0.744;
    const r = 0.793,
      y = 2.066,
      z = -1.482;
    shop.pipe([x, y, z], r + 0.062, 0.154, charcoal, shop.matte, [PI / 2, 0, 0], 1, 48);
    shop.pipe([x, y, z + 0.089], r, 0.056, '#f3ded4', lookingGlass, [PI / 2, 0, 0], 1, 48);
    shop.trim([x, y, z + 0.096], r + 0.025, 0.031, roseGold);
    shop.trim([x, y, z + 0.124], r - 0.021, 0.037, '#ffffff', lighting);
    const reflect = new Mesh(
      s.geometry('interior/polished-glass', () => new CircleGeometry(0.733, 56)),
      image,
    );
    reflect.position.set(x, y, z + 0.121);
    s.animatedPaint.add(image);
    p.add(reflect);
    for (const dir of [-1, 1]) {
      shop.pipe([x + dir * 0.38, 1.272, z], 0.025, 0.514, roseGold);
      shop.pipe([x + dir * 0.38, 2.937, z], 0.016, 0.396, roseGold);
    }
    products(x - 0.632, 1.036, -1.101, 4, 0.133);
    for (let i = 0; i < 3; i++)
      shop.block(
        [x + 0.628, 1.079 + i * 0.089, -1.139],
        [0.379, 0.087, 0.266],
        i === 0 ? umber : ivory,
        shop.matte,
        0.038,
        [0, i * 0.085, 0],
      );
    const pool = s.light(p, x, 2.082, -1.305, 2.622, 2.519, '#ffb056', 0.188, 'wall');
    // Keep this soft light separate from the packed fixtures so its size follows the dimmer.
    const halo = s.group(p);
    s.external.add(halo);
    halo.add(pool);
    s.turns.push(() => {
      const a = s.action(id);
      halo.visible = a > 0.05;
      pool.scale.set(2.622 * a, 2.52 * a, 1);
    });
    barberChair(s, p, x, 0.912 + (j === 1 ? 0.26 : 0), j === 2 ? -0.401 : 0.27, j);
  }
  // Lit product cabinet and editorial video still to the right of the cutting stations.
  shop.block([3.491, 1.462, -2.628], [1.247, 2.923, 0.413], oak, shop.matte, 0.032);
  shop.block([3.491, 1.485, -2.397], [1.164, 2.684, 0.052], coal);
  for (let j = 0; j < 4; j++) {
    const y = 0.416 + j * 0.422;
    shop.block([3.491, y, -2.291], [1.129, 0.052, 0.341], marble);
    shop.block([3.491, y - 0.031, -2.114], [1.043, 0.016, 0.018], '#ffe2a3', lighting);
    products(3.491, y + 0.029, -2.28, 5, 0.164);
  }
  caseImage(s, p, 'tinte', 3.491, 2.411, -2.098, 1.142, 0.642);
  shop.attach(p);
  s.turns.push(() => {
    const a = s.action(id);
    image.color.copy(imageOff).lerp(imageOn, a);
    lighting.color.copy(off).lerp(on, a);
    lookingGlass.emissive.copy(trimOff).lerp(trimOn, a);
  });
}
