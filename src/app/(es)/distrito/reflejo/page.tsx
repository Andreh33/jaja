import Link from "next/link";
import type { Metadata,Viewport } from 'next';
import Experience from '@/components/reflejo/Experience';

export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#0b242a'};
export const metadata:Metadata={
 title:'Reflejo · Juego 3D del Distrito',
 description:'Explora el puerto del Distrito Latech en un juego 3D sin misiones. Elige una figura, desmonta la ciudad y vuelve a construirla a solas o con hasta cuatro amigos.',
 manifest:'/district/reflejo/manifest.webmanifest',
 appleWebApp:{capable:true,title:'Reflejo',statusBarStyle:'black-translucent'},
 alternates:{canonical:'/distrito/reflejo'},
 openGraph:{
 title:'Reflejo · Al otro lado del Distrito Latech',
 description:'Un pueblo al borde del mar. Dieciocho negocios de nuestro distrito. Un mundo que puedes desmontar y reconstruir.',
 url:'/distrito/reflejo',
 images:['/district/reflejo.webp'],
 },
 twitter:{card:'summary_large_image',title:'Reflejo · Distrito Latech',description:'Entra en la otra cara del Distrito. Un juego 3D para una a cinco personas.',images:['/district/reflejo.webp']},
};

export default function GamePage(){
 return <main id="main-content" tabIndex={-1}><Experience/><noscript>Activa JavaScript para jugar en 3D. <Link href="/distrito">Volver a la calle</Link>.</noscript></main>;
}
