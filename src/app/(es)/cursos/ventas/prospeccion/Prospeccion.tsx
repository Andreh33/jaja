import Semana from './Semana';
import Contacto from './Contacto';
import Decisiones from './Decisiones';
import Costes from './Costes';
import Fichas from './Fichas';
import s from './prospeccion.module.css';

export default function Prospeccion() {
  return (
    <>
      <div className={s.live}>
        <Semana />
        <Contacto />
        <Decisiones />
        <Costes />
      </div>
      <Fichas />
    </>
  );
}
