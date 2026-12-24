import {MAX_PARTS, VERTICAL_LIMIT, onMap} from '../network/wire';

export type Point={x:number;y:number;z:number};
type Targeted={action:'hide'|'hidden'|'found'|'ask'|'yes'|'no';target:string;id:number};
type Throw={action:'egg'|'bell'|'fridge';end:Point;duration:number;angle:number};
export type Prank={kind:'broma';at:number;start:Point} & (Targeted|Throw);
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const reach=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(p:Point)=>!!p&&Object.keys(p).length===3&&onMap(p.x,p.z)&&Number.isFinite(p.y)&&Math.abs(p.y)<VERTICAL_LIMIT;
export function isPrank(e:Prank){
  if(e.kind!=='broma'||!Number.isSafeInteger(e.at)||e.at<0||!point(e.start))return false;
  if('target' in e){
    return Object.keys(e).length===6&&['hide','hidden','found','ask','yes','no'].includes(e.action)&&
      typeof e.target==='string'&&/^[a-f0-9]{24}$/.test(e.target)&&Number.isSafeInteger(e.id)&&e.id>=0&&e.id<MAX_PARTS;
  }
  if(Object.keys(e).length!==7||!['fridge','egg','bell'].includes(e.action)||!point(e.end)||
    !Number.isFinite(e.angle)||Math.abs(e.angle)>Math.PI+.001||!Number.isFinite(e.duration))return false;
  const d=distance(e.start,e.end);
  if(e.action==='bell')return d<4.2&&e.duration===0;
  if(e.action==='egg')return d<28&&e.duration>=.05&&e.duration<=1.5;
  return d<=90&&e.duration>=.05&&e.duration<=4.2&&reach(e.start,e.end)<=e.duration*29+.1;
}