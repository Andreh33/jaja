'use client';

import { usePathname } from 'next/navigation';
import { Phone, MessageCircle } from 'lucide-react';
import { useContactIntent } from './useContactIntent';
import styles from '../layout/public-mobile.module.css';

/** Focused flows already provide their own actions or fixed summary. */
const HIDDEN_PREFIXES = [
  '/propuesta',
  '/distrito',
  '/sala',
  '/demo',
  '/vista-local',
  '/admin',
  '/dashboard',
  '/cursos',
  '/login',
  '/registro',
  '/recuperar',
  '/mando',
  '/reset-password',
  '/lab',
  '/briefing',
  '/contacto',
  '/checkout',
  '/pago',
  '/cuenta',
];

export default function MobileCtaBar() {
  const pathname = usePathname();
  const contact = useContactIntent(pathname);
  if (HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`)))
    return null;

  return (
    <>
      <div aria-hidden className={styles.contactSafeArea} />
      {contact && (
        <nav aria-label="Contacto rápido" className={styles.contactBar}>
          <a href="tel:+34684739091" className={styles.contactPhone}>
            <Phone size={17} aria-hidden />
            <span>Llamar</span>
          </a>
          <a href={contact} target="_blank" rel="noreferrer" className={styles.contactWhatsapp}>
            <MessageCircle size={18} aria-hidden />
            <span>
              Hablemos <span className={styles.contactChannel}>por WhatsApp</span>
            </span>
          </a>
        </nav>
      )}
    </>
  );
}
