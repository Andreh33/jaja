import { finishes } from '../district/brand-catalog';
import { projects } from '../../lib/projects';
import type {Part} from './city';

export const letteringOrder:string[]=["colegio-santo-tomas","granja-orea","f5-arquitectos","quality-homes","megias-frutas","zonasport","panelex","monopatinmonkey","toldos-noa","autoescuela-agora","precios-locos","los-leones-nuptiae","my-special-hair","gigantes-street-food","autos-rs-montijo","jdc-gallery","05-maquinaria","gonzalez-del-viejo"];
const brands=new Map(projects.map(p=>[p.id,p]));
export const titleOf=(id:string)=>brands.get(id)?.name??'';
export const chosenProject=(id:string)=>brands.get(id);

const captions:Record<string,[string,string,string,string]>={
 'colegio-santo-tomas':['Colegio','Santo Tomás','#133f28','Georgia,serif'],
 'monopatinmonkey':['MONOPATÍN','MONKEY','#efebde','Arial,sans-serif'],
 'granja-orea':['GRANJA OREA','OREA CAMP','#143a2f','Georgia,serif'],
 'los-leones-nuptiae':['LOS LEONES','NUPTIAE','#332822','Georgia,serif'],
 'toldos-noa':['TOLDOS','NOA','#f1bd42','Arial,sans-serif'],
 'zonasport':['ZONA','SPORT','#29285c','Arial,sans-serif'],
};

// The sprite sheet contains the exact client artwork, in the original proportions.
// The physical sign also carries a caption for compact, symbol-only logos.
export function paintSignature(c:CanvasRenderingContext2D,image:HTMLImageElement,part:Part,x:number,y:number){
 const id=part.brand!,i=letteringOrder.indexOf(id);
 if(i<0||!finishes[id])return;
 const {back,aspect}=finishes[id];
 const sx=i%3*1024,sy=Math.floor(i/3)*336;
 const sw=Math.min(980,Math.round(316*aspect)),sh=Math.round(sw/aspect);
 const w=part.w/part.h*88;
 const decal=!!part.decal;
 const orea=id==='granja-orea';
 const background=decal?part.color:orea?'#efeed4':back;
 c.save();c.translate(x+256,y+44);
 c.scale(492/w,.928);
 c.fillStyle=background;
 if(decal&&part.d<.005)c.clearRect(-w*.519,-48,w*1.038,96);
 else c.fillRect(-w*.54,-48,w*1.08,96);
 if(id==='colegio-santo-tomas'&&!decal&&w>9*88){
  c.fillStyle='#175246';c.fillRect(-w*.54,-48,w*1.08,96);
  const gold=c.createLinearGradient(0,-38,0,38);
  gold.addColorStop(0,'#ffdea2');gold.addColorStop(.33,'#f3d982');gold.addColorStop(.62,'#d59a2c');gold.addColorStop(1,'#edc973');
  c.drawImage(image,sx+Math.floor((1024-sw)/2),sy+Math.floor((336-sh)/2),sw,sh,-w*.463,-36,72*aspect,72);
  for(const sign of [-1,1]){
   c.save();c.translate(-w*.131,0);c.scale(sign,1);
   c.strokeStyle=gold;c.lineWidth=1.6;c.beginPath();c.arc(130,0,38,-1.24,1.24);c.stroke();
   for(let j=0;j<13;j++){
    c.rotate(.01);c.save();c.translate(130,0);c.rotate(-1.21+j*.184);c.fillStyle=gold;
    c.beginPath();c.ellipse(39,0,5.08,1.76,j%2?.54:-.54,0,Math.PI*2);c.fill();c.restore();
   }
   c.restore();
  }
  c.textBaseline='middle';c.fillStyle=gold;c.textAlign='left';c.font='700 91px Georgia,serif';c.fillText('50',-w*.314,3,111);
  c.fillStyle='#fdf0dc';c.font='700 26px Georgia,serif';c.fillText('ANIVERSARIO',-w*.18,-9,162);
  c.font='italic 22px Georgia,serif';c.fillText('50 años educando juntos',-w*.18,17,163);
  c.textAlign='center';c.font='700 13px Arial,sans-serif';
  c.fillText('VALORES  ·  COMUNIDAD  ·  FORMACIÓN',w*.266,-18,w*.31);
  c.fillText('FUTURO    ·    COMPROMISO',w*.266,0,w*.31);
  c.fillStyle=gold;c.font='italic 23px Georgia,serif';c.fillText('Preparados para todo',w*.266,21,w*.31);
  c.restore();return;
 }
 if(!decal&&id==='monopatinmonkey'&&w>215){
  // The door in Tarragona uses a longer lock-up than the standalone mascot.
  const span=Math.min(w*.93,271);
  const mark=71;
  c.drawImage(image,sx+Math.floor((1024-sw)/2),sy+Math.floor((336-sh)/2),sw,sh,-span/2,-mark/2,mark*aspect,mark);
  c.translate(-span/2+mark*aspect+7,0);
  c.scale((span-mark*aspect-7)/188,1);
  c.transform(1,0,-.21,1,0,0);
  c.textBaseline='middle';c.lineJoin='round';
  const word=(v:string,at:number,b:number,h:number,max:number,ink:string,edge:string,line:number)=>{
   c.font='900 '+h+'px Arial Black,Arial,sans-serif';
   c.save();c.translate(at,b);c.scale(max/c.measureText(v).width,1);
   c.strokeStyle=edge;c.lineWidth=line;c.strokeText(v,0,0);
   c.fillStyle=ink;c.fillText(v,0,0);c.restore();
  };
  word('MONO',1,-25,16,96,'#e22b2e','#fff0d7',.77);
  word('SINCE 2017',103,-24,11,77,'#fff0d7','#141113',.75);
  word('PATÍN',0,.8,39,184,'#30267d','#f8ebcf',2.03);
  word('La casa de los patinetes',4,28,12,174,'#fff6df','#18171a',.91);
  c.restore();return;
 }
 const caption=!decal&&w>398?captions[id]:undefined;
 const width=Math.min(w*(caption?.36:decal?.987:.912),aspect*(decal?86:orea?78:74));
 const h=width/aspect;
 const single=caption&&w>650;
 const capWidth=caption?Math.min(single?428:232,w*.62):0;
 const space=caption?Math.min(28,w*.053):0;
 const px=-(width+capWidth+space)/2;
 c.save();
 if(!decal){
  if(orea){
   c.fillStyle='#153824';
   c.beginPath();c.arc(px+width*.5,0,h*.546,0,Math.PI*2);c.fill();
   c.filter='contrast(124%) brightness(93%)';
  }else if(id==='05-maquinaria')c.filter='contrast(120%)';
 }
 c.drawImage(image,sx+Math.floor((1024-sw)/2),sy+Math.floor((336-sh)/2),sw,sh,px,-h*.5,width,h);
 c.restore();
 if(caption){
  const [a,b,color,font]=caption;
  c.fillStyle=color;c.textAlign='left';c.textBaseline='middle';
  const edge=px+width+space;
  if(single){
   c.font='700 37px '+font;
   c.fillText(a+' '+b,edge,2,capWidth);
  }else{
   c.font='600 25px '+font;c.fillText(a,edge,-15,capWidth);
   c.font='700 32px '+font;c.fillText(b,edge,15,capWidth);
  }
 }
 if(!decal){
  const g=c.createLinearGradient(0,-44,0,44);
  g.addColorStop(0,'rgba(24,22,18,.21)');g.addColorStop(.095,'rgba(30,22,14,0)');
  g.addColorStop(.56,'rgba(234,216,190,.025)');g.addColorStop(.9,'rgba(11,28,44,.03)');g.addColorStop(1,'rgba(14,22,28,.19)');
  c.fillStyle=g;c.fillRect(-w/2,-44,w,88);
 }
 c.restore();
}
