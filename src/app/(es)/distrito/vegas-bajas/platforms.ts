export type Platform = 'Windows' | 'iOS' | 'Android';

// Only accept the exact URL separately approved by the release pipeline.
// Never accept a download destination from the visitor or a query string.
export function approvedUrl(platform: Platform, url?: string, approved?: string) {
  if (!url || url !== approved) return null;
  const patterns = {
    Windows: /^https:\/\/serviciosonlineweb\.com\/descargas\/vegas-bajas\/[\w.-]+\.(?:exe|msi)$/,
    iOS: /^https:\/\/apps\.apple\.com\/(?:[a-z]{2}\/)?app\/(?:[\w-]+\/)?id\d+$/,
    Android: /^https:\/\/play\.google\.com\/store\/apps\/details\?id=[a-zA-Z][\w]*(?:\.[a-zA-Z][\w]*)+$/,
  };
  return patterns[platform].test(url) ? url : null;
}

export function recommend(agent: string, touches: number): Platform | null {
  if (/Android/i.test(agent)) return 'Android';
  if (/iPad|iPhone|iPod/i.test(agent) || (/Macintosh/i.test(agent) && touches > 1)) return 'iOS';
  return /Windows NT/i.test(agent) ? 'Windows' : null;
}
