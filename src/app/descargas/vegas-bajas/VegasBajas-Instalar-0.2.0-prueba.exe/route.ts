import { windowsReady } from '../../../(es)/distrito/vegas-bajas/release';

// Fixed path and destination. Never relay query parameters, cookies or headers.
const asset = 'https://github.com/Andreh33/jaja/releases/download/vegas-bajas-0.2.0-prueba/VegasBajas-Instalar-0.2.0-prueba.exe';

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
