import type {Part} from './city';

type Pen=CanvasRenderingContext2D;

function flourish(c:Pen,x:number,y:number,ink:string){
 c.save();c.translate(x,y);
 c.strokeStyle=ink;c.fillStyle=ink;c.lineWidth=1.42;
 c.beginPath();c.moveTo(0,-29);c.lineTo(0,29);c.stroke();
 for(let i=0;i<4;i++){
  c.rotate(Math.PI*.5);
  c.beginPath();
  c.moveTo(0,1);c.bezierCurveTo(-3,6,-6,9,0,15);c.bezierCurveTo(6,9,3,6,0,1);c.fill();
  c.fillRect(-1.4,16,2.8,2.8);
 }
 c.rotate(Math.PI*.25);
 c.fillStyle='#bc8a45';c.fillRect(-5,-5,10,10);
 c.fillStyle='#f9efd6';c.fillRect(-2,-2,4,4);
 c.restore();
}

function cornice(c:Pen,ink:string){
 // Two lines of cobalt slip around a warm stoneware panel.
 c.save();
 c.strokeStyle=ink;c.lineWidth=3.25;c.strokeRect(16,6.8,480,74.4);
 c.lineWidth=1.29;c.strokeRect(20.8,11.3,470.4,65.4);
 c.strokeStyle='#c39855';c.lineWidth=1.22;
 c.beginPath();
 c.moveTo(67,14.4);c.lineTo(445,14.4);c.moveTo(67,73.6);c.lineTo(445,73.6);c.stroke();
 for(const x of [44,468]){
  flourish(c,x,44,ink);
  for(const y of [15.4,72.6]){
   c.save();c.translate(x-16,y);c.rotate(Math.PI*.25);
   c.fillStyle=ink;c.fillRect(-2.2,-2.2,4.4,4.4);c.restore();
   c.save();c.translate(x+16,y);c.rotate(Math.PI*.25);
   c.fillStyle=ink;c.fillRect(-2.2,-2.2,4.4,4.4);c.restore();
  }
 }
 c.restore();
}

export function paintLettering(c:Pen,part:Part,x:number,y:number){
 c.save();c.translate(x,y);
 const ink=part.ink??'#fff3cb';
 c.fillStyle=part.color;c.fillRect(0,0,512,88);
 const historic=part.serif===true;
 if(historic)cornice(c,ink);
 const text=part.text!;
 const font=historic?'bold 57px Georgia, "Times New Roman", serif':'bold 54px Arial, sans-serif';
 c.font=font;c.textAlign='left';c.textBaseline='alphabetic';
 const tracking=historic?4.7:1.75;
 const width=c.measureText(text).width+tracking*(text.length-1);
 const max=historic?371:450;
 const maxScale=(part.h*5.82/part.w)*(historic?1.12:1.07);
 const sx=Math.min(max/width,maxScale);
 const m=c.measureText('H');
 const baseline=44+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5;
 c.save();c.translate(256-sx*width*.5,baseline);
 c.scale(sx,1);
 for(const ch of text){
  if(historic){
   c.fillStyle='#b59461';c.fillText(ch,1.21,1.29);
   c.strokeStyle=ink;c.lineWidth=.85;c.strokeText(ch,0,0);
  }
  c.fillStyle=ink;c.fillText(ch,0,0);
  c.translate(c.measureText(ch).width+tracking,0);
 }
 c.restore();
 if(historic){
  const n=Math.max(2,Math.round(part.w/part.h));
  for(let i=1;i<n;i++){
   const x=12+488*i/n;
   c.fillStyle='#5639123d';c.fillRect(x-1,0,1.68,88);
   c.fillStyle='#fffffc77';c.fillRect(x+.68,0,1.02,88);
  }
 }
 const glaze=c.createLinearGradient(0,2,0,86);
 glaze.addColorStop(0,'rgba(61,30,7,.25)');glaze.addColorStop(.09,'rgba(110,69,34,.04)');
 glaze.addColorStop(.29,'rgba(255,230,174,.04)');glaze.addColorStop(.69,'rgba(246,239,214,.015)');
 glaze.addColorStop(.91,'rgba(97,48,20,.04)');glaze.addColorStop(1,'rgba(71,30,3,.18)');
 c.fillStyle=glaze;c.fillRect(0,0,512,88);
 c.restore();
}
