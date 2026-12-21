export type Mix={main:number;fx:number;world:number};
export const defaultMix:Mix={main:74,fx:88,world:69};
const slot='latech-reflejo-mezcla-v1';
export function readMix(){
 const value={...defaultMix};
 try{
  const data=JSON.parse(localStorage.getItem(slot)??'null');
  for(const key of ['main','fx','world'] as const){
   if(Number.isFinite(data?.[key]))value[key]=Math.max(0,Math.min(100,Math.round(data[key])));
  }
  return {enabled:data?.enabled!==false,levels:value};
 }catch{return {enabled:true,levels:value}}
}
export function keepMix(enabled:boolean,value:Mix){
 try{localStorage.setItem(slot,JSON.stringify({...value,enabled}))}catch{}
}