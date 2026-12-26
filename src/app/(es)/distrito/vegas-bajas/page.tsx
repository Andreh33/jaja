import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Film, Platforms } from './Controls';
import { approvedUrl } from './platforms';
import { bytes, downloadPath, sha256, version, windowsReady } from './release';
import css from './Vegas.module.css';

const title = 'Vegas Bajas El Juego';
const description = 'Juega a Vegas Bajas en el navegador o descarga la prueba para Windows. Recorre Montijo, Puebla de la Calzada y Barbaño. Reflejo sigue disponible por separado.';
const path = '/distrito/vegas-bajas';
const cover = '/district/vegas-bajas/colon.webp';
export const viewport: Viewport = { themeColor: '#171716', viewportFit: 'cover' };
export const metadata: Metadata = {
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path, images: [cover] },
  twitter: { card: 'summary_large_image', title, description, images: [cover] },
};

export default function VegasPage() {
  const links = {
    Windows: windowsReady ? downloadPath : null,
    iOS: approvedUrl('iOS', process.env.VEGAS_IOS_URL, process.env.VEGAS_IOS_APPROVED_URL),
    Android: approvedUrl('Android', process.env.VEGAS_ANDROID_URL, process.env.VEGAS_ANDROID_APPROVED_URL),
  };
  return (
    <main className={css.page} id="main-content" tabIndex={-1}>
      <header className={css.hero}>
        <Image src={cover} alt="Cupé rojo frente a los balcones de la calle Colón, en Montijo" fill unoptimized decoding="sync" fetchPriority="high" loading="eager" />
        <div className={css.bar}>
          <Link href="/distrito" prefetch={false}><ArrowLeft size={17} aria-hidden /> Distrito Latech</Link>
          <a href="#plataformas">Jugar y descargar <ArrowDown size={16} aria-hidden /></a>
        </div>
        <h1>Vegas Bajas <span>El Juego</span></h1>
        <div className={css.bar}>
          <p>Montijo <span> / </span> Calle Colón</p>
          <Film />
        </div>
      </header>
      <div className={css.options} id="plataformas">
        <section>
          <p className={css.label}>Vegas Bajas · Unreal Engine 5.9</p>
          <h2>Destapa todo el potencial</h2>
          <p>Descubre las nuevas aceras, fachadas y zonas arboladas de Montijo, Puebla de la Calzada y Barbaño. Pulsa E para bajar del coche, V para cambiar de cámara y H para consultar los controles.</p>
          <Platforms links={links}>
            <div className={css.release}>
              <p><b>Prueba anticipada {version} · Windows de 64 bits</b></p>
              <p>El mapa y las actividades siguen en desarrollo. Tu partida de Reflejo se conserva por separado. Esta prueba no incluye multijugador público.</p>
              <p>El instalador no tiene firma de editor. Windows puede mostrar una advertencia de seguridad.</p>
              {windowsReady && (
                <details>
                  <summary>Archivo de GitHub · {(bytes / 1_000_000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB</summary>
                  <p>{bytes.toLocaleString('es-ES')} bytes · SHA-256</p>
                  <code>{sha256}</code>
                </details>
              )}
            </div>
          </Platforms>
        </section>
        <section>
          <p className={css.label}>Vegas Bajas · Prueba web 0.3.1</p>
          <h2>Juega sin instalar nada</h2>
          <p>Sal a la calle Colón al volante del cupé rojo. El juego se ejecuta en tu equipo y se abre en una pestaña nueva.</p>
          <a href="https://vegas-bajas-latech.vercel.app/" className={css.play} target="_blank" rel="noopener noreferrer">
            Jugar a Vegas Bajas en la web <ArrowUpRight aria-hidden />
          </a>
          <p className={css.note}>Usa Chrome o Edge en PC con WebGPU, teclado y ratón. La primera carga puede consumir hasta 500 MB. Prueba para un jugador. La compatibilidad con móviles está por confirmar.</p>
          <div className={css.original}>
            <p className={css.label}>El juego original</p>
            <Link href="/distrito/reflejo" prefetch={false}>Jugar a Reflejo <ArrowUpRight size={20} aria-hidden /></Link>
            <p className={css.note}>Para continuar tu partida de Reflejo, usa el mismo navegador y dispositivo de siempre.</p>
          </div>
        </section>
      </div>
      <footer className={css.credits}>
        <details>
          <summary>Créditos de las capturas y el vídeo</summary>
          <p>Prueba de Windows. Los interiores y parte del paisaje son ficticios. El vehículo adapta <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept">Car Concept</a> de Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, bajo <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Latech modificó ruedas, volante, luces, matrícula y materiales para Unreal Engine. Vegetación y materiales de <a href="https://polyhaven.com/license">Poly Haven, CC0</a>.</p>
          <p>Cartografía adaptada por Latech. Obra derivada de IGR-RT 2026, BDLJE, MDT05-cob1, MDT25-cob1, MDSNE 2008–2015, MDSnV2,5, MDSnE2,5 y PNOA-MA, <a href="https://www.scne.es/">SCNE</a> e <a href="https://www.ign.es/">IGN</a>, CC BY 4.0. Dirección General del Catastro, Ministerio de Hacienda, autora y titular de la información original de edificios de 21 de agosto de 2026. Recreación sin validez oficial.</p>
        </details>
      </footer>
    </main>
  );
}
