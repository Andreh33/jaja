'use client';
import dynamic from 'next/dynamic';
import css from './StudioMap.module.css';
const Map = dynamic(() => import('./Map'), {
  ssr: false,
  loading: () => <div aria-hidden="true" className={css.shell} />,
});
export default function MapWrapper() {
  return <Map />;
}
