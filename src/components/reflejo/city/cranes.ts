export const cranes={
  oeste:{x:-47.01,z:102.64,turn:1,console:{x:-39.25,z:105.61}},
  este:{x:37.32,z:76.32,turn:-1,console:{x:29.56,z:73.35}},
} as const;

export type CraneId=keyof typeof cranes;
export type CraneInput=Partial<Record<CraneId,{yaw:number;lift:number}>>;
export const craneTravel={turn:.12,down:1.6,up:1.8,radius:13.71,eye:4.5};
