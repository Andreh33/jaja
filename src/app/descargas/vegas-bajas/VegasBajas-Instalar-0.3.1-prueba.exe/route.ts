import { windowsReady } from '../../../(es)/distrito/vegas-bajas/release';

// Keep published URLs immutable. Never forward query parameters, cookies or headers.
const asset = 'https://github.com/Andreh33/jaja/releases/download/vegas-bajas-0.3.1-prueba/VegasBajas-Instalar-0.3.1-prueba.exe';

export function GET() {
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  if (!windowsReady) return new Response(null, { status: 404, headers });
  headers.set('Location', asset);
  return new Response(null, { status: 307, headers });
}

export const HEAD = GET;
