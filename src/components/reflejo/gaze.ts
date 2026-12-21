import {clamp} from './ground';

// Integrate held arrow keys at the screen clock. The resulting deltas also
// enter controlsClock so walking uses the heading at each physical step.
export function lookKeys(){
 const pressed=new Set<string>();
 let last=-1;
 function advance(at:number,send:(dx:number,dy:number,at:number)=>void){
  if(last<0)last=at;
  const dt=clamp(at-last,0,85);
  if(dt>0&&pressed.size){
   const dx=(Number(pressed.has('ArrowLeft'))-Number(pressed.has('ArrowRight')))*.00235;
   const dy=(Number(pressed.has('ArrowUp'))-Number(pressed.has('ArrowDown')))*.0017;
   // Partition slow frames so even a keyboard arc crosses a corner smoothly.
   const n=Math.ceil(dt/4);
   for(let i=0;i<n;i++)send(dx*dt/n,dy*dt/n,at-dt+(i+.5)*dt/n);
  }
  last=Math.max(last,at);
 }
 function change(code:string,down:boolean,at:number,send:(x:number,y:number,at:number)=>void){
  if(!code.startsWith('Arrow'))return;
  advance(at,send);if(down)pressed.add(code);else pressed.delete(code);
 }
 return {advance,change,clear(){pressed.clear();last=-1}};
}

// Relative motion under pointer lock may include a large cursor warp when a
// browser warps the pointer back into its surface. Isolate outliers before
// they are combined with legitimate mouse samples. A deliberate flick will
// supply a second sample in the same direction and retains its full travel.
export function lockedMouse(){
 let last=-Infinity,mean=0,px=0,py=0,pending=-Infinity;
 function clear(){last=pending=-Infinity;px=py=mean=0}
 function sample(x:number,y:number,at:number,send:(dx:number,dy:number,t:number)=>void){
  if(!Number.isFinite(x+y+at)||(!x&&!y))return;
  const length=Math.hypot(x,y);
  const gap=at-last;
  if(gap>115)mean=0;
  let confirmed=false;
  if(pending>-Infinity){
   const dot=px*x+py*y;
   const d=Math.hypot(px,py);
   if(at-pending<24&&dot<-.89*d*length&&Math.abs(d-length)<.17*d){
    clear();return;
   }
   if(at-pending<20&&dot>.77*d*length&&length>Math.min(42,d*.24)){
    send(px,py,pending);
    confirmed=true;
   }
   pending=-Infinity;
  }
  last=at;
  const outlier=Math.max(104,mean*5.2+43);
  if(length>outlier&&!confirmed){
   if(length<760){px=x;py=y;pending=at}
   return;
  }
  if(length>772)return;
  mean=mean*.62+length*.38;
  send(x,y,at);
 }
 return {sample,clear};
}

// The sensor and display do not normally share a clock (eg 125 Hz mouse,
// 170 Hz display). Keep the undisplayed part of a turn in radians, avoiding
// Euler interpolation across ±π. Never alter the input sent to physics.
export function viewSampler(){
 let x=0,y=0,last=-Infinity,interval=7,prev=-Infinity;
 const value={x:0,y:0};
 function push(dx:number,dy:number,at:number){
  const gap=at-last;
  if(gap>52||dx*x+dy*y<0){x=y=0;interval=7}
  else if(gap>.35)interval+=.24*(clamp(gap,1,16)-interval);
  x+=dx;y+=dy;last=at;
 }
 function read(at:number){
  const dt=clamp(at-prev,.1,45);
  prev=at;
  if(at-last>Math.min(24,interval*1.78+3)||Math.abs(x)+Math.abs(y)<.000032){x=y=0}
  else{
   const spread=clamp(interval*1.14,3.8,11.3);
   const ratio=Math.exp(-dt/spread);
   const h=Math.min(ratio,.062/Math.max(.0000001,Math.hypot(x,y)));
   x*=h;y*=h;
  }
  value.x=x;value.y=y;return value;
 }
 return {read,push,clear(){last=prev=-Infinity;x=y=0;interval=7;value.x=value.y=0}};
}
