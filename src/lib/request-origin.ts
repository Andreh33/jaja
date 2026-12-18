// JSON mutations authenticated by cookies need an origin boundary as well as
// role checks. Never reflect an arbitrary Origin into an allowlist.
export function isSameOriginMutation(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin || origin === 'null') return false;
  try {
    const source = new URL(origin);
    const target = new URL(request.url);
    if (source.origin !== origin || request.headers.get('sec-fetch-site') === 'cross-site') return false;
    if (source.origin === target.origin) return true;
    // The local Next server normalizes loopback to localhost in request.url.
    // Accept the configured preview only when the browser also used that exact Host.
    return process.env.LATECH_LOCAL_PREVIEW === '1' && !process.env.VERCEL
      && Boolean(process.env.TURSO_DATABASE_URL?.startsWith('file:'))
      && source.origin === process.env.NEXT_PUBLIC_APP_URL
      && target.hostname === 'localhost' && source.hostname === '127.0.0.1'
      && source.protocol === 'http:' && target.protocol === source.protocol
      && target.port === source.port && request.headers.get('host') === source.host
      && ['/api/escape-runs','/api/escape-leaderboard'].includes(target.pathname);
  } catch {
    return false;
  }
}
