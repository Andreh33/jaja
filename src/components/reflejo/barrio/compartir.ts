import type {Entry} from './hemeroteca';

export function ilustracion(entry:Pick<Entry,'title'|'detail'|'image'>){
 return entry.image||(/montijo|verbena|feria|supermercado|autos rs/i.test(entry.title+' '+entry.detail)
  ?'/district/reflejo/portada-montijo.webp':'/district/reflejo/portada-vega.webp');
}

export async function cover(entry:Entry,date:string,club?:string){
 const canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=1350;
 const g=canvas.getContext('2d');if(!g)throw Error('Canvas');
 g.fillStyle='#efe8d5';g.fillRect(0,0,1080,1350);
 g.fillStyle='#142e31';g.textAlign='center';g.font='900 155px Georgia';g.fillText('El Reflejo',540,188,970);
 g.fillRect(62,222,956,6);g.fillRect(62,296,956,2);
 g.font='bold 27px monospace';g.fillText('LA VEGA    /    '+date.toUpperCase()+'    /    LATECH',540,270,920);
 const img=new Image();img.src=ilustracion(entry);await img.decode();
 const w=Math.min(img.width,img.height*956/552),h=w*552/956;
 g.drawImage(img,(img.width-w)/2,(img.height-h)/2,w,h,62,330,956,552);
 g.textAlign='left';g.fillStyle='#a23c27';g.font='bold 30px monospace';g.fillText((club??'Crónica local').toUpperCase(),62,950,940);
 g.fillStyle='#142e31';g.font='bold 76px Georgia';
 let text='',line=0;
 for(const word of entry.title.split(' ')){
   if(g.measureText(text+word).width>942&&line<2){
    g.fillText(text,62,1040+line*80,951);text='';line++;
   }
   text+=word+' ';
 }
 g.fillText(text,62,1040+line*80,951);
 g.fillRect(62,1247,956,2);g.font='bold 28px Georgia';g.fillText(entry.detail,62,1301,940);
 return new Promise<File>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(new File([blob],'El-Reflejo.jpg',{type:blob.type})):reject(), 'image/jpeg',.91));
}
export async function share(file:File){
 if(navigator.share&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file],title:'El Reflejo'});return}catch(e){
    if(e instanceof Error&&e.name==='AbortError')return;
  }
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
