// Vertical field of view, independent of resolution presets and their frame budget.
export const defaultFov = 76;
export const minFov = 60;
export const maxFov = 94;
const key = 'reflejo.fov.v1';

export function fieldOfView(value: number) {
  return Number.isFinite(value) ? Math.min(maxFov, Math.max(minFov, Math.round(value))) : defaultFov;
}

export function readFieldOfView() {
  try {
    const saved = localStorage.getItem(key);
    if (saved && /^\d{2}$/.test(saved)) return fieldOfView(Number(saved));
  } catch { /* Private browsing may disable storage. */ }
  return defaultFov;
}

export function saveFieldOfView(value: number) {
  const fov = fieldOfView(value);
  try { localStorage.setItem(key, String(fov)); } catch { /* Keep it for this session. */ }
  return fov;
}

export function walkingLens(value: number, portrait: boolean) {
  // Retain a little extra vertical room in a narrow portrait viewport.
  return portrait ? Math.min(98, value + 8) : value;
}

export function drivingLens(value: number, original: number) {
  // Respect the spring camera, rollover and cockpit speed offsets.
  return Math.min(98, original + (value - 68) * .65);
}

// Preserve each calibrated sight picture even at the widest player setting.
export function scopeLens(wide: number, calibrated: number, zoom: number, alignment: number) {
  return calibrated * zoom + (wide - calibrated) * (1 - alignment);
}
