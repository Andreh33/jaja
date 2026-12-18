import type { Gate } from '@/lib/lab-echo';

export type Dive = {
  lead: Gate; you: Gate; together: boolean; beat: number; miss: boolean; recording: boolean; cue?: Gate;
};

type Dot = {x:number; y:number; vx:number; vy:number};
const blue = '72,222,255', pearl = '255,180,118';
const PI = Math.PI;
const color = (rgb: string, a=1) => `rgba(${rgb},${a})`;
const dot = (x=0,y=0):Dot => ({x,y,vx:0,vy:0});

function animal() {
  const centre = dot();
  const tendrils = Array.from({length:10}, () => Array.from({length:12}, () => dot()));
  return { centre, tendrils, ready:false };
}
type Animal = ReturnType<typeof animal>;
export type Current = { force: number; drag: number; pulse: number };
export const defaultCurrent: Current = { force:36, drag:8, pulse:2.7 };

// A chain of short damped links follows the rim of each bell. When the head
// changes course the free ends keep their velocity and fold into its wake.
function animateAnimal(ctx: CanvasRenderingContext2D, state: Animal, x: number, y: number, r: number, t: number, dt: number, tone: string, settings: Current = defaultCurrent) {
  const { centre:p, tendrils } = state;
  if (!state.ready) { p.x=x; p.y=y; }
  const bob = Math.sin(t*settings.pulse), pump = Math.pow((bob + 1)/2,3);
  const targetY = y - r*.24*pump + Math.sin(t*1.35)*r*.16;
  const damping = Math.exp(-settings.drag*dt);
  p.vx = (p.vx + (x-p.x)*dt*settings.force)*damping;
  p.vy = (p.vy + (targetY-p.y)*dt*53)*damping;
  p.x += p.vx*dt;
  p.y += p.vy*dt;
  const tilt = Math.atan(p.vx/(r*9))*.48 + Math.sin(t*.89)*.07;
  const radius = r*(1.08-.18*pump);
  const h = r*(.92+.19*pump);
  const halo = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,3.8*r);
  halo.addColorStop(0,color(tone,.32)); halo.addColorStop(.33,color(tone,.082));halo.addColorStop(1,color(tone,0));
  ctx.fillStyle = halo;ctx.fillRect(p.x-4*r,p.y-4*r,r*8,r*8);
  tendrils.forEach((strand,i) => {
    const k = i/(tendrils.length-1)-.5;
    const length = (.115+.06*Math.cos(8*k)+.017*Math.sin(i*1.21))*r;
    let lastX=p.x+radius*1.78*k, lastY=p.y+h*.15+tilt*radius*1.78*k;
    ctx.beginPath();ctx.moveTo(lastX,lastY);
    for(let n=0;n<strand.length;n++){
      const d = strand[n];
      if (!state.ready) { d.x=lastX;d.y=lastY+length; }
      const drift = Math.sin(t*2.8 - n*.55 + i*.79)*r*.35;
      d.vx=(d.vx+(drift+r*k*.42 + (lastX-d.x)*.86)*dt*18)*Math.exp(-5.3*dt);
      d.vy=(d.vy+r*dt*14)*Math.exp(-4.3*dt);
      const ox=d.x,oy=d.y;
      d.x+=d.vx*dt; d.y+=d.vy*dt;
      const dx=d.x-lastX,dy=d.y-lastY;
      const stretch=length/(Math.hypot(dx,dy)||1);
      d.x=lastX+dx*stretch; d.y=lastY+dy*stretch;
      d.vx=(d.x-ox)/dt; d.vy=(d.y-oy)/dt;
      ctx.quadraticCurveTo(lastX,lastY,(lastX+d.x)/2,(lastY+d.y)/2);
      lastX=d.x; lastY=d.y;
    }
    ctx.lineWidth=i%3===0 ? r*.023 : r*.014;
    ctx.strokeStyle=color(tone,i%3===0 ? .8 : .43);ctx.stroke();
    if (i%2===0) { ctx.fillStyle=color(tone,.75);ctx.beginPath();ctx.arc(lastX,lastY,r*.024,0,PI*2);ctx.fill(); }
  });
  state.ready=true;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(tilt);
  const bell=ctx.createRadialGradient(-r*.2,-h*.5,0,0,0,r*1.18);
  bell.addColorStop(0,color(tone,.08));bell.addColorStop(.65,color(tone,.36));bell.addColorStop(1,color(tone,.7));
  const top = -h*.9;
  for(let side=0;side<2;side++) {
    ctx.beginPath();ctx.moveTo(-radius,h*.18);
    ctx.bezierCurveTo(-radius,-h*.52,-radius*.64,top,0,top);
    ctx.bezierCurveTo(radius*.64,top,radius,-h*.52,radius,h*.18);
    for(let i=0;i<8;i++){
      const a=i/8*PI, b=(i+1)/8*PI;
      const y1=h*.18 + (side ? 1 : -1)*h*.26*Math.sin(a);
      const y2=h*.18 + (side ? 1 : -1)*h*.26*Math.sin(b);
      ctx.quadraticCurveTo(Math.cos((a+b)*.5)*radius, (y1+y2)*.5 + r*(.11+.045*Math.sin(t*3+i)), Math.cos(b)*radius,y2);
    }
    ctx.closePath();ctx.fillStyle=bell;ctx.fill();ctx.strokeStyle=color(tone,.98);ctx.lineWidth=r*.023;ctx.stroke();
  }
  for(let i=-6;i<=6;i++){
    const k=i/6, end=radius*k;
    ctx.beginPath();ctx.moveTo(0,top);
    ctx.bezierCurveTo(end*.7,top,end*1.05,-h*.42,end,h*(.18+.28*Math.sqrt(1-k*k)));
    ctx.strokeStyle=color(tone,.28+.3*Math.pow(Math.sin(t+i),2));ctx.lineWidth=r*.017;ctx.stroke();
  }
  const core=ctx.createRadialGradient(0,-r*.2,0,0,0,r*.78);
  core.addColorStop(0,'rgba(250,255,255,.92)');core.addColorStop(.27,color(tone,.7));core.addColorStop(1,color(tone,0));
  ctx.fillStyle=core;ctx.beginPath();ctx.ellipse(0,-r*.22,r*.8,h*.64,0,0,PI*2);ctx.fill();
  for(let i=1;i<=29;i++){
    const a=PI+i/30*PI;
    ctx.fillStyle=color(tone,.54+.35*Math.sin(2*t+i));
    ctx.beginPath();ctx.arc(radius*.92*Math.cos(a),h*.13+h*.93*Math.sin(a),r*(i%3 ? .012 : .025),0,PI*2);ctx.fill();
  }
  ctx.restore();
}

export function animateSea(canvas: HTMLCanvasElement, dive: () => Dive) {
  const context = canvas.getContext('2d',{alpha:false});
  if (!context) return ()=>{};
  const ctx = context;
  let previous = 0, t = 0, id = 0, width = 0, height = 0, active = true;
  let left = animal(), right = animal();
  const resize = () => {
    const ratio=Math.min(2,window.devicePixelRatio || 1);
    width=canvas.clientWidth; height=canvas.clientHeight;
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    left=animal();right=animal();
  };
  const observer = new ResizeObserver(resize);observer.observe(canvas);resize();
  const visible = new IntersectionObserver(([entry])=>{active=entry.isIntersecting;sync()});visible.observe(canvas);
  let lastBeat=0, flash=0, lastMistake=false;
  function paint(now:number) {
    id=0;
    if (!active||document.hidden) return;
    id=requestAnimationFrame(paint);
    if (!width || !height || now-previous < 1000/62) return;
    const dt=Math.max(.001,Math.min(.032,(now-previous)/1000));
    previous=now;t+=dt;
    const data=dive();
    const cx=width/2,cy=height/2;
    const unit=Math.min(width/9.3,height/7.8);
    const lane=(gate:number)=>cx+(gate-1)*width*.305;
    const bg=ctx.createRadialGradient(cx,-height*.23,0,cx,height*.05,Math.max(height*1.1,width*.84));
    bg.addColorStop(0,'#1c6973');bg.addColorStop(.36,'#08343f');bg.addColorStop(.8,'#061521');bg.addColorStop(1,'#040c16');
    ctx.globalCompositeOperation='source-over';ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<9;i++){
      const x=width*(.11+.115*i)+Math.sin(t*.25+i*.55)*unit*.4;
      const beam=ctx.createLinearGradient(x,0,x,height*.93);
      beam.addColorStop(0,'rgba(77,222,228,.06)');beam.addColorStop(1,'rgba(77,222,228,0)');
      ctx.fillStyle=beam;
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+unit*.34,0);ctx.lineTo(x-unit*1.4,height);ctx.lineTo(x-unit*(2.5+.6*Math.sin(i)),height);ctx.fill();
    }
    for(let i=0;i<132;i++){
      const x=(i*173.47%width)+Math.sin(t*.43+i)*9;
      const y=height - ((i*87.84+t*(1+i%9))%height);
      ctx.fillStyle=color(blue,.15+Math.pow(Math.sin(t*.87+i*.09),2)*.37);
      ctx.beginPath();ctx.arc(x,y,.4+.4*(i%4),0,2*PI);ctx.fill();
    }
    for (let laneId=0;laneId<3;laneId++){
      const x=lane(laneId);
      if (data.cue===laneId || data.recording && data.you===laneId) {
        const focus=ctx.createRadialGradient(x,height*.71,0,x,height*.71,unit*2.3);
        focus.addColorStop(0,color(pearl,.08));focus.addColorStop(1,color(pearl,0));
        ctx.fillStyle=focus;ctx.fillRect(x-unit*2.5,height*.71-unit*2.5,unit*5,unit*5);
        ctx.strokeStyle=color(pearl,.58+.21*Math.sin(t*3));
        ctx.lineWidth=1.5;ctx.beginPath();
        ctx.arc(x,height*.74,unit*1.36,t*.9,t*.9+PI*.5);
        ctx.stroke();ctx.beginPath();
        ctx.arc(x,height*.74,unit*1.36,t*.9+PI,t*.9+PI*1.5);ctx.stroke();
      }
      ctx.strokeStyle=color(blue,.18); ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();
      for(let j=0;j<20;j++){
        const s=j%5===0 ? 6:2;
        ctx.beginPath();ctx.moveTo(x-s,height*j/20);ctx.lineTo(x+s,height*j/20);ctx.stroke();
      }
      for(let k=0;k<2;k++){
        ctx.strokeStyle=color(k?pearl:blue,.16+.08*Math.sin(t*1.4+laneId));
        ctx.beginPath();ctx.ellipse(x,height*(k?.74:.33),unit*1.34,unit*1.34,0,0,2*PI);ctx.stroke();
      }
    }
    if (lastBeat!==data.beat || lastMistake!==data.miss) {
      lastBeat=data.beat;
      lastMistake=data.miss;
      if (data.miss || data.beat > 0) flash=1;
    }
    if (flash>0) {
      ctx.strokeStyle=color(data.miss ? '255,81,73' : '142,247,233',flash*.78);
      ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(lane(data.you),height*.74,unit*(2.4-flash*1.42),0,PI*2);ctx.stroke();
      flash=Math.max(0,flash-dt*1.3);
    }
    const a=data.together ? cx-unit*1.18 : lane(data.lead);
    const b=data.together ? cx+unit*1.18 : lane(data.you);
    animateAnimal(ctx,left,a,data.together ? cy*.85 : height*.26,unit*.85,t,dt,blue);
    animateAnimal(ctx,right,b,data.together ? cy*.97 : height*.674,unit*.92,t+1.6,dt,pearl);
    if (data.together) {
      for(let j=0;j<31;j++){
        const angle=j*.205+t*.25;
        ctx.fillStyle=color('195,255,237',.45+.32*Math.sin(j+t*2));ctx.beginPath();
        ctx.arc(cx+unit*3.65*Math.cos(angle),cy+unit*2.17*Math.sin(angle),1+(j%3)*.65,0,PI*2);ctx.fill();
      }
    }
    ctx.globalCompositeOperation='source-over';
  }
  function sync() {
    if (!document.hidden && active) {
      if (!id) id=requestAnimationFrame(paint);
    } else { cancelAnimationFrame(id);id=0; }
  }
  document.addEventListener('visibilitychange',sync);sync();
  return ()=>{active=false;cancelAnimationFrame(id);visible.disconnect();observer.disconnect();document.removeEventListener('visibilitychange',sync)};
}

export type Specimen = { settings:Current; target:number; bones:boolean };

export function animateSpecimen(canvas: HTMLCanvasElement, read:()=>Specimen) {
  const drawing=canvas.getContext('2d',{alpha:false});
  if(!drawing)return ()=>{};
  const ctx=drawing;
  let previous=0,t=0,id=0,width=0,height=0,active=true;
  let jelly=animal();
  const resize=()=>{
    width=canvas.clientWidth;height=canvas.clientHeight;
    const ratio=Math.min(2,window.devicePixelRatio || 1);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    jelly=animal();
  };
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();

  function paint(now:number) {
    id=0;
    if(!active||document.hidden)return;
    id=requestAnimationFrame(paint);
    if(!width||!height||now-previous<15)return;
    const dt=Math.max(.001,Math.min(.032,(now-previous)*.001));
    previous=now;t+=dt;
    const {settings,target,bones}=read();
    const cx=width/2,cy=height*.42;
    const size=Math.min(height/4.5,width/5.5);
    const x=width*target;
    const light=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(height,width)*.72);
    light.addColorStop(0,'#0c404d');light.addColorStop(.52,'#062231');light.addColorStop(1,'#03111b');
    ctx.globalCompositeOperation='source-over';ctx.fillStyle=light;ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation='lighter';
    ctx.strokeStyle='#7ed6d418';ctx.lineWidth=1;
    const pitch=Math.max(22,width/17);
    for(let i=0;i<height/pitch;i++) {
      ctx.beginPath();ctx.moveTo(0,i*pitch);ctx.lineTo(width,i*pitch);ctx.stroke();
    }
    for(let i=0;i<width/pitch;i++){
      ctx.beginPath();ctx.moveTo(i*pitch,0);ctx.lineTo(i*pitch,height);ctx.stroke();
    }
    for(let i=0;i<96;i++){
      const left=(i*138.6%width)+Math.sin(t*.64+i)*5;
      const top=height-((i*73.9+t*(1+i%8))%height);
      ctx.fillStyle=color(blue,.15+.17*Math.cos(t+i));ctx.beginPath();
      ctx.arc(left,top,.4+(i%4)*.3,0,2*PI);ctx.fill();
    }
    ctx.strokeStyle=color(pearl,.78);ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();
    ctx.beginPath();ctx.arc(x,cy,8+Math.sin(t*5)*3,0,2*PI);ctx.stroke();
    animateAnimal(ctx,jelly,x,cy,size,t,dt,blue,settings);

    if (bones) {
      ctx.strokeStyle=color(pearl,.51);ctx.lineWidth=.85;
      for(const path of jelly.tendrils){
        ctx.beginPath();ctx.moveTo(jelly.centre.x,jelly.centre.y);
        path.forEach(point=>ctx.lineTo(point.x,point.y));ctx.stroke();
        path.forEach((point,index)=>{
          ctx.fillStyle=color(pearl,index%2?.54:1);ctx.beginPath();
          ctx.arc(point.x,point.y,index%2?1.1:1.75,0,PI*2);ctx.fill();
        });
      }
      const {x:px,y:py}=jelly.centre;
      ctx.beginPath();ctx.arc(px,py,size*1.14,0,2*PI);ctx.stroke();
      ctx.beginPath();ctx.moveTo(px,py-size*1.14);ctx.lineTo(px,py+size*1.14);
      ctx.moveTo(px-size*1.14,py);ctx.lineTo(px+size*1.14,py);ctx.stroke();
    }
    ctx.globalCompositeOperation='source-over';
  }
  function sync(){
    if(active&&!document.hidden) {
      if(!id)id=requestAnimationFrame(paint);
    }else{cancelAnimationFrame(id);id=0;}
  }
  const visible=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;sync();});
  visible.observe(canvas);document.addEventListener('visibilitychange',sync);sync();
  return ()=>{active=false;cancelAnimationFrame(id);observer.disconnect();visible.disconnect();document.removeEventListener('visibilitychange',sync)};
}

