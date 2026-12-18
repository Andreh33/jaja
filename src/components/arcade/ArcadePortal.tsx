'use client';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type CSSProperties } from 'react';
const ArcadeCabinet = dynamic(() => import('./ArcadeCabinet'), { ssr: false });

export default function ArcadePortal({ onActiveChange }: { onActiveChange: (active: boolean) => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState<CSSProperties>({});
  useEffect(() => {
    let step = 0, last = 0;
    function unlock(event: KeyboardEvent) {
      if (event.repeat || event.metaKey || event.altKey || event.ctrlKey || event.defaultPrevented) return;
      if ((event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable=true], [role=dialog]')) || document.querySelector('[role=dialog]')) {
        step = 0; return;
      }
      if (event.timeStamp - last > 1300) step = 0;
      last = event.timeStamp;
      if (event.key === '1998'[step]) step++;
      else step = event.key === '1' ? 1 : 0;
      if (step === 4) { step = 0; router.push('/lab/1998'); }
    }
    const launch = () => {
      const corners = [...document.querySelectorAll<HTMLElement>('[data-crt-corner]')];
      const bounds = corners.map(item => item.getBoundingClientRect());
      const center = (axis: 'x' | 'y') => bounds.reduce((sum, item) => sum + item[axis], 0) / Math.max(1,bounds.length);
      const x = center('x'), y = center('y');
      if (x > 0 && x < innerWidth && y > 0 && y < innerHeight) {
        setOrigin({ '--arcade-x': `${x - innerWidth / 2}px`, '--arcade-y': `${y - innerHeight / 2}px` } as CSSProperties);
      } else setOrigin({});
      setOpen(true);
      onActiveChange(true);
    };
    const byLink = () => { if (location.hash === '#arcade') launch(); };
    const frame = requestAnimationFrame(byLink);
    window.addEventListener('latech:arcade', launch);
    window.addEventListener('keydown', unlock);
    window.addEventListener('hashchange', byLink);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('latech:arcade', launch);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('hashchange', byLink);
    };
  }, [onActiveChange,router]);
  return open ? <ArcadeCabinet origin={origin} onClose={() => {
    if (location.hash === '#arcade') history.replaceState(history.state, '', location.pathname + location.search);
    setOpen(false);
    onActiveChange(false);
  }} /> : null;
}
