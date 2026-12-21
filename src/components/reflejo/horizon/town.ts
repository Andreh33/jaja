import { finish, random, tinted, type Pigment } from './batch';
import { Frame } from './frame';
import { awning, casing, jalousie, veranda } from './veranda';
import type { Orchard } from './trees';

const plaster = [
  0xe7dacc, 0xddd0b8, 0xf3e7d2, 0xd49d72, 0xeee3d2, 0xdaac77, 0xe8c095, 0xdbcec1,
  0xffecda, 0xb17358, 0xecdcb7, 0xb6b8ae, 0xd8b18f, 0xc3a087,
];
const roof = [0x994b37, 0xae6445, 0x9b593d, 0xb26844, 0x693c32, 0xbc7c51, 0x935539];
const shutters = [0x365450, 0x31515b, 0x273b3d, 0x754537, 0x4c6a5a, 0x75392e];
const wrought = 0x213435;
const reveal = 0x493e34;
const limestone = 0xd8c6a8;
const roles = [0, 1, 2, 3];
const pigments = [0xdac6a0,0x40554b,0x983b29,0x574232,0x947d5b];
const pick = <T>(next: () => number, choices: T[]) => choices[Math.floor(next() * choices.length)];

export function pitched(f: Frame, width: number, height: number, depth: number, rise: number, ink: Pigment,
                        gable: number, hip = 1.4) {
  const x = width * .5 + .21, z = depth * .5 + .24, high = height + rise;
  const ridge = Math.max(.18, x - hip);
  f.box(0, height - .08, 0, width + .32, .19, depth + .38, 0x584638, finish.metal);
  for (const i of [-1, 1]) {
    f.quad([-x,height,z*i], [x,height,z*i], [ridge,high,0], [-ridge,high,0], ink, finish.tile, .81);
    if (hip > .2) f.tri([x*i,height,z], [x*i,height,-z], [ridge*i,high,0], ink, finish.tile);
    else f.tri([x*i,height,z], [x*i,height,-z], [ridge*i,high,0], gable);
  }
  f.beam([-ridge,high,0],[ridge,high,0],.115,ink,finish.tile);
}

function facade(f: Frame, floors: number, width: number, height: number, z: number, ink: number,
                next: () => number, near: boolean, compact: boolean) {
  const count = Math.max(2, Math.floor(width / 2.67));
  const dx = width / count;
  const dy = height / floors;
  const balconyFloor = near && floors > 1 && next() < .72 ? Math.min(floors - 1, 1 + Math.floor(next() * 2)) : -1;
  const seed = Math.abs(Math.round(f.x*331.31+f.z*793.19));
  const decor = random(seed);
  const pair = next() < .54;
  const frame = tinted(limestone,.73+.41*decor());
  const curtain = pick(decor,pigments);
  const stone = decor()<.69?frame:tinted(ink,.94);
  const cornices = near && decor()<.57;
  const shade = decor();
  const bar = near && decor()<.48;
  const hPanel=1.49+.51*decor();
  const repaint=near && decor()<.59;
  const shadeFloor = near && floors>1?(balconyFloor<0?1:balconyFloor):-1;
  const door = Math.floor(next() * count);
  const blind = next() < .42;
  for (let j = 0; j < floors; j++) {
    const b = j * dy;
    const balconyHere = j === shadeFloor;
    if(j>0 && cornices) {
      f.panel(0,b-.019,z+.049,width,.134,limestone);
      f.b.near(()=>f.panel(0,b-.111,z+.051,width,.073,tinted(ink,.76),finish.shade));
    }
    for (let i = 0; i < count; i++) {
      const x = dx * (i + .5) - width * .5;
      const front = !j && i === door;
      const wide = !j && !front && bar;
      const w = Math.min(wide?2.36:1.55, dx * (wide ? .716 : front ? .52 : pair ? .403 : .454));
      const h = Math.min(dy - .487, front ? 2.427 : wide?2.067:balconyHere ? 2.21 : hPanel);
      const y = b + h * .5 + (front || balconyHere ? .14 : wide?.364:.587);
      const lit = next() < .43;
      f.panel(x, y, z + .016, w + .2, h + .23, reveal, finish.shade);
      f.panel(x, y, z + .041, w, h, front ? ink : 0x374852, front ? finish.timber : lit||wide ? finish.room : finish.glass);
      if (!near) {
        f.panel(x, y + h*.18, z + .068, w, .074, limestone);
        f.panel(x, y, z + .067, .055, h, limestone);
        if (pair) {
          for (const side of [-1, 1]) f.panel(x + side * (.74 * w + .12), y, z + .059, w * .44, h + .12, ink);
        }
        continue;
      }
      f.b.near(()=>casing(f.at(x,y,z),w,h,stone,front,compact));
      if (!front) {
        f.panel(x, y, z + .067, .055, h, limestone);
        f.panel(x, y + h * .21, z + .066, w, .054, limestone);
        if (blind && next() < .8) {
          const amount = .22 + next() * .57;
          if(!wide)f.panel(x,y+h*(.5-amount*.5),z+.087,w,h*amount,curtain,finish.louvers);
        } else if (pair && !wide) {
          jalousie(f.at(0,0,z),x,y,w,h,ink,decor()<.41);
        }
        if (!balconyHere) {
          f.b.near(()=>f.box(x,y-h*.5-.084,z+.145,w+.427,.11,.364,limestone));
          if(wide && !compact) {
            for(const sign of [-1,1])f.b.near(()=>f.panel(x+w*.281*sign,y,z+.077,.047,h,ink));
          }
        }
      } else {
        f.panel(x, y + h * .27, z + .08, w * .68, h * .24, 0x294147, lit ? finish.room : finish.glass);
      }
    }
    if (balconyHere) veranda(f.at(0,b+.088,z),width-.739,compact,shade,seed);
    if (!j && bar) {
      awning(f.at(0,2.822,z+.23),width-.779,curtain,1.53,compact);
      f.b.near(()=>{
        for(const s of [-1,1]){
          const x = (width*.5-.675)*s;
          const sign = f.at(x,1.31,z+.366);
          sign.panel(0,0,0,.49,.79,ink);
          for(let t=0;t<4;t++)sign.panel(0,.189-t*.127,.012,.27-.023*t,.017,limestone);
        }
      });
    }
  }
  if(repaint) {
    for(const s of [-1,1]) f.panel((width*.5-.153)*s,height*.5,z+.013,.298,height,frame);
  }
}

export function townhouse(f: Frame, width: number, depth: number, floors: number,
                          seed: number, near: boolean, compact: boolean) {
  const next = random(seed);
  const tone = pick(next, plaster), trim = pick(next, shutters);
  const copper = pick(next, roof);
  const form = pick(next, roles);
  const height = floors * (2.78 + next() * .46);
  f.box(0, height * .5 - .61, 0, width, height + 1.22, depth, tone, finish.plaster, .44);
  f.box(0, height - .21, 0, width + .16, .19, depth + .19, limestone);
  facade(f, floors, width, height, depth * .5, trim, next, near, compact);
  if (near) {
    f.panel(0, .34, depth * .5 + .008, width, .68, tinted(tone, .61), finish.masonry);
    f.b.near(()=>{
      f.panel(0,.704,depth*.5+.011,width,.075,tinted(tone,.749));
      f.panel(0,.144,depth*.5+.012,width,.288,tinted(tone,.36),finish.shade,.25);
    });
    f.panel(0, height - .45, depth * .5 + .01, width, .31, tinted(tone, .51), finish.shade);
    if (next() < .61) {
      const x = (width * .5 - .32) * (next() < .5 ? -1 : 1);
      const z = depth * .5 + .12;
      f.beam([x,.32,z],[x,height-.05,z],.074,trim);
    }
  }
  if (form === 0) {
    f.box(0, height + .07, 0, width + .25, .16, depth + .32, 0x907566, finish.tile);
    for (const s of [-1, 1]) {
      f.box(0, height + .33, s * depth * .5, width, .5, .15, tone);
      f.box(s * width * .5, height + .33, 0, .15, .5, depth, tone);
    }
    f.box(width * .21, height + 1.04, -depth * .21, width * .36, 2.08, depth * .32, tone);
    f.box(width * .21, height + 2.12, -depth * .21, width * .39, .18, depth * .35, limestone);
  } else {
    pitched(f, width, height, depth, 1.06 + .85 * next(), copper, tone, form < 2 ? .03 : 2);
    if (next() < .61) {
      const x = (next() - .5) * width * .81;
      f.box(x, height + .96, -.4, .58, 2.42, .69, tone);
      f.box(x, height + 2.16, -.4, .77, .14, .91, copper, finish.tile);
    }
  }
  if (near && next() < .73) {
    const x = width * .29;
    f.beam([x,height,.3],[x,height+3.46,.3],.038,wrought);
    f.beam([x-.8,height+3.2,.3],[x+.8,height+3.2,.3],.035,wrought);
    for (const side of [-.65, 0, .65]) f.beam([x+side,height+3.2,-.18],[x+side,height+3.2,.76],.029,wrought);
  }
}

export function promenade(f: Frame, width: number, next: () => number, trees: Orchard) {
  f.box(0, -2.02, -2.86, width, 4.02, 5.72, 0x756850, finish.masonry, .37);
  f.box(0, .07, -2.86, width, .15, 5.84, 0xae9b81, finish.masonry);
  f.box(0, .24, .02, width, .28, .52, 0xcdbea1, finish.masonry);
  f.panel(0, -.68, .02, width, .45, 0x575844, finish.masonry, .37);
  for (let i = -width * .5 + 2; i < width * .5 - 1; i += 4.92) {
    const bollard = f.at(i, .34, 0);
    bollard.beam([0,0,0],[0,.32,0],.114,wrought,finish.metal,.16,7,true);
    if (next() < .63) {
      f.beam([i,-1,.17],[i,-.12,.17],.14,wrought);
      f.beam([i-.13,-1,.17],[i-.13,-.12,.17],.14,wrought);
    }
  }
  for (let i = -width * .5 + 4; i < width * .5 - 2; i += 13.95) {
    const pole = f.at(i, .15, -.96);
    pole.beam([0,0,0],[0,4.59,0],.095,wrought,finish.metal,.065,6);
    pole.beam([0,4.59,0],[0,4.76,.83],.062,wrought);
    pole.box(0,4.72,.89,.34,.15,.67,wrought,finish.metal);
    pole.box(0,4.6,.89,.31,.11,.61,0xffcb76,finish.bulb);
    if (next() < .7) {
      const p = f.p(i + 2, .08, -2.08);
      const height=5.4+next()*3;
      const variety=next();
      trees.street(...p, height, variety>.8 ? 'palm' : variety>.6 ? 'cypress' : 'orange');
    }
  }
}
