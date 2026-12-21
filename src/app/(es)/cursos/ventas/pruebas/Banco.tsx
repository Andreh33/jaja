import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { CircleCheck, Info, RotateCcw, TriangleAlert } from 'lucide-react';
import s from './banco.module.css';

export type Comprobacion = { visto?: (indice: 0 | 1 | 2) => void };
export function Banco({ imagen, children }: { imagen: ReactNode; children: ReactNode }) {
  return (
    <div className={s.table}>
      <div className={s.scene}>{imagen}</div>
      <div className={s.controls}>{children}</div>
    </div>
  );
}

export function Palanca({
  children,
  accion,
  principal = false,
  seleccion,
  disabled,
  etiqueta,
}: {
  children: ReactNode;
  accion: () => void;
  principal?: boolean;
  seleccion?: boolean;
  disabled?: boolean;
  etiqueta?: string;
}) {
  return (
    <button
      type="button"
      className={principal ? s.primary : s.choice}
      onClick={accion}
      aria-pressed={seleccion}
      aria-label={etiqueta}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function Opciones({ children, grupo }: { children: ReactNode; grupo?: string }) {
  return (
    <div className={s.options} role={grupo ? 'group' : undefined} aria-label={grupo}>
      {children}
    </div>
  );
}

export function Reiniciar({ accion, etiqueta = 'Reiniciar' }: { accion: () => void; etiqueta?: string }) {
  return (
    <button type="button" className={s.reset} onClick={accion}>
      <RotateCcw aria-hidden size={15} />
      {etiqueta}
    </button>
  );
}

export function Aviso({
  children,
  tipo = 'info',
}: {
  children: ReactNode;
  tipo?: 'ok' | 'alerta' | 'info';
}) {
  const Icon = tipo === 'ok' ? CircleCheck : tipo === 'alerta' ? TriangleAlert : Info;
  return (
    <div className={s.note} role="status" aria-atomic="true" data-type={tipo}>
      <Icon aria-hidden size={19} />
      <span>{children}</span>
    </div>
  );
}

export function Paso({
  children,
  accion,
  titulo,
  revisar,
  etiqueta,
}: {
  children: ReactNode;
  accion: () => void;
  titulo: string;
  revisar?: string;
  etiqueta?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const anterior = useRef(revisar);
  // Keep focus on the new question when the previous buttons have disappeared.
  useLayoutEffect(() => {
    if (anterior.current === revisar) return;
    anterior.current = revisar;
    const h = heading.current;
    if (!h) return;
    h.focus({ preventScroll: true });
    const top = h.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight - 180)
      h.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [revisar]);
  return (
    <>
      <div className={s.step}>
        <h3 ref={heading} tabIndex={-1}>
          {titulo}
        </h3>
        <Reiniciar accion={accion} etiqueta={etiqueta} />
      </div>
      {children}
    </>
  );
}

export function Impreso({ children, marca }: { children: ReactNode; marca: string }) {
  return (
    <div className={s.receipt}>
      <div className={s.serial}>
        <span>{marca}</span>
        <span>Prueba</span>
      </div>
      {children}
    </div>
  );
}

export function Marca({ children, actual = false }: { children: ReactNode; actual?: boolean }) {
  return (
    <b key={String(children)} data-ok={actual} className={s.stamp}>
      {children}
    </b>
  );
}
