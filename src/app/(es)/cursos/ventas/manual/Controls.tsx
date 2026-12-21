'use client';
import { useState } from 'react';
import { Printer, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import s from './manual.module.css';

export default function Controls({ sections }: { sections: { title: string; start: number }[] }) {
  const [part, setPart] = useState(0);
  function print() {
    const clear = () => {
      document.querySelectorAll('[data-omit]').forEach((el) => el.removeAttribute('data-omit'));
    };
    const end = sections[part + 1]?.start ?? Infinity;
    clear();
    if (part !== 0)
      document.querySelectorAll('[data-leaf]').forEach((el) => {
        const i = Number(el.getAttribute('data-leaf'));
        if (i < sections[part].start || i >= end) el.setAttribute('data-omit', '');
      });
    window.addEventListener('afterprint', clear, { once: true });
    window.print();
  }
  return (
    <div className={s.tools}>
      <Link href="/cursos/ventas" prefetch={false}>
        <ArrowLeft size={17} /> Volver al taller
      </Link>
      <h1>Guía de visitas</h1>
      <p>
        Elige las hojas que necesitas. En el cuadro de impresión puedes guardarlas como PDF. Para llevar las
        fichas de prospección,{' '}
        <Link href="/cursos/ventas?via=prospeccion" prefetch={false}>
          abre la primera semana
        </Link>
        .
      </p>
      <div>
        <select
          aria-label="Páginas para imprimir"
          value={part}
          onChange={(e) => {
            setPart(Number(e.target.value));
          }}
        >
          {sections.map((v, i) => (
            <option key={i} value={i}>
              {v.title}
            </option>
          ))}
        </select>
        <button type="button" onClick={print}>
          <Printer size={17} /> Imprimir o guardar
        </button>
      </div>
      <nav aria-label="Saltar a una ficha">
        {sections.slice(1).map((item) => (
          <a href={'#hoja-' + item.start} key={item.start}>
            {item.title}
          </a>
        ))}
      </nav>
    </div>
  );
}
