import type {WarAction} from './rules';
type Send=(action:WarAction,down:boolean)=>void;
// A chord has only one pointerdown and one pointerup. The intervening
// button changes arrive as mousedown/up or as a pointermove with a new mask.
export function buttons(send:Send){
 let mask=0;
 function set(value:number){
  const next=value&3;
  const changed=mask^next;
  mask=next;
  if(changed&2)send('scope',!!(mask&2));
  if(changed&1)send('trigger',!!(mask&1));
 }
 return {set,reset(){mask=0},get held(){return mask!==0}};
}