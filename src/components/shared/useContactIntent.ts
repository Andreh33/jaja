'use client';
import { useEffect, useState } from 'react';
import { projectType } from '@/lib/commercial-navigation';
import { showroomBrief, scenes, type Scene } from '@/lib/showroom';
import { whatsappLink } from '@/lib/stripe-links';

const services: Record<string, string> = {
  web: 'una página web para mi negocio',
  tienda: 'una tienda con catálogo y pagos',
  seo: 'revisar cómo aparece mi web en los buscadores',
  ia: 'un asistente para atender consultas',
};
/** Suppress the generic conversation only where a form can prepare a more useful message.
 * Never read the draft or keep the business details in an extra URL. */
function useInquiryActive(path: string) {
  const [activePath, setActivePath] = useState('');
  useEffect(() => {
    // Limit DOM work to pages that embed the shared enquiry. No observers in a demo, TV or checkout.
    if (!['/', '/tienda', '/tienda/online', '/tienda/web', '/tienda/seo'].includes(path)) return;
    const visible = new Set<Element>();
    const selector = 'form[data-project-inquiry]';
    const update = () => setActivePath(visible.size || document.activeElement?.closest(selector) ? path : '');
    const focus = () => queueMicrotask(update);
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) visible.add(entry.target);
                else visible.delete(entry.target);
              }
              update();
            },
            { rootMargin: '-76px 0px -64px 0px' },
          );
    let pending: MutationObserver | undefined;
    function observe() {
      const forms = document.querySelectorAll(selector);
      if (!forms.length) return false;
      pending?.disconnect();
      forms.forEach((form) => observer?.observe(form));
      return true;
    }
    if (!observe() && observer && typeof MutationObserver !== 'undefined') {
      // A client navigation may commit its shell before the form is streamed.
      pending = new MutationObserver(observe);
      pending.observe(document.body, { childList: true, subtree: true });
    }
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', focus);
    return () => {
      pending?.disconnect();
      observer?.disconnect();
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', focus);
    };
  }, [path]);
  return activePath === path;
}
export function useContactIntent(path: string) {
  const active = useInquiryActive(path);
  const [scene, setScene] = useState<Scene | null>(null);
  useEffect(() => {
    const sync = () => {
      const active = document.querySelector<HTMLElement>('[data-interested]')?.dataset.interested;
      setScene(scenes.find((key) => key === active) ?? null);
    };
    sync();
    window.addEventListener('latech:interest', sync);
    return () => window.removeEventListener('latech:interest', sync);
  }, [path]);
  if (active) return null;
  if (scene && path === '/') return whatsappLink(showroomBrief(scene));
  const service = services[projectType(path) ?? ''];
  return whatsappLink(
    service
      ? 'Hola, Latech. Me interesa ' + service + '. ¿Podemos hablar?'
      : 'Hola, Latech. Me gustaría hablar de mi proyecto.',
  );
}
