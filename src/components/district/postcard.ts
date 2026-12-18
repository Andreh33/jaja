import { SITE_URL } from '@/lib/seo';
import { shops, type Time, localTime } from './street';

export const cardUrl = (index: number) => SITE_URL + '/distrito#' + shops[index].id;

function lengthFit(ctx: CanvasRenderingContext2D, value: string, max: number, size: number) {
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'Arial';
  ctx.font = '700 ' + size + 'px ' + family + ',Arial,sans-serif';
  const shrink = Math.min(1, max / Math.max(1, ctx.measureText(value).width));
  ctx.font = '700 ' + Math.round(size * shrink) + 'px ' + family + ',Arial,sans-serif';
}

async function stamp(ctx: CanvasRenderingContext2D, url: string, x: number, y: number, extent: number) {
  // Integer module widths and a clear quiet zone keep the QR legible after JPEG encoding.
  const encoder = await import('qrcode');
  const { size, data } = encoder.create(url, { errorCorrectionLevel: 'M' }).modules;
  const cell = Math.floor(extent / (size + 8));
  const qrSize = (size + 8) * cell;
  const left = x + Math.round((extent - qrSize) / 2),
    top = y + Math.round((extent - qrSize) / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(left, top, qrSize, qrSize);
  ctx.fillStyle = '#070e1b';
  for (let row = 0; row < size; row++)
    for (let col = 0; col < size; col++) {
      if (data[row * size + col]) ctx.fillRect(left + (col + 4) * cell, top + (row + 4) * cell, cell, cell);
    }
}

// Read the frame before the first await. WebGL doesn't preserve the back buffer between frames.
export async function makePostcard(canvas: HTMLCanvasElement, index: number, phase: Time) {
  const shot = shops[index],
    clock = localTime(new Date());
  const vertical = canvas.width < canvas.height;
  const result = document.createElement('canvas');
  const width = (result.width = vertical ? 1080 : 1680),
    height = (result.height = vertical ? 1920 : 1200);
  const footer = vertical ? 286 : 242;
  const imageHeight = height - footer;
  const ctx = result.getContext('2d', { alpha: false })!;
  const scale = Math.max(width / canvas.width, imageHeight / canvas.height);
  const sw = width / scale,
    sh = imageHeight / scale;
  ctx.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, width, imageHeight);
  const page = String(index + 1).padStart(2, '0');
  const gradient = ctx.createLinearGradient(0, imageHeight, width, height);
  gradient.addColorStop(0, '#071323');
  gradient.addColorStop(1, '#0e2031');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, imageHeight, width, footer);
  const left = vertical ? 46 : 57;
  const gap = 10;
  const end = width - left;
  const stampSize = vertical ? 203 : 196;
  const space = end - stampSize - left - 58;
  const color = shot.glow;
  // The route meter matches the live district and highlights just the saved address.
  const track = (width - (shops.length - 1) * gap) / shops.length;
  for (let k = 0; k < shops.length; k++) {
    ctx.fillStyle = k === index ? color : '#27384a';
    ctx.fillRect(Math.round(k * (track + gap)), imageHeight, Math.round(track), 7);
  }
  ctx.fillStyle = color;
  ctx.font = '500 ' + (vertical ? 23 : 24) + 'px monospace';
  ctx.fillText('DISTRITO LATECH   /   ' + page + ' DE ' + shops.length, left, imageHeight + (vertical ? 65 : 55));
  ctx.fillStyle = '#f8fcff';
  lengthFit(ctx, shot.name, space, vertical ? 69 : 72);
  ctx.fillText(shot.name, left, imageHeight + (vertical ? 152 : 138));
  ctx.fillStyle = '#abc1cf';
  ctx.font = '500 ' + (vertical ? 25 : 24) + 'px Arial,sans-serif';
  const date = clock.day.split('-').reverse().join('.');
  ctx.fillText(phase + '   ·   ' + date + '   ·   serviciosonlineweb.com', left, imageHeight + (vertical ? 226 : 197));
  await stamp(ctx, cardUrl(index), end - stampSize, imageHeight + Math.floor((footer - stampSize) / 2), stampSize);
  return new Promise<Blob>((resolve, reject) =>
    result.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo guardar la postal.'))),
      'image/jpeg',
      0.957,
    ),
  );
}
