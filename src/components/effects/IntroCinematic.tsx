import Image from 'next/image';
import styles from './IntroCinematic.module.css';

/** First paint and replay use the same nodes, even before React has hydrated. */
export default function IntroCinematic() {
  return <div data-intro="" className={styles.opening} role="region" aria-label="Presentación de Latech">
    <div className={styles.stage} aria-hidden="true">
      <div data-backdrop="" className={styles.cameraBackdrop} />
      <div data-camera="" className={styles.cameraScreen}>
        <div className={styles.phosphor}>
          <div className={styles.halo} />
          <div data-transfer="" className={styles.transfer}>
            <div className={styles.emblem}>
              <div className={styles.logo}>
                <Image src="/brand/latech-logo.webp" alt="" width={512} height={264} unoptimized loading="eager" fetchPriority="high" />
                <div className={styles.logoShine} />
              </div>
              <span data-motto="">Tu imaginación es nuestro límite.</span>
            </div>
          </div>
          <div className={styles.tubeLines} />
          <div className={styles.reflection} />
          <div className={styles.tubeVignette} />
        </div>
        <div className={styles.ignition} />
      </div>
    </div>
    <button type="button" className={styles.skip} data-skip-intro="">Saltar entrada <span aria-hidden="true">↗</span></button>
  </div>;
}
