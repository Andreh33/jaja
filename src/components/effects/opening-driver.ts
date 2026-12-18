import { crtProjection, type ScreenPoint } from './crt-projection';

/** This function runs in the head. It must not depend on React, an app chunk or page hydration. */
export function openingDriver(key: string, project: typeof crtProjection) {
  const html = document.documentElement;
  let stop: (() => void) | undefined;
  function play(force: boolean) {
    stop?.();
    if (!force && html.dataset.skipBrandOpening === 'true') return;
    if (location.pathname !== '/' || (!force && location.hash)) {
      html.dataset.skipBrandOpening = 'true';
      return;
    }
    if (force) delete html.dataset.skipBrandOpening;
    let closed = false,
      started = 0,
      raf = 0,
      firstLogoFrame = 0;
    html.dataset.brandOpening = 'loading';
    const controller = new AbortController();
    const options = { signal: controller.signal, passive: true };
    const animations: Animation[] = [];
    let root: HTMLElement | null = null,
      width = 0,
      height = 0;
    const finish = () => {
      if (closed) return;
      closed = true;
      if (root?.contains(document.activeElement))
        document.getElementById('main-content')?.focus({ preventScroll: true });
      html.dataset.skipBrandOpening = 'true';
      stop = undefined;
      delete html.dataset.brandOpening;
      cancelAnimationFrame(raf);
      clearTimeout(safety);
      controller.abort();
      for (const animation of animations) animation.cancel();
    };
    stop = finish;
    const safety = setTimeout(finish, 4200);
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' || e.key === 'Tab') finish();
      },
      options,
    );
    window.addEventListener('wheel', finish, options);
    window.addEventListener('touchmove', finish, options);
    window.addEventListener(
      'scroll',
      () => {
        if (scrollY > 5) finish();
      },
      options,
    );
    window.addEventListener('pagehide', finish, options);
    window.addEventListener('hashchange', finish, options);
    window.addEventListener('popstate', finish, options);
    window.addEventListener(
      'resize',
      () => {
        if (width && (Math.abs(innerWidth - width) > 5 || Math.abs(innerHeight - height) > 155)) finish();
      },
      options,
    );
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) finish();
      },
      options,
    );
    document.addEventListener(
      'click',
      (e) => {
        if (e.target instanceof Element && e.target.closest('[data-skip-intro]')) finish();
      },
      options,
    );
    function frame(time: number) {
      if (closed) return;
      if (location.pathname !== '/' || scrollY > 20 || document.hidden) {
        finish();
        return;
      }
      root = document.querySelector<HTMLElement>('[data-intro]');
      if (!root || !root.clientWidth || !root.clientHeight) {
        raf = requestAnimationFrame(frame);
        return;
      }
      if (!started) {
        width = innerWidth;
        height = innerHeight;
        try {
          sessionStorage.setItem(key, '1');
        } catch {
          /* No storage in private views. */
        }
        // The CSS ignition begins as soon as the server cover paints.
        const age = Number(root.getAnimations?.()[0]?.currentTime || 0);
        started = Math.max(1, time - Math.min(780, age));
      }
      const elapsed = time - started;
      const logoImage = root.querySelector('img');
      // Slow connections get enough time to read the logo. Missing images must never block the page.
      if (logoImage?.complete && logoImage.naturalWidth && !firstLogoFrame) firstLogoFrame = time;
      if (elapsed < 940 || (elapsed < 1550 && (!firstLogoFrame || time - firstLogoFrame < 390))) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const corners = Array.from(document.querySelectorAll<HTMLElement>('[data-crt-corner]'))
        .sort((a, b) => Number(a.dataset.crtCorner) - Number(b.dataset.crtCorner))
        .map((el) => {
          const { x, y } = el.getBoundingClientRect();
          return { x, y };
        });
      if (corners.length !== 4 && elapsed < 1300) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const screen = root.querySelector<HTMLElement>('[data-camera]');
      const backdrop = root.querySelector<HTMLElement>('[data-backdrop]');
      const mark = root.querySelector<HTMLElement>('[data-transfer]');
      const caption = root.querySelector<HTMLElement>('[data-motto]');
      if (!screen || !backdrop || !mark || !caption || typeof screen.animate !== 'function') {
        finish();
        return;
      }
      html.dataset.brandOpening = 'revealing';
      const w = root.clientWidth,
        h = root.clientHeight;
      const start: ScreenPoint[] = [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h },
      ];
      const usable =
        firstLogoFrame &&
        corners.length === 4 &&
        corners.every((q) => q.x >= -16 && q.x <= w + 16 && q.y >= 0) &&
        Math.min(...corners.map((q) => q.y)) < h - 96 &&
        project(w, h, corners);
      const duration = usable ? 990 : 450;
      const take = (el: HTMLElement, points: Keyframe[]) => {
        const a = el.animate(points, { duration, fill: 'forwards', easing: 'linear' });
        animations.push(a);
        return a;
      };
      try {
        const picture: Keyframe[] = [],
          logo: Keyframe[] = [];
        if (usable) {
          const hypot = (a: ScreenPoint, b: ScreenPoint) => Math.hypot(a.x - b.x, a.y - b.y);
          const targetWidth = (hypot(corners[0], corners[1]) + hypot(corners[2], corners[3])) * 0.5;
          const logoWidth = logoImage?.getBoundingClientRect().width || w * 0.45;
          const endScale = Math.min(1, (targetWidth * 0.445) / logoWidth);
          for (let index = 0; index <= 54; index++) {
            const t = index / 54,
              progress = Math.min(1, t / 0.825);
            const v = progress * progress * progress * (10 - 15 * progress + 6 * progress * progress);
            const m = start.map((q, i) => ({
              x: q.x + (corners[i].x - q.x) * v,
              y: q.y + (corners[i].y - q.y) * v,
            }));
            const scaleX = (hypot(m[0], m[1]) + hypot(m[2], m[3])) / (2 * w);
            const scaleY = (hypot(m[0], m[3]) + hypot(m[1], m[2])) / (2 * h);
            const target = 1 + (endScale - 1) * v;
            const dissolve = Math.max(0, Math.min(1, (t - 0.79) / 0.21));
            picture.push({
              offset: t,
              transform: project(w, h, m) || usable,
              opacity: 1 - dissolve * dissolve * (3 - 2 * dissolve),
            });
            logo.push({ offset: t, transform: 'scale(' + target / scaleX + ',' + target / scaleY + ')' });
          }
          take(mark, logo);
          take(caption, [{ opacity: 1, offset: 0 }, { opacity: 0, offset: 0.34 }, { opacity: 0 }]);
        }
        take(backdrop, [{ opacity: 1, offset: 0 }, { opacity: 0, offset: 0.78 }, { opacity: 0 }]);
        const flight = take(screen, usable ? picture : [{ opacity: 1 }, { opacity: 0 }]);
        flight.finished.then(finish, finish);
      } catch {
        finish();
      }
    }
    raf = requestAnimationFrame(frame);
  }
  window.addEventListener('latech:replay-intro', () => play(true));
  if (location.pathname === '/') play(false);
}

// Both functions are self-contained. Their parameters carry all data across the SSR boundary.
export function earlyOpening(key: string) {
  return `;if(typeof window!=="undefined"){(${openingDriver.toString()})(${JSON.stringify(key)},${crtProjection.toString()})}`;
}
