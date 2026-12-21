import {extent,bounds,coastline} from './geography';
import type {Ground} from './ground';
import type {Place} from './city';

// A print of this exact state, without identities, tokens, URLs or map analytics.
export function press(ground:Ground,places:Place[],bridge:number){
 const sheet=document.createElement('canvas');
 sheet.width=1440;sheet.height=1600;
 const g=sheet.getContext('2d',{alpha:false})!;
 const paper='#f9ebc8',blue='#163b47',sun='#ef603d';
 g.fillStyle=paper;g.fillRect(0,0,1440,1600);
 g.fillStyle=blue;g.textAlign='left';g.font='800 44px Arial';
 g.fillText('DISTRITO LATECH',76,106);
 g.font='24px monospace';g.textAlign='right';g.fillText('IMPRENTA DE MAR   /   EDICIÓN ÚNICA',1364,102);
 g.fillRect(76,134,1288,3);
 g.textAlign='left';g.font='900 158px Arial';g.fillText('REFLEJO',70,290);
 const broken=ground.broken.size;
 g.fillStyle=sun;g.font='bold 80px monospace';g.textAlign='right';g.fillText(String(broken).padStart(4,'0'),1363,246);
 g.font='22px monospace';g.fillText('PIEZAS AUSENTES',1360,286);
 const scale=Math.min(1230/extent.x,982/extent.z);
 g.save();g.translate(720,840);g.scale(scale,scale);
 g.translate(-(bounds.west+bounds.east)/2,-(bounds.north+bounds.south)/2);
 g.fillStyle=blue;g.fillRect(bounds.west-8,bounds.north-8,extent.x+16,extent.z+16);
 g.fillStyle=paper;
 for(const [w,n,e,s] of coastline)g.fillRect(w,n,e-w,s-n);
 g.save();
 g.beginPath();g.rect(bounds.west,bounds.north,extent.x,extent.z);g.clip();
 for(const y of [-1,0,1]){
  for(const item of ground.pieces){
   const {part,dead,box}=item;
   if(dead||box.max.y<-.01)continue;
   if(y===-1&&!part.fixed||y===0&&(part.fixed||box.max.y>=3.3)||y===1&&(part.fixed||box.max.y<3.3))continue;
   g.save();g.translate(part.x,part.z);g.rotate(-(part.ry??0));
   g.fillStyle=y<0?'#ead6a9':y===1?blue:'#87a99b';
   if(part.shape&&part.shape!=='box'){
    g.beginPath();g.ellipse(0,0,part.w/2,part.d/2,0,0,Math.PI*2);g.fill();
   }else g.fillRect(-part.w*.5,-part.d*.5,part.w,part.d);
   g.restore();
  }
 }
 g.fillStyle=sun;
 if(!bridge)g.fillRect(-2.2,39.7,4.4,15);
 else for(const z of [39.7,52.7])g.fillRect(-2.2,z,4.4,2);
 for(const id of ground.broken){
  const piece=ground.pieces[id];
  g.beginPath();g.arc(piece.part.x,piece.part.z,.65,0,2*Math.PI);g.fill();
 }
 g.restore();g.restore();
 g.fillStyle=blue;g.fillRect(77,1418,1287,3);g.textAlign='left';
 g.font='bold 28px Arial';g.fillText('EL PUERTO Y SUS TALLERES',76,1485);
 g.font='24px monospace';g.fillText(places.length+' lugares   ·   '+(bridge?'Pasarela abierta':'Pasarela bajada'),76,1534);
 g.fillStyle=sun;g.beginPath();g.arc(1298,1506,52,Math.PI,0);g.fill();
 for(let i=0;i<3;i++)g.fillRect(1238+i*12,1515+i*13,120-24*i,7);
 return new Promise<Blob>((resolve,reject)=>sheet.toBlob(b=>b?resolve(b):reject(new Error('No se pudo imprimir el plano.')),'image/png'));
}
