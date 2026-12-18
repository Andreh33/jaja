'use client';
import { Printer } from 'lucide-react';
import css from '../../../classroom.module.css';

export default function Download() {
  return (
    <button type="button" className={css.cta} onClick={() => window.print()}>
      <Printer size={16} /> Imprimir o guardar PDF
    </button>
  );
}
