// One timer for the entire snapshot. Hide sensitive fields if the admin
// leaves the tab, even if refresh fails or the browser restores the page.
export function visitVisibility(issued: number, expirations: number[]) {
  let time = Infinity;
  let hidden = false;
  return {
    snapshot: () => time,
    subscribe(notify: () => void) {
      let timer: number | undefined;
      function hide() {
        hidden = true;
        window.clearTimeout(timer);
        time = Infinity;
        notify();
      }
      function visibility() {
        if (document.hidden) hide();
      }
      function tick(minimum: number) {
        if (hidden || document.hidden) return hide();
        // Never extend a lease because the administrator's clock runs slow.
        time = Math.max(minimum,Date.now());
        let next = Infinity;
        for (const end of expirations) if (end>time && end<next) next=end;
        if (Number.isFinite(next)) timer=window.setTimeout(()=>tick(next),next-time);
        notify();
      }
      document.addEventListener('visibilitychange',visibility);
      window.addEventListener('pagehide',hide);
      tick(issued);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener('visibilitychange',visibility);
        window.removeEventListener('pagehide',hide);
      };
    },
  };
}
