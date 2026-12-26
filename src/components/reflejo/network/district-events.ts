// Payloads are small and closed. Seat identity is always set by Arena.receive,
// never copied from a turn.
export type DistrictEvent =
 | {kind:'bells';at:number;car:number;answer:boolean}
 | {kind:'cover';at:number;id:number;done:boolean}
 | {kind:'contact';at:number;car:number;other:number;x:number;z:number;spin:number}
 | {kind:'company';at:number;step:number;evening:number};
function integer(n:unknown,max:number){return Number.isSafeInteger(n)&&(n as number)>=0&&(n as number)<=max}
function vector(n:unknown,max:number){return typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=max}
export function districtType(kind:string){
 return kind==='bells'||kind==='cover'||kind==='contact'||kind==='company';
}
export function validDistrict(event:unknown):event is DistrictEvent{
 if(!event||typeof event!=='object')return false;
 const e=event as Record<string,unknown>,n=Object.keys(e).length;
 if(!integer(e.at,9e12))return false;
 switch(e.kind){
  case 'bells':return n===4&&integer(e.car,15)&&typeof e.answer==='boolean';
  case 'cover':return n===4&&integer(e.id,999999)&&typeof e.done==='boolean';
  case 'contact':return n===7&&integer(e.car,999999)&&integer(e.other,999999)&&e.car!==e.other&&
    vector(e.x,28)&&vector(e.z,28)&&vector(e.spin,6);
  case 'company':return n===4&&integer(e.step,6)&&integer(e.evening,100000000);
  default:return false;
 }
}
