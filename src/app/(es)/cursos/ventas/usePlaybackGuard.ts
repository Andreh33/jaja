'use client';
import { useEffect, type RefObject } from 'react';

/** A poor connection can leave play() pending indefinitely without firing error. */
export function usePlaybackGuard(
  audio: RefObject<HTMLAudioElement | null>,
  playing: boolean,
  onTimeout: () => void,
  track: string,
) {
  useEffect(() => {
    const player = audio.current;
    if (!player || !playing) return;
    let last = performance.now(),
      cursor = player.currentTime;
    const interval = window.setInterval(() => {
      const now = performance.now();
      if (player.ended || player.error || Math.abs(player.currentTime - cursor) > 0.03 || document.hidden) {
        last = now;
        cursor = player.currentTime;
        return;
      }
      if (now - last > 15000) {
        window.clearInterval(interval);
        player.pause();
        player.removeAttribute('src');
        player.load();
        onTimeout();
      }
    }, 750);
    return () => window.clearInterval(interval);
  }, [audio, playing, onTimeout, track]);
}
