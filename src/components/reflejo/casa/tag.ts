import * as T from 'three';
export function nameTag(root: T.Group, text: string, height: number) {
  if (!text.trim() || typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 120;
  const c = canvas.getContext('2d');
  if (!c) return;
  c.font = '600 64px system-ui';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = Math.min(752, c.measureText(text).width + 86);
  c.fillStyle = '#10262ddd';
  c.beginPath();
  c.roundRect(384 - w / 2, 4, w, 108, 53);
  c.fill();
  c.fillStyle = '#fff5de';
  c.fillText(text, 384, 57, 665);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
  const sprite = new T.Sprite(mat);
  sprite.position.y = height;
  const size = height < 0.4 ? 0.53 : height < 0.7 ? 0.81 : 1;
  sprite.scale.set(1.13 * size, 0.177 * size, 1);
  root.add(sprite);
  return () => {
    mat.dispose();
    map.dispose();
  };
}
