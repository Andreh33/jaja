import type {Part} from './city';

export const lines=[
 {z:-120.88,origin:-29.82,direction:1,delay:0},
 {z:-140.41,origin:49.82,direction:-1,delay:12}
] as const;
export type RollingStock={line:number;leaf:number};
export const subwayCar=new WeakMap<Part,RollingStock>();
export function tagCoach(part:Part,line:number,leaf=0){
 const info={line,leaf};
 subwayCar.set(part,info);
 for(const trim of part.extra??[])subwayCar.set(trim,info);
}