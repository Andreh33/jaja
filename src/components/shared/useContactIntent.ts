'use client';
import { useEffect, useState } from 'react';
import { showroomBrief, scenes, type Scene } from '@/lib/showroom';
import { whatsappLink } from '@/lib/stripe-links';

const services:Record<string,string>={
  '/tienda/web':'una página web para mi negocio',
  '/tienda/online':'una tienda con catálogo y pagos',
  '/tienda/seo':'revisar cómo aparece mi web en los buscadores',
  '/tienda/agente-ia':'un asistente para atender consultas',
};
export function useContactIntent(path:string){
  const [scene,setScene]=useState<Scene|null>(null);
  useEffect(()=>{
    const sync=()=>{
      const active=document.querySelector<HTMLElement>('[data-interested]')?.dataset.interested;
      setScene(scenes.find(key=>key===active)??null);
    };
    sync();
    window.addEventListener('latech:interest',sync);
    return ()=>window.removeEventListener('latech:interest',sync);
  },[path]);
  if(scene && path==='/')return whatsappLink(showroomBrief(scene));
  const service=services[path];
  return whatsappLink(service?'Hola, Latech. Me interesa '+service+'. ¿Podemos hablar?':'Hola, Latech. Me gustaría hablar de mi proyecto.');
}
