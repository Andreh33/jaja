import { useEffect, useRef } from 'react';
import * as T from 'three';
import { build } from './model';
import type { Design } from './plan';
export default function Preview({ plan, cut, high }: { plan: Design; cut: boolean; high: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null),
    contacts = useRef(new Map<number, { x: number; y: number }>()),
    orbit = useRef({ angle: -0.52, pitch: 0.8, zoom: 1 });
  useEffect(() => {
    const canvas = ref.current!,
      state = orbit.current;
    const gfx = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    gfx.setPixelRatio(Math.min(navigator.maxTouchPoints ? 1.45 : 2, window.devicePixelRatio));
    gfx.toneMapping = T.ACESFilmicToneMapping;
    gfx.toneMappingExposure = 1.08;
    gfx.shadowMap.enabled = true;
    gfx.shadowMap.type = T.PCFShadowMap;
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100),
      sun = new T.DirectionalLight(0xffefd7, 2.24);
    sun.position.set(17, 17, 12);
    sun.target.position.set(9, 0, 6);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.1, far: 60 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.018;
    const model = build(plan, cut, undefined, high);
    const activeTouches = contacts.current;
    const centreZ = high && cut ? 8 : 6,
      centreY = plan.upper && !cut ? 2.45 : 0.7;
    scene.add(model.root, sun, sun.target, new T.HemisphereLight(0xfffffa, 0xded7c7, 1.64));
    function resize() {
      const w = Math.max(canvas.clientWidth, 1),
        h = Math.max(canvas.clientHeight, 1),
        aspect = w / h,
        s = Math.max(high && cut ? 8.2 : 10.1, 11.6 / aspect);
      Object.assign(camera, { top: s, bottom: -s, left: -s * aspect, right: s * aspect });
      gfx.setSize(w, h, false);
    }
    const watcher = new ResizeObserver(resize);
    watcher.observe(canvas);
    resize();
    let frame = 0,
      last = -100,
      previous = '';
    function draw(t: number) {
      frame = requestAnimationFrame(draw);
      if (t - last < 29) return;
      const signature = [state.angle, state.pitch, state.zoom, canvas.width, canvas.height].join('/');
      if (!model.pets.length && signature === previous) return;
      previous = signature;
      last = t;
      for (const pet of model.pets) pet.tick(t / 1000);
      camera.zoom = state.zoom;
      camera.updateProjectionMatrix();
      const r = 26 * Math.cos(state.pitch);
      camera.position.set(
        9 + r * Math.sin(state.angle),
        centreY + 0.3 + 26 * Math.sin(state.pitch),
        centreZ + r * Math.cos(state.angle),
      );
      camera.lookAt(9, centreY, centreZ);
      gfx.render(scene, camera);
    }
    draw(0);
    return () => {
      cancelAnimationFrame(frame);
      activeTouches.clear();
      watcher.disconnect();
      model.dispose();
      sun.shadow.dispose();
      gfx.dispose();
    };
  }, [plan, cut, high]);
  const zoom = (s: number) => {
    orbit.current.zoom = Math.max(0.6, Math.min(3, orbit.current.zoom * s));
  };
  return (
    <>
      <canvas
        ref={ref}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          contacts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onLostPointerCapture={(e) => contacts.current.delete(e.pointerId)}
        onPointerCancel={(e) => contacts.current.delete(e.pointerId)}
        onPointerMove={(e) => {
          const point = contacts.current.get(e.pointerId);
          if (!point || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const other = [...contacts.current.values()].find((p) => p !== point);
          if (other) {
            const old = Math.hypot(point.x - other.x, point.y - other.y);
            if (old > 8) zoom(Math.hypot(e.clientX - other.x, e.clientY - other.y) / old);
          } else {
            orbit.current.angle -= (e.clientX - point.x) * 0.01;
            orbit.current.pitch = T.MathUtils.clamp(
              orbit.current.pitch + (e.clientY - point.y) * 0.01,
              0.09,
              1.55,
            );
          }
          point.x = e.clientX;
          point.y = e.clientY;
        }}
        onWheel={(e) => zoom(e.deltaY > 0 ? 0.9 : 1.1)}
      />
      <aside>
        <button aria-label="Alejar" onClick={() => zoom(0.84)}>
          −
        </button>
        <button aria-label="Acercar" onClick={() => zoom(1.2)}>
          +
        </button>
      </aside>
    </>
  );
}
