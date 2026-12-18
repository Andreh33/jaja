/** Shared by the parser-time guard and hydrated opening. */
export const INTRO_SEEN_KEY = 'latech-brand-opening-v5';

// Runs in the head before the SSR cover can paint. Scope is deliberately homepage-only.
export const INTRO_BOOTSTRAP = `(function(){try{if(location.pathname!=='/')return;var back=performance.getEntriesByType('navigation')[0];if(location.hash||sessionStorage.getItem('${INTRO_SEEN_KEY}')||(back&&back.type==='back_forward'))document.documentElement.dataset.skipBrandOpening='true'}catch(e){}})()`;
