import { finish, random, type Point } from './batch';
import { Frame } from './frame';
import { shoreline, type Scenery } from './land';
import { walkway, type Walk } from './promenade';
import { pitched, promenade, townhouse } from './town';

const clay = 0xb26648, stone = 0xb5a180, wall = 0xd1bb97, copper = 0x42605a;
type Pier = [number, number];

/** The promenade follows unequal, angled quays; each section is drawn in its own local frame. */
function blocks(context: Scenery, name: string, line: Pier[], seed: number, rows: number, walks: Walk[]) {
  const { build, trees, compact } = context;
  const next = random(seed);
  for (let k = 1; k < line.length; k++) {
    const [xa, za] = line[k - 1], [xb, zb] = line[k];
    const width = Math.hypot(xb - xa, zb - za);
    const yaw = -Math.atan2(zb - za, xb - xa);
    const slope = (6 + next() * 5);
    build(name + ' · ' + k, b => {
      const quay = new Frame(b, (xa + xb) * .5, .61 + next() * .28, (za + zb) * .5, yaw);
      promenade(quay, width, next, trees);
      walks.push(walkway(quay,width));
      for (let j = 0; j < rows; j++) {
        const d = 13.5;
        const level = j === 0 ? 0 : slope * j * .77;
        const step = quay.at(0, level, -5.59 - d * j);
        // Foundation is a trapezoid; offsets at each end follow the neighbouring quay.
        const left = Math.max(-width * .23, -d * (j + .5) * Math.tan((k > 1 ?
          yaw + Math.atan2(za - line[k - 2][1], xa - line[k - 2][0]) : 0) * .5));
        const right = Math.max(-width * .23, -d * (j + .5) * Math.tan((k < line.length - 1 ?
          -Math.atan2(line[k + 1][1] - zb, line[k + 1][0] - xb) - yaw : 0) * .5));
        const length = width + left + right;
        const center = (right - left) * .5;
        const thick = level + 4.1 + .21 * j;
        step.box(center, -thick * .5, -d * .5, length + 4, thick, d + .36, 0x85745b, finish.masonry, .62);
        step.box(center, .11, -.05, length + 2.67, .22, .58, stone, finish.masonry);
        const block = step.at(center, .04, -d * .5);
        const lots = Math.max(2, Math.floor(length / (8.5 + next() * 2.1)));
        for (let i = 0; i < lots; i++) {
          const dw = length / lots;
          const x = dw * (i + .5) - length * .5;
          if ((i === 0 || i === lots - 1) && (next() < .32 || (j === 0 && k % 3 === 1))) {
            for (let plant = 0; plant < 6; plant++) {
              const p = block.p(x + dw * (next() - .5) * .8, -.08, (next() - .5) * d * .78);
              const h=5.3+next()*6;
              const cypress=next()>.5;
              if(j===0 && plant<3)trees.street(...p,h,cypress?'cypress':'orange');
              else trees.add(...p,h,cypress?2:1);
            }
            continue;
          }
          const depth = 7.7 + next() * 3.4;
          const h = Math.floor(next() * 2.4 + (j === rows - 1 ? 1 : 2));
          const angle = .015 * (next() - .5);
          const f = block.at(x, -.1, next() * 1.06, angle);
          townhouse(f, dw - (.41 + next() * 1.52), depth, h, Math.trunc(next() * 1e6), j === 0, compact);
        }
      }
    });
  }
}

function belfry(f: Frame) {
  const side = 4;
  f.box(0, 7.73, 0, side, 15.46, side, wall, finish.masonry);
  for (const y of [6.8, 13.4, 15.44, 15.8]) {
    f.box(0, y, 0, side + .44, .24, side + .44, stone, finish.masonry);
  }
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    f.box(i * 1.43, 17.76, j * 1.43, .96, 4.18, .96, wall, finish.masonry);
  }
  for (let i = 0; i < 4; i++) {
    const face = f.at(0,0,0,i*Math.PI*.5);
    for (let j = 0; j < 8; j++) {
      const a = Math.PI * j / 8, b = Math.PI * (j+1) / 8;
      const x = Math.cos(a), end = Math.cos(b);
      face.quad([x,18+Math.sin(a),1.92],[end,18+Math.sin(b),1.92],[end,19.87,1.92],[x,19.87,1.92],wall,finish.masonry);
    }
    face.beam([0,11.38,1.99],[0,11.38,2.1],1.22,0x443b34,finish.metal,1.22,28,true);
    face.beam([0,11.38,2.09],[0,11.38,2.13],1.06,0xffddb4,finish.room,1.06,28,true);
    face.beam([0,11.38,2.16],[-.44,11.67,2.16],.079,0x473721);
    face.beam([0,11.38,2.16],[.73,11.81,2.16],.074,0x473721);
  }
  f.beam([0,17.1,0],[0,18.55,0],.77,0x835c38,finish.metal,.43,12,true);
  f.beam([0,18.55,0],[0,19.81,0],.22,0x453526);
  f.box(0,19.92,0,4.36,.41,4.36,stone,finish.masonry);
  f.beam([0,20.18,0],[0,20.45,0],2.42,wall,finish.masonry,2.37,8,true);
  f.beam([0,20.45,0],[0,23.12,0],2.24,copper,finish.tile,.62,8,true);
  f.beam([0,23.12,0],[0,24.3,0],.67,copper,finish.metal,.16,8,true);
  f.beam([0,24.3,0],[0,25.9,0],.066,copper);
  f.beam([-.48,25.3,0],[.48,25.3,0],.06,copper);
}

function chapel(f: Frame) {
  f.box(0, 3.3, 0, 12, 9.16, 23, wall, finish.masonry, .67);
  f.box(0, 4.92, 0, 7.8, 11.6, 22.56, 0xe2caa4);
  pitched(f, 12.36, 7.94, 23.2, 1.22, clay, wall);
  pitched(f.at(0, 0, 0, Math.PI * .5), 22.6, 10.77, 7.9, 2.25, clay, wall, 0);
  for (const s of [-1,1]) {
    for (let i = -2; i <= 2; i++) {
      f.box(6.07*s, 3.87, 4.25*i, 1.05, 7.76, .77, stone, finish.masonry);
      f.at(5.85*s,0,4.25*i+1.93,s*Math.PI*.5).panel(0, 5.28, .18, 1.47, 3.2, 0x57432e, finish.room);
    }
  }
  f.beam([0, 6.42, 11.45], [0, 6.42, 11.72], 1.31, stone, finish.masonry, 1.31, 18, true);
  f.beam([0, 6.42, 11.72], [0, 6.42, 11.79], 1.08, 0x684d34, finish.room, 1.08, 18, true);
  belfry(f.at(7.5, 0, 8.86));
}

function terrace(frame: Frame, y: number, w: number, d: number) {
  frame.box(0, y * .5 - 2.12, 0, w, y + 4.24, d, 0x796c56, finish.masonry, .43);
  frame.box(0, y, 0, w + .8, .44, d + .79, stone, finish.masonry);
  for (const i of [-1, 1]) {
    frame.box(-w * .5 + 2, y + .42, i * d * .5, 4.3, .7, .55, wall, finish.masonry);
  }
}

export function harbourTown(context: Scenery) {
  const { west, east, north, south, x, z, w, d } = shoreline(context.edges);
  const walks:Walk[]=[];
  const northBanks: Pier[] = [
    [west - 30, north - 12], [west + w * .16, north - 25], [x - w * .42, north - 21],
    [x - 6, north - 28], [x + w * .4, north - 24], [east - w * .18, north - 16], [east + 36, north - 26],
  ];
  blocks(context, 'Barrio de la Aduana', northBanks, 35711, 3,walks);
  const westernBanks: Pier[] = [
    [west - 44, south + 9], [west - 33, south - .31 * d],
    [west - 43, z + d * .18], [west - 26, z - d * .31], [west - 22, north + d * .14], [west - 27, north - 14],
  ];
  blocks(context, 'Cala Mayor', westernBanks, 37279, 2,walks);

  context.build('Nuestra Señora de la Marea', b => {
    const f = new Frame(b, x - 19, 0, north - 89, .14);
    terrace(f, 21.3, 31.7, 37.6);
    chapel(f.at(-1.3,21.4,0));
    const next = random(581);
    for (let i=0;i<24;i++) {
      const p: Point = f.p((i % 2 ? 1 : -1) * (12.81 + next() * 1.78), 21.34, (next() - .5) * 32);
      context.trees.add(...p, 6.4 + next() * 6.1, 2);
    }
  });
  return walks;
}
