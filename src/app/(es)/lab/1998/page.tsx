import type { Metadata } from 'next';
import { projects } from '@/lib/projects';
import Desktop from './Desktop';

export const metadata: Metadata = {
  title:'Latech 1998 · Disquete encontrado',
  description:'Un escritorio de otra época con dos juegos propios, un televisor y las pruebas descartadas del estudio.',
  robots:{index:false,follow:true},
};
export default function RetroPage() {
  return <Desktop archive={projects.map(({name,id,image,sector})=>({name,id,image,sector}))}/>;
}
