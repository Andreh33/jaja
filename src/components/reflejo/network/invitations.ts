export type OpenRoom = {
  code: string;
  host: string;
  occupied: number;
  fighting: boolean;
};

export const nicknameKey = 'latech.reflejo.nickname';
export function normalizeNickname(value: string) {
  return value.normalize('NFC').trim().replace(/ +/g, ' ');
}
export function validNickname(value: string) {
  return value.length <= 16 && /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(value);
}

export const publicCode = /^[a-f0-9]{12}$/;
export const privateKey = /^[a-f0-9]{48}$/;
export function inviteFromHash(hash: string): string | null {
  return /^#sala=([a-f0-9]{48})$/.exec(hash)?.[1] ??
    /^#abierta=([a-f0-9]{12})$/.exec(hash)?.[1] ?? null;
}

export function inviteFromText(value: string, origin: string): string | null {
  const clean = value.trim();
  const code = clean.replace(/[ -]/g, '').toLowerCase();
  if (publicCode.test(code)) return code;
  if (clean.startsWith('#')) return inviteFromHash(clean);
  try {
    const url = new URL(clean);
    if (url.origin !== origin || url.username || url.password ||
        !/^\/distrito\/reflejo\/?$/.test(url.pathname)) return null;
    return inviteFromHash(url.hash);
  } catch { return null; }
}

export function formatCode(code: string) {
  return code.toUpperCase().match(/.{1,4}/g)?.join(' ') ?? '';
}
