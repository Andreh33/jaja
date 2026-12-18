import type { Metadata } from 'next';
import LostTransmission from '@/components/home/playground/LostTransmission';
import { locales, localeNames, pagePath, htmlLanguage, seoLanguage } from '@/lib/international-routes';
import './globals.css';
import './syne.css';
export const metadata: Metadata = { title: '404 · Latech', robots: { index: false, follow: true } };
export default function GlobalNotFound() {
  return <html lang="es-ES"><body><LostTransmission><nav aria-label="Idiomas">{locales.map(locale => <a key={locale} href={pagePath(locale, 'home')} hrefLang={seoLanguage(locale)} lang={htmlLanguage(locale)}>{localeNames[locale]}</a>)}</nav></LostTransmission></body></html>;
}
