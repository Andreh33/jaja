import { useEffect, useRef } from 'react';
import * as T from 'three';
import { build } from './model';
import type { Design } from './plan';
export default function Preview({ plan, cut }: { plan: Design; cut: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null),
    orbit = useRef({ angle: -0.52, pitch: 0.8, zoom: 1 });
  useEffect(() => {
    const canvas = ref.current!,
      state = orbit.current;
    const gfx = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    gfx.setPixelRatio(Math.min(2, window.devicePixelRatio));
    gfx.shadowMap.enabled = true;
    gfx.shadowMap.type = T.PCFShadowMap;
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100),
      sun = new T.DirectionalLight(0xffefd7, 2.24);
    sun.position.set(17, 17, 12);
    sun.target.position.set(9, 0, 6);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.1, far: 60 });
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.018;
    const model = build(plan, cut);
    scene.add(model.root, sun, sun.target, new T.HemisphereLight(0xfffffa, 0xded7c7, 1.64));
    function resize() {
      const w = Math.max(canvas.clientWidth, 1),
        h = Math.max(canvas.clientHeight, 1),
        aspect = w / h,
        s = Math.max(10.36, 12.7 / aspect);
      Object.assign(camera, { top: s, bottom: -s, left: -s * aspect, right: s * aspect });
      gfx.setSize(w, h, false);
    }
    const watcher = new ResizeObserver(resize);
    watcher.observe(canvas);
    resize();
    let frame = 0,
      last = -100;
    function draw(t: number) {
      frame = requestAnimationFrame(draw);
      if (t - last < 29) return;
      last = t;
      for (const pet of model.pets) pet.tick(t / 1000);
      camera.zoom = state.zoom;
      camera.updateProjectionMatrix();
      const r = 26 * Math.cos(state.pitch);
      camera.position.set(
        9 + r * Math.sin(state.angle),
        1 + 26 * Math.sin(state.pitch),
        6 + r * Math.cos(state.angle),
      );
      camera.lookAt(9, 0.7, 6);
      gfx.render(scene, camera);
    }
    draw(0);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      model.dispose();
      sun.shadow.dispose();
      gfx.dispose();
    };
  }, [plan, cut]);
  const zoom = (s: number) => {
    orbit.current.zoom = Math.max(0.6, Math.min(3, orbit.current.zoom * s));
  };
  return (
    <>
      <canvas
        ref={ref}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            orbit.current.angle -= e.movementX * 0.01;
            orbit.current.pitch = T.MathUtils.clamp(orbit.current.pitch + e.movementY * 0.01, 0.09, 1.55);
          }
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
