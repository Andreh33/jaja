export const cranes = {
  oeste: { x: -47.01, z: 102.64, turn: 1, console: { x: -39.63, z: 105.61 } },
  este: { x: 37.32, z: 76.32, turn: -1, console: { x: 29.94, z: 73.35 } },
} as const;

export type CraneId = keyof typeof cranes;
export type CraneInput = Partial<Record<CraneId, { yaw: number; lift: number }>>;
// Both jibs work over the quay, clear of the ±25 m traffic lanes.
// Centres at neutral: oeste (-30.11, 4.50, 102.64), este (20.42, 4.50, 76.32).
// The eye lifts from 2.90 m to 6.30 m. A 103° sweep traverses 30.42 m
// over the yard. Ground.motionBounds covers the complete turning circle.
export const craneTravel = { turn: 0.9, down: 1.6, up: 1.8, radius: 16.9, eye: 4.5 };
