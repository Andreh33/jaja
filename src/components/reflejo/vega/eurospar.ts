import { paintBar } from '../road-wear';
import type * as T from 'three';
import type { Valley } from './data';
import type { Part } from '../city';
import { Yard } from './puebla';
import { lens, zinc, stone } from './avenidas-acabados';
import { bake, board, fixture, glazing, groupAt, macadam, slats, surveyed } from './mercoguadiana-kit';
import { parked, parkedSolids, pole, streetPoles, type Parked } from './eurospar-parking';

const axis = { x: 3069.52, z: 275.94, yaw: 1.4119926706370742 };
const white = 0xe7e6df, metal = 0xb8bfc1, trim = 0x757c80, navy = 0x32353e;
const cars: Parked[] = [
  [-20.25, 14.072, .062, 0xedece7], [5.4, 14.17, -.042, 0xe7e5df],
  [11.235, 14.112, 3.17, 0xeceae7, true], [26.91, 14.1, -.026, 0xdddeda],
  [9.47, 3.512, 1.56, 0xb9c7ce, true], [15.421, 3.436, -1.571, 0x2d3948],
  [21.72, 3.44, -1.586, 0xb4b8b8], [39.505, 3.97, 1.58, 0x6c2427],
  [39.47, 6.587, 1.54, 0xeeeef1, true], [39.647, 11.87, 1.57, 0x454954],
];
const poles = [[7.31,17.521,6.857],[9.985,16.371,8.678],[-23.142,16.36,6.91],[28.153,17.29,6.872],[42.437,8.115,7.44]];
const sides = [-1,1];
const rack = 8.315;

export function eurosparSolids(): Part[] {
  return [
    ...parkedSolids(axis, cars), ...streetPoles(axis, poles),
    fixture(axis, rack, 14.1, 2.441, 5.086, 2.658),
    fixture(axis, -19.79, 1.205, 4.837, 1.449, 2.116),
    ...[-28.739, -22.981].map(u => fixture(axis, u, 3.638, .208, .208, 4.843)),
    ...[1.32, 3.642, 5.964, 8.286].map(z => fixture(axis, 29.143, z, .093, .093, .896)),
  ];
}

function pine(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.fillStyle = '#117546';
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6f7ed';
  ctx.beginPath(); ctx.arc(x, y, radius * .803, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#117546';
  ctx.beginPath();
  for (const [u,v] of [[0,-.897],[.224,-.216],[.628,.374],[.122,.374],[.184,.906],[-.184,.906],[-.122,.374],[-.628,.374],[-.224,-.216]])
    ctx.lineTo(x + radius*u, y + radius*v);
  ctx.fill();
}

function warehouse(group: T.Group, f: Yard, w: number, h: number) {
  const edge = w*.5, roof = 8.455, seam = 3.917;
  // Retain the surveyed shell below the fascia including its damage mask.
  f.box(0, (roof+h)*.5, -13.164, w-.014, roof-h, 26.335, 0x9ca5ae, slats);
  f.box(0, 1.964, .097, w, 3.924, .217, white);
  f.box(0, (roof+seam)*.5, .234, w+.05, roof-seam, .391, 0x92a0b0, slats);
  f.box(0, roof, .207, w+.111, .126, .651, metal, zinc);
  f.box(0, seam, .269, w+.111, .127, .368, trim, zinc);
  f.box(0, .147, .155, w, .278, .161, 0xc3b9a2);
  for (let i=0;i<14;i++) f.panel(-edge+.4+i*4.371, 1.999, .211, .031, 3.858, 0xb7b5af);
  for (const s of sides) f.box(s*edge, 6.181, .227, .163, 4.687, .477, metal);
  for (let i=0;i<12;i++){
    const u=-26.97+i*4.884;
    f.rod([u,roof,.29],[u,roof+.552,1.26],.039,navy,zinc,.034,5);
    f.box(u,roof+.567,1.279,.487,.137,.251,trim,zinc);
    f.box(u,roof+.518,1.155,.347,.081,.017,0xffefcf,lens);
  }
  f.box(-1.61, 6.641, .502, 14.184, 1.873, .204, 0xdddcd5);
  board(group, -1.61, 6.046, .632, 14.071, 2.871, ctx => {
    ctx.fillStyle = '#f6f6ed'; ctx.fillRect(0,0,1024,160);
    ctx.fillStyle = '#b32133'; ctx.fillRect(8,8,878,144);
    ctx.fillStyle = '#fff'; ctx.font = 'italic bold 134px Arial';
    ctx.textAlign = 'center'; ctx.fillText('E U R O S P A R',447,129,823);
    pine(ctx,955,79,61);
    ctx.font = 'bold 57px Arial'; ctx.fillText('ALMACÉN AHORRO',505,230,610);
  });
  for (const x of [-25.87, 27.221]) {
    const glass = x < 0 ? 5.876 : 3.272;
    f.panel(x,1.987,.235,glass,3.862,0x354752,glazing);
    for(let i=0;i<=4;i++) f.box(x+glass*(i/4-.5),1.984,.284,.064,3.867,.109,trim,zinc);
    f.box(x,2.573,.282,glass,.066,.094,trim);
    if(x>0) {
      f.panel(x,1.348,.354,glass-.083,2.416,white);
      board(group,x,1.44,.376,2.917,2.166,ctx=>{
        ctx.fillStyle='#147e4a';
        ctx.save();ctx.translate(512,100);ctx.scale(3.018,1);pine(ctx,0,0,81);ctx.restore();
        ctx.fillStyle='#a91e28';ctx.textAlign='center';ctx.font='bold 59px Arial';ctx.fillText('S P A R',512,245,737);
      });
    }
  }
  f.box(-25.913,4.658,2.214,6.662,.292,4.196,trim,zinc);
  for(const x of [-28.739,-22.981])f.box(x,2.34,3.638,.198,4.6,.198,metal,zinc);
  f.box(-19.79,.891,1.205,4.837,1.738,1.449,0xb13437);
  for(let i=0;i<=4;i++)f.box(-22.15+i*1.181,1.005,1.91,.067,1.968,.08,metal,zinc);
  f.panel(-15.658,1.235,.226,2.317,2.463,0xc0c1be);
  f.box(-15.658,1.251,.25,.039,2.481,.057,trim);
}

function carts(f: Yard, mobile: boolean) {
  f.place(rack,14.1);
  f.box(0,2.577,0,2.484,.167,5.104,trim,zinc);
  f.box(0,2.491,0,2.479,.21,5.098,0xa0a5a9);
  for (const s of sides) for(const z of [-2.461,0,2.461]) {
    f.box(s*1.178,1.274,z,.076,2.469,.076,metal,zinc);
    f.box(s*1.178,.16,z,.147,.206,.151,navy);
  }
  for(const s of sides){
    f.box(s*1.178,.681,0,.057,.063,5.002,metal,zinc);
    f.box(s*1.178,1.238,0,.057,.063,5.002,metal,zinc);
  }
  for(const x of [-.727,0,.727])for(let i=0;i<10;i++){
    const z=2.19-i*.363;
    f.box(x,.487,z,.567,.146,.271,0x848682,zinc);
    f.box(x,1.049,z+.069,.628,.073,.092,0xecc63c);
    f.box(x,.85,z,.603,.042,.054,metal,zinc);
    for(const s of sides){
      const u=x+s*.265;
      f.rod([u,.277,z-.083],[u,1.058,z+.054],.017,metal,zinc,.017,4);
      if(!i||!mobile)f.rod([u-.037,.154,z],[u+.037,.154,z],.085,navy,0,.085,6);
    }
    if(i===0)for(let k=-3;k<=3;k++)f.box(x+k*.063,.684,z+.022,.014,.364,.014,metal,zinc);
  }
  f.place();
}

function lot(f: Yard, mobile: boolean) {
  f.ground([-31,0,43,0,43,18.5,-31,18.5],.046,0x918b82,macadam);
  f.box(0,.056,.592,58.47,.062,1.186,0xd1c7b4,stone);
  for(let i=0;i<=19;i++){
    const u=rack+(i-11.5)*2.831;
    if(u>29.22)continue;
    paintBar(f,u,.055,14.091,.102,5.368,white);
  }
  paintBar(f,2.137,.0565,11.413,51.984,.094,white);
  for(let i=0;i<5;i++)paintBar(f,39.423,.0545,2.668+i*2.634,5.348,.102,white);
  for(const z of [1.32,3.642,5.964,8.286]) {
    f.rod([29.143,.046,z],[29.143,.856,z],.066,navy,zinc,.051);
    f.rod([29.143,.854,z],[29.143,.912,z],.074,trim,zinc,.056);
  }
  for(const [x,z,h] of poles)pole(f,x,z,h,h>7);
  for(const car of cars)parked(f,car,mobile);
  carts(f,mobile);
}

export function eurospar(data: Valley, mobile: boolean, canopy: T.Texture): T.Group[] {
  const site = surveyed(data,38503,4054,2);
  if(!site)return [];
  const building = groupAt('EUROSPAR · Almacén Ahorro',site,site.id);
  const parking = groupAt('EUROSPAR · Aparcamiento',site);
  const f = new Yard(), yard = new Yard();
  warehouse(building,f,site.w,site.h);
  lot(yard,mobile);
  bake(building,f,[],canopy,mobile);
  bake(parking,yard,[],canopy,mobile);
  return [building, parking];
}
