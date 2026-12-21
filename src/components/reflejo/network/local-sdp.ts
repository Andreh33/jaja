// No STUN or TURN. Admit only data channels and host candidates on private networks.
// Browsers usually mask local addresses with short-lived mDNS names.
function privateHost(address: string) {
  if (/^[0-9a-f-]{8,64}\.local\.?$/i.test(address)) return true;
  if (/^(?:f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):[a-f0-9:]+$/i.test(address)) return true;
  if (address === '::1') return true;
  if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(address)) return false;
  const octets = address.split('.').map(Number);
  if (octets.some(x => x > 255)) return false;
  const [a, b] = octets;
  return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 169 && b === 254);
}

function localCandidate(line: string) {
  const values = line.split(' ');
  return values.length >= 8 && values[6] === 'typ' && values[7] === 'host' &&
    privateHost(values[4]) && !values.includes('raddr');
}

export function onlyLocal(sdp: string) {
  if (!sdp.startsWith('v=0') || /\r(?!\n)|\0/.test(sdp) || sdp.length > 8000) return null;
  const lines = sdp.split(/\r?\n/);
  const media = lines.filter(line => /^m=/i.test(line));
  if (media.length !== 1 || !media[0].startsWith('m=application ') ||
      !media[0].includes('webrtc-datachannel')) return null;
  // Sanitise the default location too; the ICE host candidate list controls the actual link.
  const safe = lines.filter(line => !/^a=candidate:/i.test(line) || localCandidate(line))
    .map(line => /^c=IN IP[46] /i.test(line) ? 'c=IN IP4 0.0.0.0' : line);
  if (!safe.some(line => line.startsWith('a=candidate:'))) return null;
  return safe.join('\r\n');
}
