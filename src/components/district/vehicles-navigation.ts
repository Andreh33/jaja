import type { CanvasTexture, Group } from 'three';
import { shops, wrap, block, parkingOffset } from './street';
import type { Workshop } from './studio';

// Both the street and the camera move on the first approach. Measuring
// the offset of the car against the street keeps the map in sync at stops.
export function navigation(distance: number, carX: number) {
  const stop = Math.ceil((distance - 0.0001) / block);
  const gap = Math.max(0, stop * block + parkingOffset - distance - carX);
  return { index: wrap(stop), gap: Math.round(gap * 4) / 4 };
}

function diagram(ctx: CanvasRenderingContext2D, index: number, gap: number) {
  const pos = 251;
  const x = 172;
  // Symmetric road, cobbled pavements and the three nearest shopfronts.
  ctx.fillStyle = '#0b1c2a';
  ctx.fillRect(0, 0, 640, 364);
  ctx.fillStyle = '#34495c';
  ctx.fillRect(x - 53, 0, 106, 364);
  ctx.fillStyle = '#43596b';
  ctx.fillRect(x - 48, 0, 96, 364);
  ctx.fillStyle = '#758ea7';
  for (let i = -1; i < 9; i++) ctx.fillRect(x + 12, i * 53 + ((gap * 10) % 53), 3, 28);
  const y = pos - gap * 10;
  for (let j = -1; j < 4; j++) {
    const shop = shops[wrap(index + j)],
      cy = y - 10 * j * block;
    ctx.fillStyle = j === 0 ? shop.glow : '#2a445b';
    ctx.fillRect(12, cy - 53, 92, 106);
    ctx.fillStyle = j === 0 ? '#142230' : '#9ab5d1';
    ctx.font = 'bold 34px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(String(wrap(index + j) + 1).padStart(2, '0'), 58, cy + 13);
    ctx.fillStyle = '#1f354a';
    ctx.fillRect(x + 66, cy - 62, 69, 55);
    ctx.fillRect(x + 66, cy - 1, 69, 43);
  }
  ctx.strokeStyle = '#074684';
  ctx.lineWidth = 28;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 15, 366);
  ctx.lineTo(x - 15, y);
  ctx.lineTo(99, y);
  ctx.stroke();
  ctx.strokeStyle = '#56bcff';
  ctx.lineWidth = 15;
  ctx.stroke();
  ctx.fillStyle = '#da482c';
  ctx.beginPath();
  ctx.arc(103, y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffdad3';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(x - 15, pos - 30);
  ctx.lineTo(x + 7, pos + 24);
  ctx.lineTo(x - 15, pos + 14);
  ctx.lineTo(x - 37, pos + 24);
  ctx.closePath();
  ctx.fill();
  const shop = shops[index];
  ctx.fillStyle = '#112437';
  ctx.fillRect(317, 0, 323, 364);
  ctx.fillStyle = shop.glow;
  ctx.fillRect(317, 0, 6, 364);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#adcae0';
  ctx.font = '500 23px Arial';
  ctx.fillText('DISTRITO LATECH', 346, 48);
  ctx.strokeStyle = '#7faed8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(573, 15, 46, 46, 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(586, 28);
  ctx.lineTo(606, 48);
  ctx.moveTo(606, 28);
  ctx.lineTo(586, 48);
  ctx.stroke();
  ctx.fillStyle = '#f2f7ff';
  ctx.font = 'bold 44px Arial';
  ctx.fillText(shop.sign, 346, 118, 270);
  ctx.fillStyle = shop.glow;
  ctx.font = 'bold 53px Arial';
  ctx.fillText(gap < 0.5 ? 'Llegada' : Math.round(gap) + ' m', 346, 194, 263);
  ctx.fillStyle = '#3c576e';
  ctx.fillRect(346, 233, 260, 3);
  ctx.fillStyle = '#b8d7f0';
  ctx.font = '500 23px Arial';
  ctx.fillText('A CONTINUACIÓN', 346, 277);
  ctx.fillStyle = '#f4f9ff';
  ctx.font = 'bold 32px Arial';
  ctx.fillText(shops[wrap(index + 1)].sign, 346, 324, 268);
}

export function navigatorPanel(
  s: Workshop,
  world: Group,
  texture: CanvasTexture,
  golf: boolean,
  home: (ctx: CanvasRenderingContext2D) => void,
) {
  const ctx = texture.image?.getContext('2d');
  if (!ctx) return;
  const road = world.userData.gear === 'D';
  let map = road;
  const dealership = shops.findIndex((shop) => shop.id === 'autos-rs-montijo');
  const school = shops.findIndex((shop) => shop.id === 'autoescuela-agora');
  let previous = -1,
    previousGap = -1;
  const tick = () => {
    if (!map) return;
    const { index, gap } = road
      ? navigation(s.distance.value, world.parent?.position.x ?? 0)
      : { index: golf ? school : dealership, gap: 0 };
    if (index === previous && gap === previousGap) return;
    previous = index;
    previousGap = gap;
    diagram(ctx, index, gap);
    texture.needsUpdate = true;
  };
  return {
    tick,
    toggle: () => {
      map = !map;
      if (map) {
        previous = -1;
        tick();
      } else {
        home(ctx);
        texture.needsUpdate = true;
      }
    },
  };
}
