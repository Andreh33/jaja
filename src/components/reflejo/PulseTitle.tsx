import {memo, useId, type CSSProperties} from 'react';
import {TitleArt} from './Title';
import css from './Flight.module.css';

type Point=[number,number];
// Split the lettering once, using shared edges rather than rasterising a layer per fragment.
function tessellate(){
 const pieces:Point[][]=[];
 const edge=(x:number,y:number):Point=>[x===0?-1:x===8?496:x*62+Math.sin(x*5+y*7)*13,y===0?-1:y===2?113:55+Math.cos(x*7)*14];
 for(let y=0;y<2;y++)for(let x=0;x<8;x++){
  const a=edge(x,y),b=edge(x+1,y),c=edge(x+1,y+1),d=edge(x,y+1);
  if((x+y)%2)pieces.push([a,b,c],[a,c,d]);
  else pieces.push([a,b,d],[b,c,d]);
 }
 return pieces.map(vertices=>({
  points:vertices.join(' '),
  x:vertices.reduce((sum,v)=>sum+v[0],0)/3,
  y:vertices.reduce((sum,v)=>sum+v[1],0)/3,
 }));
}
const mesh=tessellate();
export default memo(function PulseTitle({at,broken}:{at:Point;broken:boolean}){
 const id='pulse-'+useId().replace(/[^a-z0-9]/gi,'');
 return <svg aria-hidden="true" focusable="false" viewBox="0 0 495 112" style={{display:'block',width:'100%',height:'auto'}} fill="currentColor">
  <defs>
   <g id={id}><TitleArt/></g>
   {mesh.map(({points},i)=><clipPath id={id+i} key={i}><polygon points={points}/></clipPath>)}
  </defs>
  {mesh.map(({x,y},i)=>{
    const dx=x-at[0],dy=y-at[1],d=Math.hypot(dx,dy);
    const push=32/(1+d/155);
    const vx=(dx/(d+12))*push+Math.sin(i*12)*5;
    const vy=(dy/(d+12))*push-17;
    const spin=Math.sin(i*37+1)*29;
    const land=95-y*.9+8*Math.cos(i*3);
    return <g key={i} className={css.shard} data-out={broken} style={{
     transformOrigin:x+'px '+y+'px',animationDelay:(broken?d:475-d)*.27+'ms',
     '--lift':'translate('+vx+'px,'+vy+'px) rotate('+spin+'deg)',
     '--floor':'translate('+vx*1.6+'px,'+land+'px) rotate('+spin*2.7+'deg)',
     '--rest':'translate('+vx*1.75+'px,'+(land-3)+'px) rotate('+spin*2.8+'deg)',
    } as CSSProperties}>
     <g clipPath={'url(#'+id+i+')'}><use href={'#'+id}/></g>
    </g>;
  })}
 </svg>
});
