import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import { Demonstration } from '@/components/showroom/Showroom';
import { decodeScreen, collections } from '@/lib/showroom';

type Props = {params:Promise<{selection:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {selection}=await params;
  const state=decodeScreen(selection);
  if(!state)return {};
  const c=collections[state.scene];
  const title=c.items[state.left][0]+' y '+c.items[state.right][0]+' · '+c.title;
  const base=process.env.LATECH_LOCAL_PREVIEW==='1'?'http://127.0.0.1:3028':'';
  return {title,description:'Abre esta selección de Latech y prueba cómo recibirías una consulta.',robots:{index:false,follow:true},openGraph:{title,images:[base+'/demo/'+selection+'/tarjeta']}};
}
export default async function Demo({params}:Props){
  const selection=decodeScreen((await params).selection);
  if(!selection)notFound();
  return <><Navbar/><main id="main-content"><Demonstration key={JSON.stringify(selection)} initial={selection}/></main></>;
}
