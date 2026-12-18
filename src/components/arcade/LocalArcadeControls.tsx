'use client';
import { useEffect, useState } from 'react';
import { arcadeTouchPad } from './touchpad';
import ArcadeLiveControls from './ArcadeLiveControls';
import styles from './Arcade.module.css';

export function useTouchPad() {
  const [pad] = useState(arcadeTouchPad);
  useEffect(() => {
    window.addEventListener('blur', pad.reset);
    document.addEventListener('visibilitychange', pad.reset);
    return () => {
      pad.reset();
      window.removeEventListener('blur', pad.reset);
      document.removeEventListener('visibilitychange', pad.reset);
    };
  }, [pad]);
  return pad;
}

export default function LocalArcadeControls({ mode, disabled, input }: {
  mode: 'platform' | 'fight';
  disabled: boolean;
  input: ReturnType<typeof arcadeTouchPad>;
}) {
  useEffect(() => { if (disabled) input.reset(); }, [input, disabled]);
  return <div className={styles.onDevice} role="group" aria-label="Mando táctil de jugador uno">
    <ArcadeLiveControls mode={mode} disabled={disabled} setLook={() => {}} setInput={input.set}/>
  </div>;
}
