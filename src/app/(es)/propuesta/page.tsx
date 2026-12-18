import type { Metadata } from 'next';
import Navbar from '@/components/layout/Navbar';
import CalculadoraClient from '../tienda/calculadora/CalculadoraClient';
export const metadata: Metadata = {
  title: 'Prepara tu propuesta de diseño web',
  description: 'Elige los servicios y consulta una estimación inicial del proyecto y las cuotas mensuales.',
  robots: { index: false, follow: true },
};
export default function Proposal() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="site-container pt-32 pb-40">
        <h1 className="font-[family-name:var(--font-syne)] font-bold text-[clamp(32px,8.5vw,82px)] leading-[1.05] tracking-[-.06em] mb-5">
          Tu presupuesto<span className="text-action">.</span>
        </h1>
        <p className="text-sm md:text-base text-white/75 mb-9 max-w-2xl">
          Estimación inicial sin IVA. Las integraciones, el comparador y las animaciones especiales se
          valoran aparte al revisar el alcance. No se realizará ningún cargo.
        </p>
        <CalculadoraClient />
      </main>
    </>
  );
}
