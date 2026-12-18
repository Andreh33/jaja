import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { join } from 'node:path';
import { decodeScreen, collections } from '@/lib/showroom';

export async function GET(_request:Request,{params}:{params:Promise<{selection:string}>}){
  const selection=decodeScreen((await params).selection);
  if(!selection)return new Response('Selección no válida',{status:404});
  const c=collections[selection.scene];
  const art=c.film ? 'estudio/'+c.film+'.webp' : 'proyectos/quality-homes.webp';
  const src='data:image/jpeg;base64,'+(await sharp(join(process.cwd(),'public',art)).resize(740,620).jpeg({quality:86}).toBuffer()).toString('base64');
  return new ImageResponse(<div style={{display:'flex',height:'100%',width:'100%',background:'#07131c',color:'#f4fbff',alignItems:'center',padding:60}}>
    <div style={{display:'flex',flexDirection:'column',width:'51%',height:'100%',justifyContent:'space-between'}}>
      <span style={{display:"flex",fontSize:29,color:'#6ae1fc'}}>LATECH TV  /  {c.title}</span>
      <span style={{fontSize:74,letterSpacing:-4,lineHeight:1}}>{c.items[selection.left][0]+' + '+c.items[selection.right][0]}</span>
      <span style={{fontSize:30}}>Abre la demo y gira la tele.</span>
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse uses embedded, local data. */}
    <img alt="" src={src} width={530} height={420} style={{objectFit:'cover',borderRadius:32,border:'10px solid #264a60'}}/>
  </div>,{width:1200,height:630,headers:{'Cache-Control':'public, max-age=86400'}});
}
