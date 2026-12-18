'use client';
import { useState, useRef, useEffect } from 'react';
import { FileDown } from 'lucide-react';
import styles from '../lesson.module.css';

const anchors = [
  ['clase', 'Vídeo'],
  ['guia', 'Guía'],
  ['datos', 'Datos'],
  ['taller', 'Taller'],
  ['ensayo', 'Ensayo'],
  ['practica', 'Práctica'],
] as const;

export default function LessonNav({ video, sheet }: { video: boolean; sheet: string | null }) {
  const [current, setCurrent] = useState<string>(video ? 'clase' : 'guia');
  const view = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = view.current;
    if (!nav) return;
    const sections = anchors.map(([id]) => document.getElementById(id)).filter((s) => s !== null);
    let frame = 0;
    function observe() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        let active = sections[0]?.id;
        const margin = Math.max(125, (nav?.offsetHeight ?? 50) + 75);
        for (const section of sections)
          if (section.getBoundingClientRect().top <= margin) active = section.id;
        if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) active = 'practica';
        if (active) setCurrent(active);
      });
    }
    const observer = new ResizeObserver(observe);
    observer.observe(document.documentElement);
    observe();
    window.addEventListener('scroll', observe, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', observe);
      cancelAnimationFrame(frame);
    };
  }, [video]);
  return (
    <nav aria-label="Contenido de la clase" className={styles.nav} ref={view}>
      {anchors.map(
        ([id, label]) =>
          (id !== 'clase' || video) && (
            <a key={id} href={'#' + id} aria-current={current === id ? 'location' : undefined}>
              {label}
            </a>
          ),
      )}
      {sheet && (
        <a href={sheet} aria-label="Descargar ficha PDF" download>
          <FileDown size={16} /> <span>Ficha PDF</span>
        </a>
      )}
    </nav>
  );
}
