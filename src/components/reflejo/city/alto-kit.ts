import type { Frame, Paint, Detail } from './kit';
import { Q, p, sides } from './kit';

export const alto = {
  ochre:['lime','#c3a27f'], amber:['steel','#d18439'], brick:['brick','#934b35'],
  chalk:['stone','#d8c8ae'], biscuit:['stone','#c6ad87'], apricot:['lime','#bf7c54'],
  cream:['lime','#dbc9ab'], copper:['steel','#427068'], turquoise:['tile','#2e817a'],
  rust:['steel','#864d39'], deep:['steel','#243936'], leaf:['steel','#506353'],
  carbon:['steel','#323934'], tobacco:['wood','#91603d'], slate:['stone','#827c73'],
  thyme:['cloth','#4f6455'], wine:['cloth','#843a35'], cobalt:['tile','#355264'],
  bluestone:['stone','#536765'], jade:['tile','#467971'],
  teal:['tile','#32776c'], clay:['tile','#b27655'], drum:['lime','#ded4bf'],
} as const satisfies Record<string,Paint>;
export const tau=4*Q;
export function seedOf(seed:number){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function line(f:Frame,x0:number,y0:number,x1:number,y1:number,z:number,r:number,paint:Paint){
  const u=x1-x0,v=y1-y0;
  return f.pole((x1+x0)*.5,(y1+y0)*.5,z,r,Math.hypot(u,v),paint,{rz:-Math.atan2(u,v)});
}
export function ledge(f:Frame,x:number,y:number,z:number,w:number,d:number,paint:Paint,h=.22,info:Detail={}){
  return f.box(x,y-h*.5,z,w,h,d,paint,{shape:'saltSlab',...info});
}
/** 36 mm twisted hemp line; the bright terminal binding points at the landing. */
export function climb(f:Frame,height:number,foot=0){
  const rise=height-foot;
  const rope=f.pole(0,foot+rise*.5,.32,.036,rise,p.maple,{rope:true,solid:false,shape:'hemp',map:'corcho'});
  const t=f.trimOn(rope,'medium');
  t.box(0,height-.079,.146,.119,.089,.51,p.steel);
  t.pole(0,height-.079,.314,.072,.089,p.gold);
  for(const s of sides){
    const y=s===-1?foot+.356:height-.43;
    t.pole(0,y,.32,.048,.236,alto.amber);
    for(const n of sides)t.pole(0,y+n*.111,.32,.055,.036,p.ironBlue);
  }
  for(let y=foot+1.07;y<height-.6;y+=.53){
    t.orb(0,y,.32,.072,.093,.069,p.oak);
  }
  t.pole(0,foot+.173,.32,.104,.15,alto.deep,{shape:'ferrule'});
  return rope;
}

/** Rounded crest below the assisted vault limit. Ends are flush to leave
 * the central landing strip legible from either side. */
export function guard(f:Frame,width:number,ink:Paint=alto.deep,open=false){
  const host=f.pole(0,1.034,0,.082,width,ink,{rz:Q});
  const t=f.trimOn(host,'medium');
  t.pole(0,.381,0,.039,width,ink,{rz:Q});
  if(!open)t.pole(0,.758,0,.027,width,ink,{rz:Q});
  const count=Math.max(1,Math.ceil(width/1.68));
  for(let i=0;i<=count;i++){
    const x=(width-.092)*(i/count-.5);
    t.pole(x,.506,0,.051,1.028,ink);
    t.pole(x,.062,0,.101,.121,ink);
    t.pole(x,.948,0,.061,.041,alto.amber);
  }
  return host;
}

export function pier(f:Frame,w:number,d:number,h:number,paint:Paint=alto.brick){
  const host=f.box(0,h*.5,0,w,h,d,paint,{map:'ladrillo'});
  const trim=f.trimOn(host,'medium');
  trim.box(0,.245,0,w+.124,.49,d+.124,alto.slate,{shape:'saltSlab',map:'granito'});
  trim.box(0,.49,0,w+.162,.111,d+.162,alto.biscuit,{shape:'castLedge'});
  trim.box(0,h-.19,0,w+.149,.177,d+.149,alto.biscuit,{shape:'castLedge'});
  trim.box(0,h-.043,0,w+.257,.104,d+.257,alto.chalk,{shape:'saltSlab'});
  for(const s of sides)trim.box(0,h-.391,s*d*.5,w*.9,.223,.037,alto.copper,{shape:'brickInlay'});
  return host;
}

export function span(f:Frame,width:number,h:number,depth:number,paint:Paint=alto.brick) {
  const size=width*.5;
  for(const s of sides){
    const a=s===1?0:Math.PI;
    const host=f.box(s*size*.5,h*.5,0,size+.004,h,depth,paint,{shape:'spandrel',ry:a});
    const t=f.trimOn(host,'medium');
    for(const k of sides){
      t.box(s*size*.501,h*.487,k*depth*.5,size*1.013,h*.994,.137,alto.chalk,{shape:'voussoir',ry:a});
      for(let j=1;j<=6;j++){
        const angle=j*Q/7;
        const x=size*.94*Math.sin(angle),y=h*.83*Math.cos(angle);
        t.box(s*x,y,k*(depth*.5+.068),.035,.151,.039,alto.rust,{rz:-s*Math.atan2(x,y),detail:'near'});
      }
    }
  }
}

export function flag(f:Frame,width:number){
  const post=f.pole(0,1.28,0,.071,2.54,p.ironBlue);
  const t=f.trimOn(post,'medium');
  t.pole(0,2.586,0,.119,.143,p.brass,{shape:'finial'});
  t.pole(0,.152,0,.131,.32,p.steel);
  t.box(width*.5,1.99,0,width,.799,.062,alto.thyme,{canvas:'sheet'});
  t.box(width*.5,1.611,0,width,.062,.067,p.yellow,{canvas:'hem'});
}

/** Screw work and radial architecture share the same world transforms as
 * the rectangular street kit. Frame itself keeps right-angle accuracy. */
export function rotate(f:Frame,x:number,y:number,z:number,yaw:number,draw:(q:Frame)=>void){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const pivot=f.at(x,y,z);
  const start=f.city.parts.length;
  draw(pivot);
  const spin=(part:typeof f.city.parts[number])=>{
    const a=part.x-pivot.x,b=part.z-pivot.z;
    part.x=pivot.x+c*a+s*b; part.z=pivot.z+c*b-s*a;
    if(part.rx)throw new Error('Unsupported compound pitch in radial trim.');
    part.ry=(part.ry??0)+yaw;
    if(part.extra)for(const child of part.extra)spin(child);
  };
  for(let i=start;i<f.city.parts.length;i++)spin(f.city.parts[i]);
}
