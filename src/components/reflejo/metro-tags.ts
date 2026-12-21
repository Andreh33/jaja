import type {Part} from './city';

export const lines=[
 {z:-120.88,origin:-29.82,direction:1,delay:0},
 {z:-140.41,origin:49.82,direction:-1,delay:-150}
] as const;
export const visitMs=300000, firstStopMs=17000, dwell=20, run=23, turnback=105.6;
export function timetable(epochMs:number,index:number){
 const age=((epochMs+lines[index].delay*1000-firstStopMs)%visitMs+visitMs)%visitMs;
 const here=age<dwell*1000;
 const arrival=epochMs-age+(here?0:visitMs);
 return {age,arrival,here,seconds:Math.ceil((arrival+(here?dwell*1000:0)-epochMs)/1000)};
}
export const stationOriginals=new WeakMap<object,Part>();
export const stationHands=new WeakMap<Part,number>();
export function reshape(part:Part,next:Partial<Part>){
 stationOriginals.set(part,{...part,extra:undefined});
 Object.assign(part,next);
 return part;
}
export type RollingStock={line:number;leaf:number};
export const subwayCar=new WeakMap<Part,RollingStock>();
export function tagCoach(part:Part,line:number,leaf=0){
 const info={line,leaf};
 subwayCar.set(part,info);
 for(const trim of part.extra??[])subwayCar.set(trim,info);
}
