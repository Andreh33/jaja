import * as T from 'three';
import { cabLights } from './fenfe-lights';
import { Frame, p, sides, type Paint } from './city/kit';
import { lines, timetable, stationHands } from './metro-tags';
import type { Ground } from './ground';
import { tunnelLevel } from './geography';

const slate: Paint = ['slate', '#242830'],
  lamp: Paint = ['light', '#ffc092'];
// Local +X follows the train away from Central. The old buffers now support
// the signal cabinets. Keep the four portals clear all the way to the end.
export function bore(g: Frame) {
  g.box(29.85, -0.13, 0, 60, 0.26, 6.1, p.shadow, { map: 'granito' });
  g.box(29.85, 5.08, 0, 60, 0.3, 6.1, slate);
  g.box(59.77, 2.44, 0, 0.24, 5.02, 6.05, slate);
  for (const side of sides) {
    g.box(29.86, 2.5, side * 3, 60, 5, 0.25, slate, { map: 'ladrillo' });
    g.box(29.86, 4.43, side * 2.52, 60, 0.24, 1.44, p.coal, { rx: 0.77 * side });
    g.box(29.86, 0.19, side * 0.838, 60, 0.162, 0.13, p.zinc);
    g.box(29.86, 0.1, side * 2.43, 60, 0.2, 0.96, p.slate);
    for (const h of [1.01, 1.18, 1.35]) g.box(29.86, h, side * 2.81, 60, 0.078, 0.078, p.iron);
    for (let n = 0; n < 12; n++) {
      const x = n * 5 + 0.05;
      g.box(x, 1.92, side * 2.81, 0.22, 3.84, 0.21, p.steel);
      g.box(x, 4.33, side * 2.408, 0.22, 0.21, 1.61, p.steel, { rx: side * 0.8 });
      if (n % 2 === 0) {
        g.box(x, 2.41, side * 2.71, 0.37, 0.31, 0.22, p.rubber);
        g.box(x, 2.41, side * 2.58, 0.29, 0.135, 0.064, lamp);
        g.box(x, 1.63, side * 2.67, 0.08, 0.23, 0.09, p.sun);
      }
    }
    g.box(-0.34, 2.32, side * 3.13, 0.53, 4.72, 0.47, p.limestone, { map: 'losa' });
    g.box(-0.41, 4.76, side * 2.58, 0.56, 0.47, 1.64, p.limestone, { rx: side * 0.72 });
    for (let j = 0; j < 7; j++)
      g.box(-0.67, 0.38 + j * 0.4, side * 3.13, 0.064, 0.186, 0.48, j % 2 ? p.shadow : p.sun);
  }
  for (let n = 0; n < 12; n++) g.box(n * 5 + 0.05, 4.78, 0, 0.21, 0.23, 3.98, p.steel);
  for (let n = 0; n < 80; n++) g.box(n * 0.75 + 0.25, 0.069, 0, 0.25, 0.109, 2.78, p.timber);
  g.box(-0.32, 5.07, 0, 0.73, 0.45, 4.47, p.limestone);
  g.box(-0.32, 2.53, 3.63, 0.37, 1.2, 0.514, p.rubber);
  g.box(-0.34, 1.04, 3.63, 0.13, 2.05, 0.14, p.steel);
}
export function boreFixtures(ground: Ground) {
  const f = new Frame({ parts: [], places: [] });
  for (const line of lines)
    for (const d of sides) {
      const g = f.at(75 * d, tunnelLevel, line.z, d > 0 ? 0 : 2);
      g.box(29.85, -0.13, 0, 60, 0.26, 6.1, p.shadow, { fixed: true });
      g.box(29.85, 5.08, 0, 60, 0.3, 6.1, p.coal, { fixed: true });
      g.box(59.77, 2.44, 0, 0.24, 5.02, 6.05, p.coal, { fixed: true });
      for (const s of sides) {
        g.box(29.86, 2.5, s * 3, 60, 5, 0.25, p.coal, { fixed: true });
        g.box(29.86, 0.1, s * 2.43, 60, 0.2, 0.96, p.slate, { fixed: true });
        g.box(29.86, 0.19, s * 0.838, 60, 0.162, 0.13, p.iron, { fixed: true });
      }
    }
  return ground.fixtures(f.city.parts);
}
function panels(root: T.Group, ground: Ground) {
  const geometry = new T.PlaneGeometry(5.73, 0.716);
  const clock = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const pad = (n: number) => String(n).padStart(2, '0');
  const hands = ground.pieces.filter(({ part }) => stationHands.has(part));
  let last = -1;
  const displays = lines.map((line, i) => {
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false });
    const boards = ground.pieces
      .filter((o) => o.part.y < 0 && o.part.text?.startsWith(i + 1 + '    '))
      .map((host) => {
        const mesh = new T.Mesh(geometry, mat);
        const { x, y, z } = host.part;
        mesh.position.set(x, y, z + 0.123);
        root.add(mesh);
        return { mesh, host };
      });
    return {
      map,
      mat,
      boards,
      draw(epochMs: number) {
        const { here, seconds, arrival } = timetable(epochMs, i);
        ctx.fillStyle = '#061316';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = here ? '#7decba' : '#ffb441';
        ctx.fillRect(0, 0, 122, 128);
        ctx.font = 'bold 77px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#08171a';
        ctx.fillText('0' + (i + 1), 61, 69);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ece9dd';
        ctx.font = 'bold 46px Arial';
        ctx.fillText('MD  MONTIJO  ' + (line.direction > 0 ? '→' : '←'), 154, 42, 358);
        ctx.fillStyle = '#9cbec1';
        ctx.font = 'bold 33px Arial';
        ctx.fillText('LLEGADA   ' + clock.format(arrival), 156, 95);
        ctx.fillStyle = here ? '#7decba' : '#ffb441';
        ctx.font = 'bold 30px Arial';
        ctx.fillText(here ? 'SALIDA' : seconds <= 20 ? 'ENTRANDO' : 'PRÓXIMO', 549, 67, 177);
        ctx.font = 'bold 79px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60), 997, 70);
        map.needsUpdate = true;
      },
    };
  });
  return {
    update(ms: number) {
      const sec = Math.floor(ms / 1000);
      if (sec !== last && hands.length) {
        const [h, m, s] = clock.format(ms).split(':').map(Number);
        const madrid = (h % 12) * 3600 + m * 60 + s;
        // The mechanism pass reads these phases after the train update.
        // Both sides of the physical clock share the timetable's time zone.
        for (const { part } of hands) if (part.motion) part.motion.phase = madrid * stationHands.get(part)!;
      }
      for (const panel of displays)
        if (panel) {
          for (const { mesh, host } of panel.boards) mesh.visible = !host.dead;
          if (last !== sec) panel.draw(ms);
        }
      last = sec;
    },
    dispose() {
      geometry.dispose();
      for (const panel of displays)
        if (panel) {
          panel.map.dispose();
          panel.mat.dispose();
        }
    },
  };
}

export function railLights(scene: T.Scene, ground: Ground) {
  const root = new T.Group();
  root.name = 'Media Distancia · señales y testeros';
  const boards = panels(root, ground);
  const curtain = new T.PlaneGeometry(5.75, 4.91);
  const shadow = new T.MeshBasicMaterial({
    color: 0x070c10,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const geometry = new T.SphereGeometry(1, 10, 7);
  const white = new T.MeshBasicMaterial({ color: 0xfff9dd, toneMapped: false });
  const red = new T.MeshBasicMaterial({ color: 0xff2818, toneMapped: false });
  const green = new T.MeshBasicMaterial({ color: 0x50ffab, toneMapped: false });
  const dim = new T.MeshBasicMaterial({ color: 0x151625 });
  const trains = lines.map((line) =>
    sides.map((side) => {
      const head = new T.Group();
      head.position.set(0, tunnelLevel, line.z);
      const lens = (parent: T.Group, x: number, y: number, z: number, r: number) => {
        const m = new T.Mesh(geometry, white);
        m.scale.set(0.045, r, r);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
      };
      root.add(head);
      const cab = cabLights(head, side);
      const stop = lens(root, side * 74.467, tunnelLevel + 2.81, line.z + 3.63 * side, 0.135);
      const go = lens(root, side * 74.467, tunnelLevel + 2.31, line.z + 3.63 * side, 0.135);
      const mask = new T.Mesh(curtain, shadow.clone());
      mask.rotation.y = (-side * Math.PI) / 2;
      mask.position.set(side * 76.28, tunnelLevel + 2.46, line.z);
      root.add(mask);
      return { head, side, cab, stop, go, mask };
    }),
  );
  root.visible = false;
  scene.add(root);
  return {
    root,
    boards: boards.update,
    update(index: number, x: number, heading: number, stage: number, eye: { x: number; z: number }) {
      for (const { head, side, cab, stop, go, mask } of trains[index]) {
        head.position.x = x;
        const distance = Math.hypot(eye.x - mask.position.x, eye.z - mask.position.z);
        const fade = T.MathUtils.smoothstep(distance, 2, 9) * T.MathUtils.smoothstep(Math.abs(x), 100, 105.6);
        mask.material.opacity = fade;
        mask.visible = fade > 0;
        head.visible = stage !== 4 && fade < 1;
        const front = side === heading;
        cab.update(heading);
        const clear = (front && (stage === 2 || stage === 3)) || (!front && stage === 5);
        stop.material = clear ? dim : red;
        go.material = clear ? green : dim;
      }
    },
    dispose() {
      root.removeFromParent();
      boards.dispose();
      curtain.dispose();
      shadow.dispose();
      for (const train of trains)
        for (const { mask, cab } of train) {
          mask.material.dispose();
          cab.dispose();
        }
      geometry.dispose();
      for (const m of [white, red, green, dim]) m.dispose();
    },
  };
}
