import {useEffect,useRef,useState} from 'react';

// Let the same touch close the panel and steer, brake or look around.
export function useHudMenu() {
  const panel = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node)) setExpanded(false);
    };
    document.addEventListener('pointerdown', dismiss, true);
    return () => document.removeEventListener('pointerdown', dismiss, true);
  }, [expanded]);
  return {panel, expanded, toggle: () => setExpanded(open => !open), close: () => setExpanded(false)};
}
