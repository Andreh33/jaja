import * as T from 'three';

type Rect=[number,number,number,number];
const zafra:Rect=[4,4,498,364],exit:Rect=[524,4,143,143],wc:Rect=[688,4,117,143],
 extinguisher:Rect=[844,4,159,264],poster:Rect=[523,169,185,304],camera:Rect=[726,174,94,171],
 serial:Rect=[4,392,498,95],emergency:Rect=[842,316,166,91];

// One local print sheet for all textiles and notices. No photographs,
// network requests or separate canvas uploads per passenger seat.
function sheet(){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');
 canvas.width=1024;canvas.height=512;
 const context=canvas.getContext('2d');if(!context)return null;
 const c=context;
 const black='#242126',green='#264639',burgundy='#682e45',white='#f3ede5';
 function panel(area:Rect,color:string){
  c.setTransform(1,0,0,1,area[0],area[1]);c.fillStyle=color;
  c.fillRect(-2,-2,area[2]+4,area[3]+4);
 }
 function text(copy:string,x:number,y:number,n:number,color=black){
  c.textAlign='center';c.fillStyle=color;c.font='bold '+n+'px Arial, sans-serif';c.fillText(copy,x,y);
 }
 function poly(color:string,points:number[]){
  c.fillStyle=color;c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.fill();
 }
 function dot(x:number,y:number,r:number,color:string){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 panel(zafra,'#edeae7');
 const fold=c.createLinearGradient(0,0,0,364);
 fold.addColorStop(0,'#fffaf5');fold.addColorStop(.28,'#edebea');fold.addColorStop(1,'#d3d4d8');
 c.fillStyle=fold;c.fillRect(0,0,498,364);
 text('571ª FIG ZAFRA',249,105,47,'#382835');
 text('Del 26 de Septiembre al 1 de Octubre de 2024',249,143,17);
 text('La Feria a tu alcance en',249,178,16);
 text('nuestros trenes especiales',249,199,16);
 c.font='italic bold 40px Georgia, serif';c.fillStyle=burgundy;c.fillText('fenfe',249,245);
 const grey='#535763';
 poly(grey,[35,249,35,183,75,179,93,163,89,145,106,160,119,145,118,166,129,195,120,204,101,197,86,203,81,249]);
 poly(grey,[374,182,391,185,409,176,425,181,407,195,423,211,455,209,455,244,406,244,400,209]);
 c.fillStyle=burgundy;c.fillRect(36,307,427,12);
 for(const [x,w,h] of [[43,42,49],[89,24,21],[127,47,19],[180,44,32],[215,70,43],[282,46,34],[339,24,20],[378,43,12],[433,18,53]]){
  c.fillRect(x,309-h,w,h);for(let i=0;i<w;i+=10)c.fillRect(x+i,303-h,5,7);
 }
 c.fillRect(440,238,3,33);
 c.fillStyle='#e2dfe1';c.fillRect(70,289,11,18);c.fillRect(440,271,4,18);
 panel(exit,green);dot(81,28,12,white);
 poly(white,[14,39,39,17,51,17,51,48,68,34,81,45,103,63,94,73,76,58,66,79,91,92,91,127,76,127,74,102,48,89,33,117,10,117,10,104,24,104,49,65,41,58,28,70,18,62,38,38]);
 text('↓',119,122,66,white);
 panel(wc,black);text('WC',58,42,38,white);
 for(const x of [30,86]){
  dot(x,65,10,white);c.fillStyle=white;c.fillRect(x-9,80,18,45);
  if(x===30)poly(white,[x,74,x+21,114,x-21,114]);
 }
 panel(extinguisher,'#dedace');c.strokeStyle='#756f64';c.lineWidth=4;c.strokeRect(12,10,135,241);
 c.fillStyle='#ae1420';c.fillRect(73,71,35,140);
 poly('#be1520',[28,39,104,52,111,76,85,81,29,60]);c.fillStyle=black;
 for(const y of [81,182])c.fillRect(33,y,96,7);
 c.fillRect(42,83,4,99);text('EXTINTOR',80,237,17);
 panel(poster,white);
 c.strokeStyle='#acaba1';c.lineWidth=3;
 for(let i=0;i<14;i++){
  c.beginPath();c.moveTo(6+i*11,8);c.lineTo(22+i*11,67);c.lineTo(9+i*11,142);c.stroke();
 }
 c.strokeStyle=burgundy;c.lineWidth=8;c.beginPath();c.moveTo(11,63);c.lineTo(91,92);c.lineTo(167,29);c.stroke();
 dot(90,92,10,burgundy);dot(90,92,6,white);
 c.fillStyle=burgundy;c.fillRect(12,150,161,87);c.fillRect(8,272,169,18);
 text('MEDIA DISTANCIA',92,174,14,white);text('MONTIJO',92,205,20,white);
 panel(camera,'#d89632');c.fillStyle=white;c.fillRect(5,6,84,66);
 poly(black,[17,21,32,14,79,32,66,54,24,36,23,49,15,48]);text('AVISO',47,94,18);
 for(let i=0;i<6;i++)c.fillRect(6,104+i*9,i%2?70:82,4);
 panel(serial,'#dfd9cf');text('90-71-7-599-004-9',249,70,48);
 panel(emergency,green);text('SALIDA',83,38,25,white);text('↓',83,82,42,white);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return texture;
}

export function notices(){
 const positions:number[]=[],uv:number[]=[],indices:number[]=[];
 function ribbon(side:number,z:number,width:number,rows:number[][],region:Rect){
  const [u,v,w,h]=region;
  for(const [j,[x,y,t]] of rows.entries()){
   const first=positions.length/3;
   for(const k of [0,1]){
    positions.push(x,y,z+side*width*(k-.5));
    uv.push((u+k*w)/1024,1-(v+t*h)/512);
   }
   if(j)indices.push(first-2,first-1,first,first,first-1,first+1);
  }
 }
 function cloth(x:number,z:number){
  const s=Math.sign(x);
  ribbon(s,z,.273,[
   [x+s*.033,1.751,1],[x+s*.041,1.805,.736],[x+s*.047,1.921,.302],
   [x+s*.057,1.974,.107],[x+s*.082,2.005,.014],[x+s*.13,2.021,0],
   [x+s*.181,2.019,0],[x+s*.226,2.004,0],[x+s*.243,1.975,0],[x+s*.247,1.952,0],
  ],zafra);
 }
 function end(s:number,wall:number){
  function sign(x:number,y:number,w:number,h:number,area:Rect){
   ribbon(s,x*s,w,[[wall,y-h/2,1],[wall,y+h/2,0]],area);
  }
  sign(-.568,2.611,.142,.142,exit);
  sign(-.504,2.216,.094,.116,wc);
  sign(-.691,2.299,.216,.33,poster);
  sign(.599,2.616,.091,.166,camera);
  sign(.892,2.21,.193,.318,extinguisher);
  sign(-.759,2.513,.182,.036,serial);
  sign(1.196,1.672,.125,.068,emergency);
 }
 function build(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const map=sheet(),material=new T.MeshBasicMaterial({map,side:T.DoubleSide});
  const mesh=new T.Mesh(geo,material);
  mesh.name='599 · Fundas de Zafra y señalización';
  return mesh;
 }
 return {cloth,end,build};
}
