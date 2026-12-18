import Link from 'next/link';
import styles from './lost.module.css';

export default function LostTransmission({ children }: { children?: React.ReactNode }) {
  return <main className={styles.main} id="main-content" tabIndex={-1}>
    <div className={styles.content}>
      <div>
        <p className={styles.brand}>LA<span>TECH</span> &nbsp;·&nbsp; ERROR 404</p>
        <h1>Se ha perdido<br />la señal.</h1>
        <p>La página que buscabas ya no está en esta frecuencia. Puedes volver al inicio o intentar recuperar una transmisión secreta.</p>
        <div className={styles.actions}>
          <Link href="/">← Volver al inicio</Link>
          <Link href="/lab/senal">Sintonizar P404</Link>
        </div>
      </div>
      <Link href="/lab/senal" className={styles.screen} aria-label="P404. Descubrir el canal fantasma">
        <div aria-hidden className={styles.glass}>
          <small>CH 404 <span>FM</span></small>
          <strong>404</strong>
          <svg viewBox="0 0 640 100" fill="none">
            {Array.from({ length: 9 }, (_, i) => <path key={i} style={{animationDelay:`-${i*.32}s`}} stroke="currentColor" strokeWidth="1.8" d={`M-12 49 C72 48 110 ${10+i*7} 168 48 S251 ${94-i*9} 285 43 L304 ${48-i*5} Q329 ${i*12} 346 50 T409 ${58+i*4} T497 ${i*7} T672 50`}/>)}
          </svg>
          <small>RECIBIENDO <span>4 · 0 · 4</span></small>
        </div>
        <div className={styles.panel} aria-hidden><i /><b>LATECH</b><i/><i/></div>
      </Link>
    </div>
    {children}
  </main>;
}
