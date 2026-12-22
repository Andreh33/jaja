import * as T from 'three';
import type { Yard } from './puebla';

// All street lettering, enamel and the original adult-education mural
// share a single generated atlas. Leave padding for minification.
function draw(mobile:boolean){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas'),scale=mobile?.5:1;
  canvas.width=1024*scale;canvas.height=1024*scale;
  const c=canvas.getContext('2d');
  if(!c)return;
  c.scale(scale,scale);
  const rectangle=(x:number,y:number,w:number,h:number,tint:string)=>{
    c.fillStyle=tint;c.fillRect(x,y,w,h);
  };
  const circle=(x:number,y:number,r:number,tint:string)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=tint;c.fill();
  };
  const word=(v:string,x:number,y:number,size:number,tint:string,face='Arial')=>{
    c.fillStyle=tint;c.font='bold '+size+'px '+face;c.textAlign='center';c.textBaseline='middle';
    c.fillText(v,x,y);
  };
  const paper='#fffdf2',carbon='#202834';
  rectangle(0,0,1024,1024,carbon);
  const emblem=(x:number,y:number,r:number)=>{
    const g=c.createLinearGradient(x,y-r,x,y+r);
    g.addColorStop(0,'#ffb537');g.addColorStop(.53,'#fa791b');g.addColorStop(.56,'#ec431f');g.addColorStop(1,'#c71c12');
    c.fillStyle=g;c.beginPath();c.ellipse(x,y,r,r*.79,-.08,0,Math.PI*2);c.fill();
    c.fillStyle=paper;c.beginPath();c.ellipse(x,y+5,r*1.29,r*.11,-.059,0,Math.PI*2);c.fill();
  };
  emblem(103,59,61);
  word('REPSOL',393,69,91,paper);
  rectangle(0,128,626,91,'#b52e20');
  word('PIZZA STAR',301,179,73,paper);
  rectangle(0,224,626,92,'#21201e');
  word('Y A N T A R',308,275,66,'#f8e6bd','Georgia');
  rectangle(0,320,626,92,'#164e95');
  word('Liverpool School',305,370,60,paper,'Georgia');
  rectangle(0,416,626,94,'#f5eedb');
  word('CEPA   EUGENIA DE MONTIJO',313,468,36,'#204449');
  // Radar and S-13. Paint both sides of each cantilevered housing.
  rectangle(643,0,182,220,'#283139');
  circle(734,80,68,'#ed3d31');circle(734,80,56,paper);
  word('30',734,85,66,carbon);word('km/h',734,182,34,'#f5aa3c');
  rectangle(832,0,192,190,paper);rectangle(839,7,178,176,'#175696');
  c.beginPath();c.moveTo(928,19);c.lineTo(1009,159);c.lineTo(847,159);c.closePath();c.fillStyle=paper;c.fill();
  circle(932,74,10,carbon);c.strokeStyle=carbon;c.lineCap='round';c.lineWidth=9;
  for(const [x,y,a,b] of [[928,90,923,110],[926,93,901,109],[926,93,950,108],[924,111,905,135],[924,111,951,135]]){
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
  }
  for(let i=0;i<6;i++)rectangle(862+i*23,145,14,9,carbon);
  word('REPSOL',823,467,74,paper);
  emblem(821,325,112);
  // A breeze carries paper hearts from an open book into a blue sky.
  const g=c.createLinearGradient(0,520,0,1024);
  g.addColorStop(0,'#4aa3cb');g.addColorStop(1,'#99d6d3');c.fillStyle=g;c.fillRect(0,520,1024,504);
  for(let i=0;i<34;i++){
    const x=(i*163)%1031,y=576+(i*83)%389;
    circle(x,y,1+i%6,'#ddf0da');
  }
  const heart=(x:number,y:number,r:number,a:number,tint:string)=>{
    c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);
    c.beginPath();c.moveTo(0,.84);c.bezierCurveTo(-1.9,-.35,-.67,-1.47,0,-.52);
    c.bezierCurveTo(.55,-1.48,1.93,-.33,0,.84);c.fillStyle=tint;c.fill();c.restore();
  };
  for(let i=0;i<11;i++)heart(399+i*53,794-i*16+52*Math.sin(i*1.42),21+9*(i%4),.52*Math.cos(2.2*i),['#f5d044','#d84c48','#f6f1d0'][i%3]);
  circle(194,688,89,'#273445');circle(239,707,61,'#bf7049');circle(142,634,47,'#273445');
  circle(262,700,5,carbon);
  c.beginPath();c.moveTo(76,1024);c.quadraticCurveTo(64,724,230,759);
  c.quadraticCurveTo(295,745,380,1024);c.fillStyle='#ffcb32';c.fill();
  c.beginPath();c.moveTo(197,805);c.lineTo(299,942);c.lineTo(438,857);
  c.lineWidth=43;c.strokeStyle='#e49d25';c.stroke();circle(456,846,21,'#be714a');
  c.beginPath();c.moveTo(375,802);c.lineTo(480,849);c.lineTo(606,786);
  c.lineWidth=24;c.strokeStyle=paper;c.stroke();
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}
const plots=[
  [7,6,611,111],[5,131,611,84],[5,229,611,81],[5,326,611,81],[5,421,611,83],
  [647,4,175,211],[833,1,190,188],[636,228,381,280],[4,526,1016,492],
];
export function signs(f:Yard){
  const coords:number[]=[],uv:number[]=[],ids:number[]=[];
  function label(which:number,x:number,y:number,z:number,w:number,h:number){
    const base=coords.length/3,[u,v,a,b]=plots[which];
    for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
      coords.push(...f.point(x+w*(i-.5),y+h*(j-.5),z));
      uv.push((u+a*i)/1024,1-(v+b*(1-j))/1024);
    }
    ids.push(base,base+1,base+2,base,base+2,base+3);
  }
  function finish(group:T.Group,mobile:boolean){
    const texture=draw(mobile);
    if(!texture)return;
    for(let i=0;i<coords.length;i+=3){coords[i]-=group.position.x;coords[i+2]-=group.position.z;}
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(ids);g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({map:texture,roughness:.67,emissiveMap:texture,emissive:0x54514d});
    const mesh=new T.Mesh(g,m);
    mesh.name='Colón · rótulos, pictogramas y mural';
    mesh.receiveShadow=true;
    group.add(mesh);
  }
  return {label,finish};
}
export type Lettering=ReturnType<typeof signs>['label'];
