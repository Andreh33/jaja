// Shared by the authoritative launch, blasts and their local visual reconstruction.
// Scale horizontal travel, keeping gravity and time aloft unchanged.
export const blastScale = 1.2;
export const throwScale = 1.2;
export function propel(v: { x:number; z:number }) {
  v.x *= throwScale;
  v.z *= throwScale;
}
export function pulseRadius(charge:number) {
  return (1.08+charge*4.06)*blastScale;
}
