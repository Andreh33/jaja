import { earlyOpening } from './opening-driver';

/** Shared by the parser-time guard and hydrated opening. */
export const INTRO_SEEN_KEY = 'latech-brand-opening-v6';

// Runs in the head before the SSR cover can paint. Scope is deliberately homepage-only.
export const INTRO_BOOTSTRAP =
  `(function(){
  if(location.pathname!=='/')return;
  var blocked=Boolean(location.hash);
  try{
    var back=performance.getEntriesByType('navigation')[0];
    blocked=blocked||(back&&back.type==='back_forward');
  }catch(e){}
  try{blocked=blocked||Boolean(sessionStorage.getItem('${INTRO_SEEN_KEY}'))}catch(e){}
  if(blocked)document.documentElement.dataset.skipBrandOpening='true';
})()` + earlyOpening(INTRO_SEEN_KEY);
