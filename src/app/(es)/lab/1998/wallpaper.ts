// Pixel painting at a fixed vertical resolution. Solid stepped shapes are
// composed first, then stars, ripples and the observatory beacon in an overlay.
type RGBPalette = { sky: string[]; sea: string[]; land: string[]; light: string; skyGlow:string; star:string; accent:string };
const palettes:Record<'noche'|'mar',RGBPalette>={
  noche:{
    sky:['#07122d','#0d2046','#112954','#183463','#244172','#354d7a','#505584','#795b84','#aa6793','#ce7898','#f8908e','#ffe0a6'],
    sea:['#856595','#634f83','#474978','#3a4270','#253962','#132a52','#0a1c3b'],
    land:['#694c7b','#423967','#252c58','#131e40','#09142b'], light:'#ffc58c', skyGlow:'#f28f94',star:'#d0edff',accent:'#8efbf7',
  },
  mar:{
    sky:['#0b2a46','#0a3656','#104362','#14546f','#18617e','#287d95','#3797a4','#56aeb0','#a0d4c3','#cde4c0','#f5e4ad','#ffefc0'],
    sea:['#77bbb6','#559da9','#398599','#1a6a87','#0b5470','#144360','#0a2945'],
    land:['#548e9d','#256781','#204c6e','#142e4f','#081932'], light:'#f2f399', skyGlow:'#98dfc8',star:'#e3fbff',accent:'#9bfcd4',
  },
};
function noise(n:number) {
  const x = Math.sin(n*54.24+389.1)*32768;
  return x-Math.floor(x);
}
function tick(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,c:string) {
  ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function circle(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,c:string) {
  for(let n=-r;n<=r;n++) {
    const s=Math.floor(Math.sqrt(r*r-n*n));
    tick(ctx,x-s,y+n,s*2+1,1,c);
  }
}
function landscape(ctx:CanvasRenderingContext2D,w:number,h:number,p:RGBPalette) {
  const bar=(x:number,y:number,width:number,height:number,color:string)=>tick(ctx,x,y,width,height,color);
  const horizon=Math.round(h*.71);
  const sunX=Math.round(w*.7);
  const sunY=horizon-32;
  // Dither transitions on a four-pixel Bayer cell.
  const bands=(y:number,height:number,colors:string[])=>{
    for(let i=0;i<height;i++){
      const n=(colors.length-1)*i/height,k=Math.floor(n),phase=n-k;
      bar(0,y+i,w,1,colors[k]);
      for(let x=0;x<w;x++){
        if((x%4*4+(i%4)*5)%16<phase*16)bar(x,y+i,1,1,colors[k+1]);
      }
    }
  };
  bands(0,horizon,p.sky);bands(horizon,h-horizon,p.sea);
  circle(ctx,sunX,sunY,25,p.light);
  circle(ctx,sunX,sunY,21,'#fff2c6');
  for(let i=0;i<5;i++)bar(sunX-25,sunY+3+i*5,50,i>2?3:1,p.skyGlow);
  for(let j=0;j<20;j++){
    const x=noise(j+34)*w,y=horizon-74+noise(j+18)*62;
    const c=p.sky[Math.max(3,Math.floor(y/horizon*11)-1)];
    for(let k=0;k<8;k++)bar(x+noise(j*8+k)*17-12,y+noise(k)*4,5+noise(k+j)*48,1,c);
  }
  for(let i=0;i<5;i++){
    const left=i%2===0;
    for(let n=0;n<w*(.91-i*.116);n++){
      const x=left?n:w-n;
      const gradient=1-n/(w*(.91-i*.116));
      const height=(.22+noise(i)*.08)*h*gradient*(1+Math.sin(n*.043+i*5)*.24+Math.sin(n*.177+i*8)*.07+noise(n+i)*.04);
      const y=Math.floor(horizon + i*4 + Math.sin(n*.094+i*51)*1);
      const focus=Math.min(1,Math.abs(x-sunX)/(w*.25));
      const top=y-height*(.13+focus*.87);
      bar(x,top,1,y-Math.round(top),p.land[i]);
      if(i<4)bar(x,y,1,2+noise(x)*height*.2,p.sea[Math.min(i+1,6)]);
      if(i>2&&noise(x+19*i)>.44){
        const scale=gradient*(2.5+noise(n)*7);
        bar(x,top-scale,1,scale+1,p.land[i]);bar(x-1,top-scale*.49,3,scale*.55,p.land[i]);
      }
    }
  }
  const lampX=Math.round(w*.84);
  const base=horizon-10;
  for(let i=0;i<140;i++){
    const length=2+noise(i+90)*12;
    const x=noise(i+7)*w,y=horizon+10+noise(i+54)*(h-horizon-11);
    bar(x,y,length,1,p.sea[Math.min(6,Math.floor((y-horizon)*6/(h-horizon)) + (i%2?0:1))]);
  }
  // Observatory on the right, with a parabolic aerial.
  bar(lampX-13,base,27,22,p.land[4]);
  for(let j=0;j<30;j++)bar(lampX-13-j,base+8+j*.42,27+j*2,Math.max(1,18-j*.56),p.land[4]);
  bar(lampX-16,base-3,33,5,p.land[4]);bar(lampX-10,base+4,20,3,p.light);
  for(let i=0;i<4;i++)bar(lampX-10+i*6,base+4,2,3,p.land[4]);
  for(let i=0;i<18;i++){
    const off=Math.floor(i*.38);
    bar(lampX-1-off,base-21+i,2,1,p.land[4]);bar(lampX+off,base-21+i,2,1,p.land[4]);
    if(i===12 ||i===8)bar(lampX-off,base-21+i,off*2,1,p.land[4]);
  }
  for(let i=-14;i<=14;i++){
    const off=Math.floor(i*.46-i*i*.04);
    bar(lampX+i,base-23+off,1,3,p.land[4]);bar(lampX+i,base-24+off,1,1,p.skyGlow);
  }
  for(let j=0;j<11;j++)bar(lampX-j*.58,base-22-j,1,1,p.land[4]);
  bar(lampX-7,base-34,3,2,p.land[4]);
  for(let j=0;j<5;j++)bar(lampX+23+j*7,base+9+j*2,3,2,p.light);
  // Silhouettes along the shore.
  for(let i=0;i<w;i++){
    const rocks=25*Math.pow(Math.abs(i/w-.58)*1.6,2)+Math.sin(i*.07)*2+noise(i)*2;
    bar(i,h-rocks,1,rocks+1,p.land[4]);
    if(noise(i+56)>.82){
      const size=Math.round((.25+noise(i+19))*rocks*.96);
      for(let j=0;j<size;j++){
        const d=Math.round((j+3)%Math.max(2,size*.42)*.24+j*.16);
        bar(i-d,h-rocks-size+j,d*2+1,1,p.land[4]);
      }
    }
  }
}
export function desktopWallpaper(canvas:HTMLCanvasElement,theme:'noche'|'mar') {
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)return ()=>{};
  const backdrop=document.createElement('canvas'),p=palettes[theme];
  let w=0,h=0,frame=0,last=0;
  function fit(){
    if(!canvas.clientWidth||!canvas.clientHeight)return;
    h=306;
    w=Math.min(1120,Math.max(130,Math.round(h*canvas.clientWidth/canvas.clientHeight)));
    backdrop.width=canvas.width=w;
    backdrop.height=canvas.height=h;
    const buffer=backdrop.getContext('2d');
    if(buffer)landscape(buffer,w,h,p);
  }
  const observer=new ResizeObserver(fit);observer.observe(canvas);fit();
  function draw(now:number){
    frame=requestAnimationFrame(draw);
    if(!w||now-last<66||!ctx)return;
    last=now;ctx.drawImage(backdrop,0,0);
    const t=now*.001;
    for(let i=0;i<85;i++){
      const x=noise(i+3)*w,y=noise(i*4.5+15)*h*.41;
      ctx.globalAlpha=.35+Math.sin(i*.43+t*1.35)*.27;
      tick(ctx,x,y,1,1,p.star);
      if(i%14===0&&Math.sin(i+t)>0){tick(ctx,x-1,y,3,1,p.star);tick(ctx,x,y-1,1,3,p.star);}
    }
    const progress=(t%17)/2.8;
    if(progress<1){
      for(let i=0;i<17;i++){
        ctx.globalAlpha=(1-i/17)*Math.sin(progress*Math.PI);
        tick(ctx,w*.9-progress*130+i,13+progress*68-i*.54,2,1,p.star);
      }
    }
    for(let i=0;i<57;i++){
      const x=w*.7+26*Math.sin(.63*i+.41*t)*noise(i);
      ctx.globalAlpha=.15+Math.pow(Math.cos(t+i),6)*.61;
      tick(ctx,x,Math.round(h*.71)+6+i,noise(i+51)*11+3,1,p.light);
    }
    ctx.globalAlpha=Math.max(0,Math.sin(t*2.7));
    tick(ctx,Math.round(w*.84)-7,Math.round(h*.71)-44,3,2,p.accent);ctx.globalAlpha=1;
  }
  const visible=new IntersectionObserver(([entry])=>{
    cancelAnimationFrame(frame);
    if(entry.isIntersecting)frame=requestAnimationFrame(draw);
  });
  visible.observe(canvas);
  return ()=>{cancelAnimationFrame(frame);visible.disconnect();observer.disconnect()};
}
